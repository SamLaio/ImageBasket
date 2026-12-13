const requests = new Map()
browser.webRequest.onBeforeRequest.addListener(d=>{
  if(d.tabId>=0) requests.delete(d.tabId)
},{urls:["<all_urls>"],types:["main_frame"]})
browser.webRequest.onCompleted.addListener(d=>{
  if(d.tabId<0 || d.statusCode>=400) return
  if(d.type!=="image" && !d.responseHeaders?.some(h=>h.name.toLowerCase()==="content-type" && /^image\//i.test(h.value))) return
  if(!requests.has(d.tabId)) requests.set(d.tabId,new Set())
  requests.get(d.tabId).add(d.url)
},{urls:["http://*/*","https://*/*"]},["responseHeaders"])
browser.tabs.onRemoved.addListener(id=>requests.delete(id))
function openGallery(tab,scroll=false){
  const url=browser.runtime.getURL("gallery.html")+(scroll?"?scroll=1":"")+"#"+tab.id
  return browser.tabs.create({url})
}
browser.browserAction.onClicked.addListener(tab=>openGallery(tab))
const contexts=["page","selection","image","link","frame","editable","video","audio"]
const documentUrlPatterns=["http://*/*","https://*/*"]
browser.menus.create({id:"picpick",title:"拾圖籃 ImageBasket",contexts,documentUrlPatterns})
for(const [id,title] of [["scan","掃描此頁圖片"],["scroll","自動捲動並掃描此頁圖片"]]){
  browser.menus.create({id,title,parentId:"picpick",contexts,documentUrlPatterns})
}
browser.menus.onClicked.addListener((info,tab)=>{
  if(tab && ["scan","scroll"].includes(info.menuItemId))return openGallery(tab,info.menuItemId==="scroll")
})
browser.runtime.onMessage.addListener(async id=>{
  const frames=await browser.tabs.executeScript(id,{file:"scan.js",allFrames:true})
  return [...frames.flat(),...requests.get(id)||[]]
})
