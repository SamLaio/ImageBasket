from selenium import webdriver
from pathlib import Path
import zipfile,threading,http.server,time,os
base=Path.cwd()
p=base/'outputs/PicPick'
port=39128
with zipfile.ZipFile('work/test.xpi','w') as z:
 for f in p.iterdir():
  data=f.read_text(encoding='utf-8-sig')
  if f.name=='background.js': data+="""
browser.tabs.onUpdated.addListener((id,c,t)=>{
 if(c.status==='complete' && t.url?.endsWith('/test.html')) browser.tabs.create({url:browser.runtime.getURL('gallery.html')+'#'+id})
})"""
  if f.name=="gallery.js": data+="""
setTimeout(async()=>{await scan();await save.onclick();fetch("http://127.0.0.1:PORT/"+encodeURIComponent(statusLine.textContent))},900)
""".replace("PORT",str(port))
  z.writestr(f.name,data)
os.chdir('work')
Path('test.html').write_text('<img src="a.svg"><img src="a.svg#x"><div style="background:url(b.svg)"></div><script>fetch("c.svg")</script>')
for n in 'abc':Path(n+'.svg').write_text((p/'icon.svg').read_text().replace('006958','006958' if n!='c' else '444444'))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
o=webdriver.FirefoxOptions()
o.add_argument('-headless')
o.set_preference('browser.download.folderList',2)
o.set_preference('browser.download.dir',str(Path.cwd()))
with webdriver.Firefox(options=o) as d:
 d.install_addon(str(Path('test.xpi').resolve()),temporary=True)
 d.get('http://127.0.0.1:%s/test.html'%server.server_port)
 time.sleep(5)
 print(list(Path("PicPick").rglob("*")))
