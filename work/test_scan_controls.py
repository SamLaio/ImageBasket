from selenium import webdriver
from pathlib import Path
from PIL import Image,ImageDraw
import zipfile,threading,http.server,time,os
p=Path.cwd()/'outputs/PicPick'
import tempfile
Path('work/Album18').mkdir(exist_ok=True)
os.chdir(tempfile.mkdtemp(dir='work/Album18'))
Path('test.html').write_text('<title>Start</title>')
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
root='http://127.0.0.1:'+str(server.server_port)
for size in [120,600]:
 im=Image.new('RGB',(size,size),'orange')
 ImageDraw.Draw(im).ellipse((0,0,size-1,size-1),fill='green')
 im.save(str(size)+'.png')
Image.new('RGB',(320,220),'blue').save('lazy.jpg')
Path('one.html').write_text('<meta charset="utf-8"><title>【攻略】手把/教學</title><img src="120.png" data-original="600.png">',encoding="utf8")
Path('two.html').write_text('<title>Second</title><body style="height:3000px"><script>onscroll=()=>{if(scrollY>300&&!document.images.length){let i=new Image();i.src="lazy.jpg";document.body.append(i)}}</script>')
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
 await new Promise(resolve=>window.addEventListener("load",resolve,{once:true}))
 const running=scan(true)
 if(!save.disabled||document.querySelector("button:disabled:not(#save),input:disabled,textarea:disabled,select:disabled"))throw Error("controls locked")
 $("#pathHelp").click()
 if(!$("#pathGuide").matches(":popover-open"))throw Error("help unavailable")
 $("#pathGuide").hidePopover()
 $("#series").click()
 if(!$("#generator").open)throw Error("series unavailable")
 $("#cancel").click()
 $("#none").click()
 folder.value="Album15/{title}/{title}_{filename}"
 $("#min").value=100
 mode.value="normal"
 await running
 if(!save.disabled||rows.some(r=>r.box.checked)||$("#min").value!=="100"||!folder.value.startsWith("Album15"))throw Error("state lost")
 $("#all").click()
 if(save.disabled)throw Error("download locked")
 const counts=()=>rows.filter(r=>!r.el.hidden).length
 const result=[rows.length,counts()]
 $("#format").value="png"; refresh();result.push(counts())
 $("#format").value="";$("#high").value=250;$("#min").value=300;refresh();result.push(counts())
 $("#high").value=$("#min").value="";refresh()
 folder.value="Album15/{title}/{title}_{filename}"
 await save.onclick()
 await fetch("ROOT/result-"+result.join("-")+"-"+errors.length)
})().catch(e=>fetch("ROOT/error-"+encodeURIComponent(e.message)))'''.replace("ROOT",root))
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
 for _ in range(35):
  if len(list(Path("Album15").rglob("*.*")))>=2:break
  time.sleep(1)
 assert Path("Album15/【攻略】手把_教學/【攻略】手把_教學_600.png").exists()
 assert Path("Album15/Second/Second_lazy.jpg").exists()
 print([(f.name,Image.open(f).size) for f in Path("Album15").rglob("*.*")])
