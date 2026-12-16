const test=require('node:test')
const assert=require('node:assert/strict')
const O=require('../miniprogram/lib/orbit')
const L=require('../miniprogram/lib/island-life')
const V=require('../miniprogram/lib/visits')
const M=require('../miniprogram/lib/world')
const G=require('../miniprogram/lib/journal')
function mock(log){
 return new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:k.includes('Gradient')?()=>({addColorStop(){}}):(...args)=>log.push([k,...args]),set:(o,k,v)=>{o[k]=v;return true}})
}
test('globe landmarks default visible, rotate around and can be occluded',()=>{
 const screen=mock([])
 const ids=['map-pier','map-orchard','map-studio']
 const f=(a,pitch=.12)=>O.frame(screen,M.empty(),[a,pitch],[],null,{featured:'orchard',phase:.45})
 const front=f(.04)
 for(const id of ids)assert.ok(front.some(x=>x.id===id))
 const shifted=f(.48)
 assert.notEqual(front.find(x=>x.id==='map-orchard').x,shifted.find(x=>x.id==='map-orchard').x)
 assert.equal(f(Math.PI).some(x=>x.id==='map-pier'),false)
})
test('each authored daily effect changes its scene and settles without mutating events',()=>{
 for(const effect of L.effects){
   const event=V.cards.find(x=>x.effect===effect),a=[],b=[]
   assert.ok(event?.id)
   const raw=JSON.stringify(event)
   L.draw(mock(a),event,[240,126],.28,true)
   L.draw(mock(b),event,[240,126],1,true)
   assert.notDeepEqual(a,b,effect)
   assert.equal(JSON.stringify(event),raw)
   assert.equal(a.filter(x=>x[0]==='save').length,a.filter(x=>x[0]==='restore').length)
   assert.equal(b.filter(x=>x[0]==='save').length,b.filter(x=>x[0]==='restore').length)
 }
})
test('native daily view is one automatic scene animation per local date; tapping globe hit opens its district',()=>{
 let page,draws=0
 const mem=new Map(),now=G.dateKey(new Date())
 global.wx={getStorageSync:k=>mem.get(k)||'',setStorageSync:(k,v)=>mem.set(k,v),getAppBaseInfo:()=>({reduceMotionEnabled:true})}
 global.Page=p=>{page=p;page.setData=(d,cb)=>{Object.assign(page.data,d);cb?.()}}
 const mod=require.resolve('../miniprogram/pages/planet/index');delete require.cache[mod];require(mod)
 try{
   page.onLoad();page.onShow()
   assert.equal(page.data.todayVisit.date,now)
   page.textures={base:{}}
   page.playLife=()=>{draws++}
   page.autoLife();page.autoLife()
   assert.equal(draws,1);assert.equal(mem.get('sp.harbor.life.first-date'),now)
   page.firstLife=null;page.autoLife();assert.equal(draws,1)
   page.setZoom(1);page.rect={left:0,top:0,width:480,height:331};page.minTap=22
   page.dots=[{id:'map-pier',x:80,y:80,r:18}]
   page.touchStart({touches:[{clientX:80,clientY:80}]})
   page.touchEnd({touches:[],changedTouches:[{clientX:80,clientY:80}]})
   assert.equal(page.data.district,'pier')
   assert.equal(page.data.zoomPercent,0)
   page.openVisit()
   assert.equal(page.data.district,page.data.todayVisit.locationId)
   assert.equal(draws,page.data.todayVisit.locationId==='pier'?3:2)
   assert.equal(page.book.entries.length,0);assert.deepEqual(page.book.eventDays,{})
 }finally{page.onUnload();delete global.wx;delete global.Page}
})
