function load(file){
 const name=file.split('/').pop()
 if(!cache[name]){
  const m={exports:{}}
  defs[name](m,load)
  cache[name]=m.exports
 }
 return cache[name]
}
let page,timer
function Page(p){page=p}
const wx={
 saveLocalFile(name,text){
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
 },
 orbitPreview(){requestAnimationFrame(()=>{const c=root.querySelector('canvas');if(c)page.usePlanet(c)})},
 musicPreviewSource:k=>songs[k],
 createInnerAudioContext(){
   const a=new Audio()
   a.onPlay=f=>a.onplaying=f
   a.onError=f=>a.onerror=f
   a.stop=()=>a.pause()
   a.destroy=()=>{a.onplaying=null;a.onerror=null;a.removeAttribute('src')}
   return a
 },
 getAppBaseInfo(){return {reduceMotionEnabled:matchMedia("(prefers-reduced-motion: reduce)").matches}},
 getWindowInfo(){const desk=innerWidth>600,w=desk?390:innerWidth,h=desk?Math.min(innerHeight-36,844):innerHeight;return {windowHeight:h,windowWidth:w,screenHeight:h,statusBarHeight:32,safeArea:{bottom:h-20}}},
 getMenuButtonBoundingClientRect(){return {top:38}},
 getStorageSync(k){return JSON.parse(localStorage.getItem(k)||'""')},
 setStorageSync(k,v){localStorage.setItem(k,JSON.stringify(v))},
 hideKeyboard(){document.activeElement.blur()},
 showToast({title}){
   let t=document.getElementById('toast')||document.createElement('div')
   t.id='toast';t.style='position:fixed;top:37%;left:50%;transform:translateX(-50%);background:#0b1c2bd9;color:white;padding:14px 20px;z-index:80'
   document.body.appendChild(t);t.textContent=title;clearTimeout(timer);timer=setTimeout(()=>t.remove(),1600)
 },
 showModal({title,content,success}){success({confirm:confirm(title+'\n'+content)})},
 setClipboardData(o){navigator.clipboard.writeText(o.data).then(()=>wx.showToast({title:'已复制'}),o.fail)},
 getClipboardData(o){navigator.clipboard.readText().then(data=>o.success({data}),o.fail)},
 createWebAudioContext(){return new AudioContext()}
}
const render=$gwx('./pages/home/index.wxml')
const root=document.querySelector('main')
function make(v){
 if(typeof v!=='object')return document.createTextNode(v??'')
 if(!v.tag||v.tag==='virtual'){
   const f=document.createDocumentFragment();for(const c of v.children||[])f.appendChild(make(c));return f
 }
 const a=v.attr||{},tag=v.tag.slice(3),el=document.createElement(({slider:'input',canvas:'canvas',image:'img',input:'input',textarea:'textarea',button:'button'})[tag]||'div')
 if(tag==='slider'){el.type='range';el.style.width='94%';el.style.accentColor='#80563f';el.value=a.value}
 if(a.openType==='share'||a['open-type']==='share'){
  el.dataset.share='growth';el.addEventListener('click',()=>window.alert('微信分享预览 · '+page.onShareAppMessage({from:'button'}).title))
 }
 if(a.class)el.className=a.class
 if(a.style)el.style=a.style
 if(a.ariaLabel)el.setAttribute("aria-label",a.ariaLabel)
 if(tag==="image")el.alt=a.ariaLabel||""
 if(a.src){el.src=images[a.src]||'';el.draggable=false}
 if(a.placeholder)el.placeholder=a.placeholder
 if(a.value)el.value=a.value
 if(a.maxlength)el.maxLength=Number(a.maxlength)
 if(a['data-id']!==undefined)el.dataset.id=a['data-id']
 for(const [k,h] of Object.entries(a)){
   const name=k.replace(/^(bind|catch)/,'')
   if(k===name||!page[h])continue
   const ev=({tap:'click',confirm:'keydown'})[name]||name
   if(ev==='click'){
     el.dataset.click=h
     if((el.tagName==='DIV'&&!['noop','dismiss'].includes(h))||el.classList.contains('x')){
       el.tabIndex=0;el.setAttribute('role','button')
       el.addEventListener('keydown',e=>{if(e.target===el&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();el.click()}})
     }
   }
   el.addEventListener(ev,e=>{
     if(name==='confirm'&&(e.key!=='Enter'||e.isComposing))return
     if(k.startsWith('catch'))e.stopPropagation()
     const box=root.getBoundingClientRect()
     page[h]({currentTarget:{dataset:{id:a['data-id']}},detail:{value:el.value,x:e.clientX-box.x,y:e.clientY-box.y},touches:Array.from(e.touches||[],localPointer),changedTouches:Array.from(e.changedTouches||[],localPointer)})
   })
 }
 for(const child of v.children||[])el.appendChild(make(child))
 return el
}
load('index')
let last='',pending=false
function paint(){
 if(last==='fish'&&page.data.sheet==='fish'&&page.data.busy&&root.querySelector('.line')){
   const board=make(render(page.data,{})).querySelector('.pool')
   const old=root.querySelector('.line')
   const line=board.querySelector('.line')
   old.className=line.className;old.style.height=line.style.height
   old.replaceChildren(...line.children)
   if(page.data.hooked>=0)root.querySelector('[data-id="'+page.data.hooked+'"].bait')?.remove()
   return
 }
 if(last==='fish'&&page.data.sheet==='fish'&&root.querySelector('.line')&&page.data.hooked===-1&&!page.data.busy&&root.querySelector('.bait')&&root.querySelectorAll('.bait').length===5&&!root.querySelector('.pull')){
  root.querySelector('.line').style.transform='rotate('+page.data.aim+'deg)'
  return
 }
 const active=document.activeElement
 const caret=active?.classList.contains('find-idea')?active.selectionStart:null
 const pos=last===page.data.sheet?root.querySelector('.scroll')?.scrollTop:0
 last=page.data.sheet
 const tree=make(render(page.data,{}))
 if(root.querySelector('.river')&&tree.querySelector('.river')){
   const current=root.querySelector('.river'),fresh=tree.querySelector('.river')
   const previous=[...current.querySelectorAll('.boat')]
   fresh.querySelectorAll('.boat').forEach(el=>{
     const old=previous.find(x=>x.dataset.id===el.dataset.id)
     if(old){old.className=el.className;el.replaceWith(old)}
   })
   current.replaceChildren(...fresh.childNodes)
 }else root.replaceChildren(tree)
 for(const el of root.querySelectorAll('.stage,.deck,.destination'))el.inert=!!page.data.sheet||!!page.data.room&&!el.classList.contains('destination')
 if(pos&&root.querySelector('.scroll'))root.querySelector('.scroll').scrollTop=pos
 const canvas=root.querySelector('canvas')
 if(canvas)page.usePlanet(canvas)
 if(caret!==null){const field=root.querySelector('.find-idea');if(field){field.focus();field.setSelectionRange(caret,caret)}}
 if(page.data.focus)root.querySelector('input')?.focus()
}
page.setData=function(p){
 Object.assign(page.data,p)
 if(Object.keys(p).length===1&&p.music&&!['settings','songs'].includes(this.data.sheet)&&this.data.room!=='studio')return
 if(Object.keys(p).every(k=>['timerState','timerText','minutes'].includes(k))&&p.timerState==='running'&&root.querySelector('.big-time')&&root.querySelector('.room-dock .primary')?.textContent==='暂停'){
  root.querySelector('.big-time').textContent=p.timerText;return
 }
 if(!this.data.room&&Object.keys(p).every(k=>['timerState','timerText','minutes'].includes(k)))return
 if(Object.keys(p).length===1&&p.step!==undefined){
   const field=root.querySelector('.field')
   if(field){
     const btn=root.querySelector('.primary')
     const next=make(render(page.data,{})).querySelector('.primary')
     if(btn&&next)btn.replaceWith(next)
     return
   }
 }
 if(Object.keys(p).every(k=>['focus','text','editText','sleepInput','joyInput','nextInput','momentInput','tagTopic','tagToken','view','why','except','use'].includes(k))&&!p.focus)return
 if(Object.keys(p).length===1&&'turned' in p&&root.querySelector('canvas')){
  root.querySelector('canvas').style.opacity=p.turned?'1':'0'
  root.querySelector('.orbit-link').textContent=p.turned?'回正 ↺':'拖动星球'
  root.querySelectorAll('.tinyTree,.tinyPier,.tinyHome').forEach(x=>x.style.display=p.turned?'none':'')
  return
 }
 if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;paint()})}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing){const close=root.querySelector('.sheet .x,.letter .x,.return,.way-back');if(close)close.click()}})
page.onLoad({growth:new URLSearchParams(location.search).get('growth')});page.onShow()
document.addEventListener('pointerdown',()=>{if(page.music?.state().blocked&&!page.data.sheet)page.music.toggle()},{once:true})
document.addEventListener('visibilitychange',()=>document.hidden?page.onHide():page.onShow())
addEventListener('resize',()=>page.resize())


function localPointer(e){const box=root.getBoundingClientRect();return {clientX:e.clientX-box.left,clientY:e.clientY-box.top}}
document.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'&&page.data.scene===2&&e.target.closest('.stage')&&!e.target.closest('.cams,.orbit-link')){e.preventDefault();page.beginOrbit(localPointer(e))}
})
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons&&page.orbitStart)page.dragOrbit(localPointer(e))})
document.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&page.orbitStart)page.orbitEnd(localPointer(e))})
