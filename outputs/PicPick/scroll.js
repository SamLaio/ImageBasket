(async()=>{
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const start=scrollY, seen=new Set()
 let stable=0, previous=-1
 try{
   scrollTo({top:0,behavior:"instant"})
   for(let i=0;i<60;i++){
     await wait(550)
     for(const img of document.images)if(img.currentSrc)seen.add(img.currentSrc)
     const bottom=document.scrollingElement.scrollHeight-innerHeight
     stable=scrollY>=bottom-2 && bottom===previous ? stable+1 : 0
     if(stable>=3)break
     previous=bottom
     scrollBy({top:Math.max(200,innerHeight*.85),behavior:"instant"})
   }
 }finally{scrollTo({top:start,behavior:"instant"})}
 return [...seen]
})()
