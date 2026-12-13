const collator=new Intl.Collator("zh-TW",{numeric:true,sensitivity:"base"})
function fileName(url,ext){
 const raw=url.startsWith("data:")?"":new URL(url).pathname.split("/").pop()
 if(!raw)return "image."+ext
 try{return decodeURIComponent(raw)}catch{return raw}
}
function byName(a,b){
 return collator.compare(a.name,b.name)||a.url.localeCompare(b.url)
}
const $=s=>document.querySelector(s)
const main=$("main"), note=$("#status"), save=$("#save"), folder=$("#folder")
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let rows=[],busy=false,errors=[]
folder.value=localStorage.pattern??(localStorage.folder?localStorage.folder.replace(/[/\\]+$/,"")+"/{index}":folder.value)
function similar(a,b){
 if(!a.sample||!b.sample||Math.abs(a.w*b.h/(b.w*a.h)-1)>.025)return false
 let sum=0
 const limit=a.sample.length*64
 for(let i=0;i<a.sample.length;i++){
   sum+=(a.sample[i]-b.sample[i])**2
   if(sum>limit)return false
 }
 return true
}
function refresh(){
 const shown=[],term=$("#q").value.toLowerCase(),fmt=$("#format").value
 const [min,max,low,high]=["min","max","low","high"].map(id=>Number($("#"+id).value))
 let hidden=0
 for(const r of rows){
   const match=r.url.toLowerCase().includes(term)&&(!fmt||r.ext===fmt)&&r.w>=min&&r.h>=low&&(!max||r.w<=max)&&(!high||r.h<=high)
   const duplicate=match&&$("#similar").checked&&shown.some(other=>similar(other,r))
   if(duplicate)hidden++
   r.el.hidden=!match||duplicate
   if(!r.el.hidden)shown.push(r)
 }
 const n=shown.filter(r=>r.box.checked).length
 $("#count").textContent=shown.length+" / "+rows.length+" 張 · 隱藏相似 "+hidden
 save.textContent="下載所選 ("+n+")"
 save.disabled=busy||!n
 previewName()
}
function lockDownload(value){
 busy=value
 for(const e of document.querySelectorAll("input,button,select,textarea"))e.disabled=value
 refresh()
}
function report(){
 $("#issues").hidden=!errors.length
 $("#errors").textContent=errors.join("\n")
}
const mode=$("#mode")
if(localStorage.scanMode==="normal")mode.value="normal"
mode.onchange=()=>{
 localStorage.scanMode=mode.value
 $("#modeInfo").textContent=""
}
let workerId=null
async function closeWorker(){
 const id=workerId
 workerId=null
 if(id!==null)await browser.tabs.remove(id).catch(()=>{})
}
window.addEventListener("pagehide",closeWorker)
const limitInput=$("#scrollLimit"),progress=$("#scrollProgress"),stopScroll=$("#stopScroll")
limitInput.value=localStorage.scrollLimit||"0"
limitInput.oninput=()=>{
 if(Number.isSafeInteger(limitInput.valueAsNumber)&&limitInput.valueAsNumber>=0)localStorage.scrollLimit=limitInput.value
}
async function scrollPage(id,limit){
 await browser.tabs.executeScript(id,{file:"scroll.js"})
 const port=browser.tabs.connect(id,{name:"imagebasket-scroll",frameId:0})
 let timer,stop=false
 try{
   stopScroll.hidden=false
   stopScroll.onclick=()=>{stop=true;progress.textContent="正在停止本頁捲動…"}
   return await new Promise((resolve,reject)=>{
     function tick(){
       try{port.postMessage({limit,stop})}catch(e){reject(e)}
     }
     port.onDisconnect.addListener(()=>reject(Error("捲動中斷，請確認來源頁面仍開啟。")))
     port.onMessage.addListener(msg=>{
       if(msg.error)return reject(Error(msg.error))
       if(msg.images)return resolve(msg)
       progress.textContent="已捲動 "+msg.count+" 次 · 發現 "+msg.found+" 個圖片來源"+(msg.bottom?" · 等待頁底載入…":"")
       timer=setTimeout(tick,msg.hidden&&!msg.bottom?550:300)
     })
     timer=setTimeout(tick,300)
   })
 }finally{
   clearTimeout(timer)
   stopScroll.hidden=true
   stopScroll.onclick=null
   progress.textContent=""
   port.disconnect()
 }
}
async function page(url,options){
 let id=Number(location.hash.slice(1))
 if(url){
   if(options.mode==="quiet"){
     if(workerId===null){
       workerId=(await browser.tabs.create({active:false,url:"about:blank"})).id
       try{
         await browser.tabs.hide(workerId)
         if(!(await browser.tabs.get(workerId)).hidden)throw Error()
       }catch{
         await closeWorker()
         options.mode="normal"
         $("#modeInfo").textContent="Firefox 未允許隱藏分頁，本批改用一般模式。"
       }
     }
     if(workerId!==null){
       await browser.tabs.update(workerId,{url})
     }
   }
   if(options.mode==="normal")workerId=(await browser.tabs.create({url,active:false})).id
   id=workerId
   for(let i=0;i<80;i++){
     await wait(250)
     const tab=await browser.tabs.get(id)
     if(tab.status==="complete"&&tab.url!=="about:blank")break
     if(i===79)throw Error("頁面載入逾時")
   }
   await wait(650)
 }
 let extra={images:[]}
 if(options.scroll){
   const gallery=options.foreground?await browser.tabs.getCurrent():null
   if(gallery)await browser.tabs.update(id,{active:true})
   try{
     extra=await scrollPage(id,options.limit)
   }finally{
     if(gallery&&(await browser.tabs.get(id).catch(()=>null))?.active){
       await browser.tabs.update(gallery.id,{active:true})
     }
   }
 }
 if(extra.capped||extra.stop)options.partial++
 const [title]=await browser.tabs.executeScript(id,{code:"document.title.trim() || location.hostname"})
 return {title,images:[...extra.images,...await browser.runtime.sendMessage(id)]}
}
async function inspect(url,title){
 const res=await fetch(url,{credentials:"include",signal:AbortSignal.timeout(25000)})
 const type=res.headers.get("content-type")?.split(";")[0].toLowerCase()
 if(!res.ok||!type?.startsWith("image/"))throw Error("無法取得圖片 "+res.status)
 const ext=({"jpeg":"jpg","svg+xml":"svg","x-icon":"ico","vnd.microsoft.icon":"ico"})[type.slice(6)]||type.slice(6)
 if(!/^(jpg|png|gif|webp|avif|svg|ico|bmp|tiff|heic|heif|apng|jxl)$/.test(ext))throw Error("不支援的格式")
 const blob=await res.blob(),src=URL.createObjectURL(blob)
 try{
   const img=new Image()
   img.src=src
   await img.decode()
   const w=img.naturalWidth,h=img.naturalHeight
   if(!w||!h)throw Error("無法讀取尺寸")
   const canvas=document.createElement("canvas")
   canvas.width=canvas.height=16
   const ctx=canvas.getContext("2d")
   ctx.imageSmoothingQuality="high"
   ctx.drawImage(img,0,0,16,16)
   const sample=["gif","apng","svg"].includes(ext)?null:ctx.getImageData(0,0,16,16).data
   const el=document.createElement("article")
   el.innerHTML='<a target="_blank" rel="noreferrer"></a><label><input type="checkbox" checked><span></span></label><small></small>'
   el.firstChild.href=url
   el.firstChild.append(img)
   img.loading="lazy"
   el.title=url.slice(0,600)
   el.querySelector("span").textContent=w+" × "+h+" · "+ext.toUpperCase()
   const info=el.lastChild
   info.textContent=Math.ceil(blob.size/1024)+" KB"
   const name=fileName(url,ext)
   const caption=document.createElement("span")
   caption.textContent=name
   caption.style.flex="0 0 100%"
   el.firstChild.after(caption)
   return {title,name,url,src,blob,ext,w,h,sample,el,info,box:el.querySelector("input")}
 }catch(e){URL.revokeObjectURL(src);throw e}
}
let scanning=false,pending=null,selectNew=true
async function scan(batch=false){
 const pages=new Set()
 if(batch){
   for(const line of $("#urls").value.trim().split(/\s+/)){
     try{
       const u=new URL(line)
       if(!/^https?:$/.test(u.protocol))throw Error()
       pages.add(u.href)
     }catch{note.textContent="請輸入有效的 http 或 https 網址："+line;return}
   }
 }else pages.add(null)
 const limit=limitInput.valueAsNumber
 if($("#scroll").checked&&(!Number.isSafeInteger(limit)||limit<0)){
   note.textContent="捲動上限請輸入 0 或正整數。"
   return
 }
 const foreground=$("#foreground").checked&&$("#scroll").checked
 const job={pages,batch,limit,partial:0,foreground,mode:foreground?"normal":mode.value,scroll:$("#scroll").checked}
 if(scanning){
   pending=job
   $("#pending").textContent="已排入下一次掃描（"+pages.size+" 頁）。再次點選會替換排程。"
   return
 }
 scanning=true
 busy=true
 save.disabled=true
 try{
   for(let current=job;current;current=pending){
     pending=null
     $("#pending").textContent=""
     selectNew=true
     await runScan(current)
   }
 }finally{
   scanning=false
   busy=false
   refresh()
 }
}
async function runScan(options){
 const {pages,batch}=options
 errors=[]
 const urls=new Map()
 try{
   if(batch)$("#modeInfo").textContent=""
   let n=0
   for(const url of pages){
     note.textContent="正在掃描 "+(++n)+" / "+pages.size+" 頁 · 已找到 "+urls.size+" 個網址"
     try{
       const {title,images}=await page(url,options)
       for(const s of images){
         if(!s)continue
         const key=s.split("#")[0]
         if(!urls.has(key))urls.set(key,title)
       }
     }catch(e){await closeWorker();errors.push((url||"原分頁")+" · "+e.message)}
     if(batch&&options.mode==="normal")await closeWorker()
   }
   await closeWorker()
   if(!urls.size){note.textContent="沒有找到圖片，請確認網頁可正常開啟。";return}
   const results=[]
   const iter=urls.entries()
   let done=0
   async function worker(){
     for(const [url,title] of iter){
       try{results.push(await inspect(url,title))}
       catch(e){errors.push(url.slice(0,300)+" · "+e.message)}
       note.textContent="分析尺寸與相似度 "+(++done)+" / "+urls.size
     }
   }
   await Promise.all(Array.from({length:5},worker))
   const selected=new Map(rows.map(r=>[r.url,r.box.checked]))
   for(const r of rows)URL.revokeObjectURL(r.src)
   rows=results
   for(const r of rows)r.box.checked=selected.get(r.url)??selectNew
   main.replaceChildren()
   rows.sort((a,b)=>b.w*b.h-a.w*a.h||b.blob.size-a.blob.size||a.url.localeCompare(b.url))
   const format=$("#format").value
   $("#format").length=1
   for(const ext of [...new Set(rows.map(r=>r.ext))].sort())$("#format").add(new Option(ext.toUpperCase(),ext))
   if(rows.some(r=>r.ext===format))$("#format").value=format
   for(const r of [...rows].sort(byName))main.append(r.el)
   note.textContent=pages.size+" 頁 · "+urls.size+" 個圖片網址 · "+errors.length+" 項失敗。取消相似圖篩選可檢查全部版本。"
 }finally{
   if(options.partial)note.textContent+=" 有 "+options.partial+" 頁手動停止或達捲動上限，可能有圖片尚未載入。"
   await closeWorker();report();refresh()
 }
}
$("#scan").onclick=()=>scan()
$("#batch").onclick=()=>scan(true)
for(const input of document.querySelectorAll("nav input,select"))input.oninput=refresh
main.onchange=refresh
for(const id of ["all","none"])$("#"+id).onclick=()=>{
 if(scanning)selectNew=id==="all"
 for(const r of rows)if(!r.el.hidden)r.box.checked=id==="all"
 refresh()
}
function timestamp(){
 return new Date().toISOString().replace(/\D/g,"").slice(0,14)
}
function outputName(value,r,i,time){
 const pattern=value.trim().replaceAll("\\","/")
 const bad=/[<>:"|?*\x00-\x1f]/
 if(!pattern||pattern.split("/").some(s=>!s||bad.test(s)))throw Error("請填相對路徑與檔名，例如 {time}/test_{filename}")
 if(/\.(jpe?g|png|webp|gif|svg|bmp|avif|ico|tiff?|heic|heif|apng|jxl)$/i.test(pattern))throw Error("請移除副檔名，系統會自動加上。")
 const vars={time,date:time.slice(0,8),index:String(i+1).padStart(4,"0"),width:r.w,height:r.h,
   filename:r.name.replace(/\.[^.]+$/,"").replace(/[<>:"|?*\/\\\x00-\x1f]/g,"_").replace(/[. ]+$/,"")||"image",
   title:(r.title||"").trim().replace(/[<>:"|?*\/\\\x00-\x1f]/g,"_").replace(/[. ]+$/,"")||"未命名",
   host:new URL(r.url).hostname.replace(/:/g,"_")||"inline"}
 const path=pattern.replace(/\{([^{}]*)\}|[{}]/g,(token,key)=>{
   if(!Object.hasOwn(vars,key))throw Error("無效參數 "+token+"，請查看參數說明。")
   return vars[key]
 })
 return path.split("/").map(s=>{
   if(!s||/[. ]$/.test(s))throw Error("資料夾與檔名不能以空格或句點結尾。")
   return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s)?"_"+s:s
 }).join("/")+"."+r.ext
}
function previewName(){
 const first=rows.filter(r=>!r.el.hidden&&r.box.checked).sort(byName)[0]
 const r=first||{title:"【攻略】範例文章",name:"cat.jpg",url:"https://example.com/cat.jpg",w:800,h:600,ext:"jpg"}
 $("#suffix").textContent=first?"."+r.ext:".副檔名"
 try{$("#example").textContent=(first?"第一張預覽 · ":"範例 · ")+outputName(folder.value,r,0,timestamp())}
 catch(e){$("#example").textContent=e.message}
}
folder.oninput=previewName
save.onclick=async()=>{
 const queue=rows.filter(r=>!r.el.hidden&&r.box.checked).sort(byName),hashes=new Set()
 const time=timestamp()
 let names
 try{names=queue.map((r,i)=>outputName(folder.value,r,i,time))}catch(e){note.textContent=e.message;return}
 localStorage.pattern=folder.value
 lockDownload(true)
 let ok=0,dup=0,fail=0
 try{
   for(const [i,r] of queue.entries()){
     note.textContent="下載中 "+(i+1)+" / "+queue.length+"　請保留此分頁"
     try{
       const hash=String(new Uint8Array(await crypto.subtle.digest("SHA-256",await r.blob.arrayBuffer())))
       if(hashes.has(hash)){dup++;r.info.textContent="內容重複"}
       else{
         await download(r.blob,names[i])
         hashes.add(hash);ok++;r.info.textContent="已下載"
       }
       r.box.checked=false
     }catch(e){fail++;r.info.textContent="失敗";errors.push(r.url.slice(0,300)+" · "+e.message)}
   }
   note.textContent="已下載 "+ok+" 張 · 重複 "+dup+" 張 · 失敗 "+fail+" 張"
 }finally{report();lockDownload(false)}
}
$("#foreground").onchange=()=>{
 if($("#foreground").checked)$("#scroll").checked=true
}
$("#scroll").onchange=()=>{
 if(!$("#scroll").checked)$("#foreground").checked=false
}
$("#scroll").checked=new URLSearchParams(location.search).get("scroll")==="1"
scan()

async function download(blob,filename){
 const url=URL.createObjectURL(blob)
 try{
   const id=await browser.downloads.download({url,filename,saveAs:false,conflictAction:"uniquify"})
   while(true){
     const [item]=await browser.downloads.search({id})
     if(item?.state==="complete")return
     if(item?.state!=="in_progress")throw Error("下載中斷")
     await new Promise(resolve=>setTimeout(resolve,150))
   }
 }finally{URL.revokeObjectURL(url)}
}
