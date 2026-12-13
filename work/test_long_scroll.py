from pathlib import Path
from selenium import webdriver
import tempfile,http.server,threading,time,zipfile,functools
p=Path('src')
base=Path(tempfile.mkdtemp(dir='work/Album18'))
(base/'page.html').write_text("""<title>Long</title><style>body{margin:0}img{display:block;height:10vh}</style><body><script>
let observer=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting)e.target.src='/pic.svg?i='+e.target.id
}))
for(let i=0;i<600;i++){
 let img=document.createElement('img');img.id=i;document.body.append(img);observer.observe(img)
}
</script></body>""")
(base/'pic.svg').write_bytes((p/'icon.svg').read_bytes())
events=[]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path.startswith('/event/'):
   events.append(self.path);print(self.path,flush=True);self.send_response(204);self.end_headers()
  else:super().do_GET()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=base))
threading.Thread(target=server.serve_forever,daemon=True).start()
root='http://127.0.0.1:'+str(server.server_port)
with zipfile.ZipFile(base/'test.xpi','w') as z:
 for f in p.iterdir():
  s=f.read_text(encoding='utf8')
  if f.name=='background.js':s+="""
browser.tabs.onUpdated.addListener((id,c,t)=>{
 if(c.status==='complete'&&t.url?.endsWith('/page.html'))openGallery(t,true)
})"""
  if f.name=='gallery.js':s=s.replace('\nscan()','''
;(async()=>{
 const id=Number(location.hash.slice(1))
 const report=msg=>fetch("ROOT/event/"+msg)
 const capped=await scrollPage(id,2)
 await report("limit-"+capped.capped+"-"+capped.count)
 const manual=scrollPage(id,0)
 setTimeout(()=>stopScroll.click(),800)
 await report("stop-"+(await manual).stop)
 $("#foreground").checked=true
 await scan()
 const [y]=await browser.tabs.executeScript(id,{code:"scrollY"})
 await report("debug-"+errors.length+"-"+document.querySelector("#status").textContent.slice(0,28))
 await report("done-"+rows.filter(r=>r.url.includes("pic.svg?i=")).length+"-"+y)
})().catch(e=>fetch("ROOT/event/error-"+encodeURIComponent(e.message)))'''.replace('ROOT',root))
  z.writestr(f.name,s)
o=webdriver.FirefoxOptions()
o.add_argument('-headless')
with webdriver.Firefox(options=o) as d:
 d.install_addon(str((base/'test.xpi').resolve()),temporary=True)
 d.get(root+'/page.html')
 for _ in range(130):
  if len(events)>=4 or any('error-' in e for e in events):break
  time.sleep(1)
 events=[e for e in events if "debug-" not in e]
 assert events==['/event/limit-true-2','/event/stop-true','/event/done-600-0'],events
