from selenium import webdriver
from pathlib import Path
from PIL import Image,ImageDraw
import zipfile,threading,http.server,time,os
p=Path.cwd()/'outputs/PicPick'
os.chdir('work')
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
root='http://127.0.0.1:'+str(server.server_port)
for size in [120,600]:
 im=Image.new('RGB',(size,size),'orange')
 ImageDraw.Draw(im).ellipse((0,0,size-1,size-1),fill='green')
 im.save(str(size)+'.png')
Image.new('RGB',(320,220),'blue').save('lazy.jpg')
Path('one.html').write_text('<img src="120.png" data-original="600.png">')
Path('two.html').write_text('<body style="height:3000px"><script>onscroll=()=>{if(scrollY>300&&!document.images.length){let i=new Image();i.src="lazy.jpg";document.body.append(i)}}</script>')
with zipfile.ZipFile('test2.xpi','w') as z:
 for f in p.iterdir():
  data=f.read_text(encoding='utf-8-sig')
  if f.name=='background.js': data+="""
browser.tabs.onUpdated.addListener((id,c,t)=>{
 if(c.status==='complete' && t.url?.endsWith('/test.html')) browser.tabs.create({url:browser.runtime.getURL('gallery.html')+'#'+id})
})"""
  if f.name=='gallery.js': data=data.replace('\nscan()',''' 
;(async()=>{
 $("#urls").value="ROOT/one.html ROOT/two.html ROOT/one.html"
 $("#scroll").checked=true
 await scan(true)
 const counts=()=>rows.filter(r=>!r.el.hidden).length
 const result=[rows.length,counts()]
 $("#format").value="png"; refresh();result.push(counts())
 $("#format").value="";$("#high").value=250;$("#min").value=300;refresh();result.push(counts())
 $("#high").value=$("#min").value="";refresh()
 folder.value="Album15/{time}/test_{filename}"
 await save.onclick()
 await fetch("ROOT/result-"+result.join("-")+"-"+errors.length)
})()'''.replace("ROOT",root))
  if f.name=='gallery.js':
   data=data.replace('   await wait(650)','   await fetch("'+root+'/hidden-"+(await browser.tabs.get(id)).hidden+"-"+id);await wait(650)').replace(' await save.onclick()', ''' await save.onclick()
 mode.value="normal"
 $("#scroll").checked=false
 $("#urls").value="'''+root+'''/one.html"
 await scan(true)
 await fetch("'''+root+'''/clean-"+(workerId===null))''')
  z.writestr(f.name,data)
o=webdriver.FirefoxOptions()
o.add_argument('-headless')
o.set_preference('browser.download.folderList',2)
o.set_preference('browser.download.dir',str(Path.cwd()))
with webdriver.Firefox(options=o) as d:
 d.install_addon(str(Path('test2.xpi').resolve()),temporary=True)
 d.get(root+'/test.html')
 time.sleep(26)
 print([(f.name,Image.open(f).size) for f in Path("Album15").rglob("*.*")])

