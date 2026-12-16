// Preview adapter, not a WeChat emulator. Dynamic text never reaches innerHTML.
const root=document.querySelector('main')
const dialog=document.querySelector('dialog')
const toast=document.querySelector('#toast')
let timer,app,home,calendar=false,queued=false
const extraStyle=el('style');document.head.append(extraStyle)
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
  if(showCancel!==false) action('取消',()=>{if(success&&!itemList)success({confirm:false})},'#666')
  dialog.showModal()
}
function loadKey(k){const v=localStorage.getItem(k);return v===null?'':JSON.parse(v)}
const appShow=new Set(),appHide=new Set()
const wx={
  musicPreviewSource:track=>'data:audio/mpeg;base64,'+AudioBytes[track],
  onAppShow:f=>appShow.add(f),offAppShow:f=>appShow.delete(f),
  onAppHide:f=>appHide.add(f),offAppHide:f=>appHide.delete(f),
  createInnerAudioContext:()=>{
    const node=new Audio()
    return {set obeyMuteSwitch(v){},set src(v){node.src=v},set loop(v){node.loop=v},set volume(v){node.volume=v},
      onPlay:fn=>node.addEventListener('playing',fn),
      onError:fn=>node.addEventListener('error',fn),
      play:()=>node.play(),stop:()=>{node.pause();node.currentTime=0},destroy:()=>{node.pause();node.removeAttribute('src');node.load()}}
  },
  getMenuButtonBoundingClientRect:()=>({top:0,height:0}),
  getWindowInfo:()=>({pixelRatio:devicePixelRatio}),
  getAppBaseInfo:()=>({reduceMotionEnabled:matchMedia('(prefers-reduced-motion: reduce)').matches}),
  createSelectorQuery:()=>({select(selector){return {fields(){return {exec(fn){const node=root.querySelector(selector);if(!node){fn([null]);return}const r=node.getBoundingClientRect();fn([{node,width:r.width,height:r.height,top:r.top,left:r.left}])}}}}}}),
  getStorageSync:loadKey,setStorageSync:(k,v)=>localStorage.setItem(k,JSON.stringify(v)),
  removeStorageSync:k=>localStorage.removeItem(k),
  pageScrollTo:({scrollTop,selector})=>{
    const y=selector?root.querySelector(selector)?.getBoundingClientRect().top+window.scrollY:scrollTop
    if(Number.isFinite(y))window.scrollTo(0,y)
    app.onPageScroll?.({scrollTop:window.scrollY})
  },
  navigateTo:({url})=>{
    if(!url.startsWith('/pages/calendar/index'))return
    app.onHide?.();calendar=true
    extraStyle.textContent=calendarCss
    calendarFactory(page=>{app=page;bindPage(page)})
    app.onLoad({date:url.split('?date=')[1]||''});app.onShow();window.scrollTo(0,0)
  },
  navigateBack:()=>{
    if(!calendar)return
    calendar=false;extraStyle.textContent='';app=home
    app.ctx=null;app.onShow();repaint();app.mountWorld();window.scrollTo(0,0)
  },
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
const touches=new Map()
const events=new Map([['bindinput','input'],['bindchanging','input'],['bindchange','change'],['bindblur','blur'],['bindtap','click'],['bindtouchstart','pointerdown'],['catchtouchmove','pointermove'],['bindtouchend','pointerup'],['bindtouchcancel','pointercancel']])
function invoke(node,e,key){
  if(key==='click'&&node._actions[key]==='$back'){wx.navigateBack();return}
  const point={clientX:e.clientX,clientY:e.clientY}
  if(key==='pointerdown'){
    const r=node.getBoundingClientRect();app.rect={...app.rect,top:r.top,left:r.left};app.rectScroll=app.scroll=window.scrollY
    node.setPointerCapture(e.pointerId);touches.set(e.pointerId,point)
  }
  if(key==='pointermove'){
    if(!node.hasPointerCapture(e.pointerId))return
    touches.set(e.pointerId,point)
  }
  if(key==='pointerup'||key==='pointercancel')touches.delete(e.pointerId)
  app[node._actions[key]]({detail:{value:e.target.value},currentTarget:node,touches:[...touches.values()],changedTouches:[point]})
}
function repaint(){
  queued=false
  const out=document.createDocumentFragment()
  let parent=out
  function append(value){parent.append(document.createTextNode(String(value)))}
  function element(tag,attrs,children){
    const node=el(({image:'img',view:'div',text:'span',slider:'input'})[tag]||tag);node._actions={}
    if(tag==='slider'){node.type='range';node.dataset.field='zoom'}
    if(tag==='canvas')node.createImage=()=>{
      const image=new Image(),prop=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')
      Object.defineProperty(image,'src',{set(value){prop.set.call(this,sceneAssets[value]||value)},get(){return prop.get.call(this)}});return image
    }
    for(const [name,value] of Object.entries(attrs)){
      if(events.has(name)){
        const evt=events.get(name)
        node._actions[evt]=value
        node.addEventListener(evt,e=>invoke(node,e,evt))
      }else if(name==='disabled')node.disabled=!!value
      else if(name==='value')node.value=value
      else if(name==='src')node.src=sceneAssets[value]||rabbit
      else if(/^data-|^aria-/.test(name)||['id','style','class','maxlength','placeholder','role','min','max','step'].includes(name))node.setAttribute(name,value)
    }
    parent.append(node);const old=parent;parent=node;children();parent=old
  }
  if(calendar){
    element('view',{class:'calendar-preview-nav'},()=>element('button',{bindtap:'$back'},()=>append('‹ 星球')))
    calendarTemplate(app.data,element,append)
  }else template(app.data,element,append)
  function sync(a,b){
    const aa=Array.from(a.childNodes),bb=Array.from(b.childNodes)
    for(let i=0;i<Math.max(aa.length,bb.length);i++){
      const x=aa[i],y=bb[i]
      if(!y){x.remove();continue}
      if(!x){a.append(y);continue}
      if(x.nodeName!==y.nodeName||x.nodeType===1&&(x.id!==y.id||x.dataset.field!==y.dataset.field||Object.keys(x._actions).join()!==Object.keys(y._actions).join())){x.replaceWith(y);continue}
      if(x.nodeType===3){if(x.nodeValue!==y.nodeValue)x.nodeValue=y.nodeValue;continue}
      x._actions=y._actions
      for(const attr of Array.from(x.attributes))if(!y.hasAttribute(attr.name)&&!(x.tagName==='CANVAS'&&['width','height'].includes(attr.name)))x.removeAttribute(attr.name)
      for(const attr of y.attributes)if(x.getAttribute(attr.name)!==attr.value)x.setAttribute(attr.name,attr.value)
      if(x.dataset.field&&x.value!==y.value&&!(x.type==='range'&&x.matches(':active')))x.value=y.value
      if(x.tagName!=='CANVAS')sync(x,y)
    }
  }
  sync(root,out)
}
function bindPage(page){
  page.setData=(patch,cb)=>{Object.assign(page.data,patch);if(!queued){queued=true;queueMicrotask(repaint)}if(cb)queueMicrotask(cb)}
}
function Page(page){
  home=app=page;bindPage(page)
  app.onLoad()
  repaint()
  app.onReady()
  app.onShow?.()
  window.addEventListener('resize',()=>app.onReady?.())
  document.addEventListener('visibilitychange',()=>{if(document.hidden){appHide.forEach(f=>f());app.onHide?.()}else{appShow.forEach(f=>f());app.onShow?.()}})
  window.addEventListener('pagehide',()=>app.onHide?.())
}
