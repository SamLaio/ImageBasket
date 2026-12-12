(()=>{
 const get=id=>document.getElementById(id)
 const dialog=get("generator"), list=get("urls"), form=get("seriesForm")
 function build(){
   const raw=get("baseUrl").value.trim()
   const parts=raw.match(/^(https?:\/\/[^/?#\s]+)([^\s]*)$/i)
   if(!parts||!URL.canParse(raw)||parts[1].includes("{n}"))throw Error("請輸入完整的 http 或 https 網址。")
   const [,host,tail]=parts
   const from=get("firstNo").valueAsNumber,to=get("lastNo").valueAsNumber
   if(![from,to].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error("請輸入非負整數。")
   const count=Math.abs(to-from)+1
   if(count>10000||count*(raw.length+20)>16000000)throw Error("網址清單過長，請分批產生，每批最多 10,000 筆。")
   const matches=[...tail.matchAll(/%[a-f\d]{2}|(\d+)/gi)].filter(m=>m[1])
   const last=matches.at(-1)
   const width=last?.[0].startsWith("0")?last[0].length:0
   function at(n){
     if(tail.includes("{n}"))return host+tail.replaceAll("{n}",String(n))
     if(last)return host+tail.slice(0,last.index)+String(n).padStart(width,"0")+tail.slice(last.index+last[0].length)
     return host+(tail||"/").replace(/^([^?#]*)/,path=>(path||"/")+n)
   }
   return {count,from,to,at}
 }
 function preview(){
   try{
     const r=build()
     get("preview").textContent="共 "+r.count+" 筆\n"+r.at(r.from)+(r.count>1?"\n→ "+r.at(r.to):"")
     get("fill").disabled=false
     return r
   }catch(e){get("preview").textContent=e.message;get("fill").disabled=true}
 }
 get("series").onclick=()=>{
   if(!get("baseUrl").value)get("baseUrl").value=list.value.trim().split(/\s+/)[0]
   dialog.showModal()
   preview()
 }
 get("cancel").onclick=()=>dialog.close()
 form.oninput=preview
 form.onsubmit=e=>{
   e.preventDefault()
   const r=preview()
   if(!r)return
   const urls=new Set(get("append").checked?list.value.split(/\s+/).filter(Boolean):[])
   for(let i=0;i<r.count;i++)urls.add(r.at(r.from+i*Math.sign(r.to-r.from)))
   list.value=[...urls].join("\n")
   dialog.close()
   list.focus()
   list.scrollTop=list.scrollHeight
 }
})()
