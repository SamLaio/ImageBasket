(()=>{
 const urls=new Set()
 function add(raw){
   if(!raw?.trim())return
   try{
     const u=new URL(raw,document.baseURI)
     if(!/^https?:$/.test(u.protocol)&&!/^data:image\//i.test(u.href))return
     u.hash=""
     urls.add(u.href)
   }catch{}
 }
 function walk(root){
   for(const e of root.querySelectorAll("*")){
     if(e.shadowRoot)walk(e.shadowRoot)
     if(e.matches("img,picture source,input[type=image]")){
       add(e.currentSrc)
       for(const a of ["src","data-src","data-original","data-lazy-src","data-full","data-large","data-full-src","data-orig-file","data-high-res-src","data-large-file","data-original-src","data-zoom","data-zoom-image"])add(e.getAttribute(a))
       for(const a of ["srcset","data-srcset"])
         for(const m of (e.getAttribute(a)||"").matchAll(/(?:^|,)\s*(\S+?)(?:\s+[^,]*)?(?=,|$)/g))add(m[1])
     }
     if(e.matches("a,figure,picture"))for(const a of ["data-full","data-original","data-zoom-image","data-large-file"])add(e.getAttribute(a))
     if(e.matches("image"))add(e.href?.baseVal)
     if(e.matches("video"))add(e.poster)
     if(e.matches('meta[property="og:image"],meta[name="twitter:image"]'))add(e.content)
     if(e.matches("a")&&/\.(png|jpe?g|webp|avif|gif|svg|bmp|ico)([?#]|$)/i.test(e.href))add(e.href)
     for(const p of [null,"::before","::after"]){
       const s=getComputedStyle(e,p)
       for(const m of (s.backgroundImage+" "+s.content+" "+s.maskImage).matchAll(/url\(["']?(.*?)["']?\)/g))add(m[1])
     }
   }
 }
 walk(document)
 for(const r of performance.getEntriesByType("resource"))if(r.initiatorType==="img")add(r.name)
 return [...urls]
})()

