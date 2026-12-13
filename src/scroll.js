(()=>{
 if(globalThis.imageBasketScrollReady)return
 globalThis.imageBasketScrollReady=true
 let active=false
 browser.runtime.onConnect.addListener(port=>{
   if(port.name!=="imagebasket-scroll")return
   if(active){port.postMessage({error:"此分頁正在捲動，請等候完成。"});return}
   active=true
   const start=scrollY,seen=new Set()
   let count=0,lastHeight=-1,lastChange=performance.now(),finished=false
   function restore(){
     if(finished)return
     finished=true
     active=false
     scrollTo({top:start,behavior:"instant"})
   }
   port.onDisconnect.addListener(restore)
   port.onMessage.addListener(({limit,stop})=>{
     if(finished)return
     try{
       const before=seen.size
       let pending=false
       for(const img of document.images){
         if(img.currentSrc)seen.add(img.currentSrc)
         if(!img.complete&&img.currentSrc)pending=true
       }
       const height=document.scrollingElement.scrollHeight
       const bottom=scrollY+innerHeight>=height-2
       const now=performance.now()
       if(!bottom||lastHeight!==height||before!==seen.size)lastChange=now
       lastHeight=height
       const stable=bottom&&now-lastChange>=(pending?8000:3000)
       const capped=limit>0&&count>=limit&&!bottom
       if(stop||stable||capped){
         restore()
         port.postMessage({images:[...seen],count,stop,capped})
         return
       }
       if(!bottom){
         scrollBy({top:Math.max(1,Math.floor(innerHeight*.85)),behavior:"instant"})
         count++
       }
       port.postMessage({count,found:seen.size,bottom,hidden:document.hidden})
     }catch(e){
       restore()
       port.postMessage({error:e.message})
     }
   })
   scrollTo({top:0,behavior:"instant"})
 })
})()
