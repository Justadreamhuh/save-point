// Preview adapter, not a WeChat emulator. Dynamic text never reaches innerHTML.
const root=document.querySelector('main')
const dialog=document.querySelector('dialog')
const toast=document.querySelector('#toast')
let timer,app,queued=false,refreshing=false
function el(tag,text){
  const node=document.createElement(tag)
  if(text!==undefined) node.textContent=text
  return node
}
function popup({title,content,editable,placeholderText,confirmText,confirmColor,showCancel,success,itemList}){
  dialog.replaceChildren()
  if(title) dialog.append(el('h3',title))
  let input
  if(editable){
    input=el('textarea')
    input.value=content||''
    input.placeholder=placeholderText||''
    dialog.append(input)
  } else if(content) dialog.append(el('p',content))
  function action(label,handler,color){
    const button=el('button',label)
    if(color) button.style.color=color
    button.onclick=()=>{dialog.close();handler()}
    dialog.append(button)
  }
  if(itemList) itemList.forEach((x,i)=>action(x,()=>success({tapIndex:i})))
  else action(confirmText||'知道了',()=>success&&success({confirm:true,content:input?.value}),confirmColor)
  if(showCancel!==false) action('取消',()=>{},'#666')
  dialog.showModal()
}
function loadKey(k){const v=localStorage.getItem(k);return v===null?'':JSON.parse(v)}
const wx={
  getMenuButtonBoundingClientRect:()=>({top:26,height:34}),
  getStorageSync:loadKey,setStorageSync:(k,v)=>localStorage.setItem(k,JSON.stringify(v)),
  removeStorageSync:k=>localStorage.removeItem(k),
  pageScrollTo:({scrollTop})=>window.scrollTo(0,scrollTop),
  showToast:({title})=>{toast.textContent=title; clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',2100)},
  showModal:cfg=>popup({...cfg,content:cfg.content?.replace('将打开微信分享面板。建议只发给自己的文件传输助手。','预览版将下载到当前设备。').replace('微信小程序缓存','浏览器本地存储')}),
  showActionSheet:cfg=>popup({...cfg,itemList:cfg.itemList.map(x=>x.replace('从聊天文件导入','从本机文件导入'))}),
  setClipboardData:({data})=>{if(navigator.clipboard) navigator.clipboard.writeText(data).then(()=>wx.showToast({title:'已复制'})).catch(()=>popup({content:data,showCancel:false}));else popup({content:data,showCancel:false})},
  env:{USER_DATA_PATH:'preview'},files:new Map(),
  getFileSystemManager:()=>({
    writeFile:({filePath,data,success})=>{wx.files.set(filePath,data);success()},
    readFile:({filePath,success,fail})=>filePath.text().then(data=>success({data})).catch(fail),
    unlink:({filePath})=>wx.files.delete(filePath)
  }),
  shareFileMessage:({fileName,filePath,complete})=>{
    const a=el('a')
    a.href=URL.createObjectURL(new Blob([wx.files.get(filePath)],{type:'application/json'}))
    a.download=fileName;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);complete()
  },
  chooseMessageFile:({success})=>{
    const file=el('input');file.type='file';file.accept='.json'
    file.onchange=()=>{const f=file.files[0];if(f)success({tempFiles:[{path:f,size:f.size}]})}
    file.click()
  }
}
function repaint(){
  queued=false
  const out=document.createDocumentFragment()
  const focus=document.activeElement
  let parent=out
  function append(value){parent.append(document.createTextNode(String(value)))}
  function element(tag,attrs,children){
    const node=el(tag==='image'?'img':tag)
    for(const [name,value] of Object.entries(attrs)){
      const event={bindinput:'input',bindtap:'click',bindfocus:'focus',bindblur:'blur'}[name]
      if(event){
        node.addEventListener(event,e=>{
          if(refreshing) return
          app[value]({detail:{value:e.target.value},currentTarget:e.currentTarget})
        })
      } else if(name==='disabled') node.disabled=!!value
      else if(name==='value') node.value=value
      else if(name==='src') node.src=rabbit
      else if(['style','class','maxlength','aria-label','placeholder','data-field','data-id'].includes(name)) node.setAttribute(name,value)
    }
    if(tag==='input'||tag==='textarea') node.dataset.editor=attrs['data-field']||'query'
    parent.append(node)
    const old=parent;parent=node;children();parent=old
  }
  template(app.data,element,append)
  refreshing=true
  // Keep the real input alive during IME composition, and keep the tapped button
  // stable between pointerdown, input blur and click.
  function sync(a,b){
    const aa=Array.from(a.childNodes),bb=Array.from(b.childNodes)
    for(let i=0;i<Math.max(aa.length,bb.length);i++) {
      const x=aa[i],y=bb[i]
      if(!y){x.remove();continue}
      if(!x){a.append(y);continue}
      if(x.nodeName!==y.nodeName || x.nodeType===1 && (x.dataset.id!==y.dataset.id || x.dataset.editor!==y.dataset.editor || x.tagName==='BUTTON')){
        // Button listeners are bound to template data. Keep the old listener only for
        // the same action; rebuild when switching views.
        if(x.tagName==='BUTTON' && y.tagName==='BUTTON' && x.outerHTML===y.outerHTML) continue
        x.replaceWith(y);continue
      }
      if(x.nodeType===3){if(x.nodeValue!==y.nodeValue)x.nodeValue=y.nodeValue;continue}
      for (const attr of Array.from(x.attributes)) if(!y.hasAttribute(attr.name)) x.removeAttribute(attr.name)
      for (const attr of y.attributes) if(x.getAttribute(attr.name)!==attr.value) x.setAttribute(attr.name,attr.value)
      if(x.dataset.editor && (x!==focus || x.value!==y.value)) x.value=y.value
      sync(x,y)
    }
  }
  sync(root,out)
  refreshing=false
}
function Page(page){
  app=page
  app.setData=patch=>{
    Object.assign(app.data,patch)
    if(!queued){queued=true;queueMicrotask(repaint)}
  }
  app.onLoad()
  document.addEventListener('visibilitychange',()=>document.hidden?app.onHide():app.onShow())
  window.addEventListener('pagehide',()=>app.onHide())
}
