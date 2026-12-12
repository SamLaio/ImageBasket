from pathlib import Path
from selenium import webdriver
p=Path('outputs/PicPick').resolve()
o=webdriver.FirefoxOptions()
o.add_argument('-headless')
o.set_preference("layout.css.devPixelsPerPx","1.0")
with webdriver.Firefox(options=o) as d:
 d.set_window_size(1440,1000)
 import http.server,threading
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 d.get('http://127.0.0.1:%s/outputs/PicPick/gallery.html'%server.server_port)
 js=(p/'gallery.js').read_text(encoding='utf8').replace('await browser.runtime.sendMessage(id)','["icon.svg"]').replace('await page(url)','["/work/600.png","/work/lazy.jpg","icon.svg"].map(x=>new URL(x,location.href).href)')
 d.execute_script(js)
 import time
 time.sleep(1)
 print(d.find_element('tag name','body').text[-210:]);d.save_screenshot('docs/media/gallery.png')
 d.find_element('id','series').click()
 d.find_element('id','baseUrl').send_keys('https://example.com/page/001')
 d.save_screenshot('docs/media/series.png')
