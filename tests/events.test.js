const test=require('node:test')
const assert=require('node:assert/strict')
const M=require('../miniprogram/lib/world')
const S=require('../miniprogram/lib/storage')
const G=require('../miniprogram/lib/planet')
const C=require('../miniprogram/pages/calendar/model')
const a=new Date(2026,11,16,20),b=new Date(2026,11,16,21),c=new Date(2026,11,17,21)
const local=()=>{const map=new Map();return {getStorageSync:k=>map.get(k)??'',setStorageSync:(k,v)=>map.set(k,v),removeStorageSync:k=>map.delete(k)}}
const event=id=>({currentTarget:{dataset:{id}}})
test('one offer per date; different days, completion and undo-by-deleting its source',()=>{
  let w=M.add(M.empty(),{text:'想弹琴'},a), first=w.entries[0]
  w=M.offerDay(w,first)
  assert.deepEqual(M.cardsFor(w,first.date).map(c=>c.id),['advance','rest','play'])
  assert.match(M.cardsFor(w,first.date)[0].suggest,/小节/)
  w=M.add(w,{text:'然后去散步'},b);w=M.offerDay(w,w.entries[0]);assert.equal(w.eventDays[first.date].proof,first.id)
  w=M.pickDay(w,first.date,'play');assert.throws(()=>M.pickDay(w,first.date,'rest'))
  assert.throws(()=>M.finishStep(w,first.date))
  w=M.saveStep(w,first.date,'随意玩五分钟');w=M.finishStep(w,first.date)
  assert.throws(()=>M.finishStep(w,first.date))
  w=M.add(w,{text:'再下一天的一句'},c);w=M.offerDay(w,w.entries[0])
  assert.equal(M.nextEvent(w).pending,'2026-12-17')
  assert.equal(C.indexWorld(w).get(first.date).card.done,true)
  assert.equal(C.indexWorld(w).get(first.date).notes.length,2)
  assert.equal(M.remove(w,first.id).eventDays[first.date],undefined)
})
test('compatible snapshot and choice-only backup merge is non-destructive',()=>{
  let w=M.add(M.empty(),{text:'这条原话不变'},a), e=w.entries[0]
  const old=JSON.parse(M.serialize(w));delete old.eventDays
  const local=M.normalize(old)
  w=M.pickDay(M.offerDay(w,e),e.date,'rest')
  const incoming=JSON.parse(M.serialize(M.saveStep(w,e.date,'喝杯水')))
  const merged=M.restore(local,incoming)
  assert.equal(merged.count,0);assert.equal(merged.eventCount,1)
  assert.equal(merged.book.eventDays[e.date].nextStep,'喝杯水')
  const competitor=M.pickDay(M.offerDay(local,e),e.date,'advance')
  assert.equal(M.restore(competitor,incoming).book.eventDays[e.date].pick,'advance')
})
test('actual mini program page connects save, defer, reopen, zoom, plan and calendar',()=>{
  let page,url
  const wxMock={...local(),navigateTo:r=>{url=r.url},getAppBaseInfo:()=>({reduceMotionEnabled:true})}
  global.wx=wxMock;global.Page=o=>{page=o;o.setData=(p,cb)=>{Object.assign(o.data,p);cb?.()}}
  const mod=require.resolve('../miniprogram/pages/planet/index');delete require.cache[mod]
  require(mod)
  try{
    page.onLoad();assert.equal(page.zoom,0);page.toggleZoom();assert.equal(page.data.wide,true)
    page.touchStart({touches:[{clientX:0,clientY:0},{clientX:100,clientY:0}]})
    page.touchMove({touches:[{clientX:-70,clientY:0},{clientX:170,clientY:0}]});assert.equal(page.data.wide,false)
    page.touchEnd({touches:[]})
    page.openWrite();page.type({detail:{value:'下班后弹了八小节琴'}});page.save()
    const day=page.book.entries[0].date
    assert.equal(page.data.panel,'');assert.equal(page.data.inlineCards,true)
    assert.equal(page.drawObjects.length,0)
    page.close();assert.equal(M.open(wxMock,S).eventDays[day].pick,'')
    page.showPending();page.chooseEvent(event('advance'))
    assert.equal(page.data.panel,'');assert.equal(page.drawObjects.length,1)
    assert.equal(page.data.eventResult.id,'advance')
    assert.equal(M.open(wxMock,S).eventDays[day].done,false)
    page.editEventStep();page.typeEventStep({detail:{value:'练第七小节'}});page.saveEventStep();page.completeEventStep()
    const saved=M.open(wxMock,S);assert.equal(saved.eventDays[day].done,true)
    const selected=C.indexWorld(saved).get(day)
    assert.equal(selected.notes[0].text,'下班后弹了八小节琴')
    assert.deepEqual(selected.card,{label:'再走一步',step:'练第七小节',done:true})
    page.openWrite();page.type({detail:{value:'又留一句'}});page.save()
    assert.equal(page.data.inlineCards,false)
    page.calendar();assert.equal(url,'/pages/calendar/index')
    page.calendar(day);assert.equal(url,'/pages/calendar/index?date='+day)
  }finally{page.onUnload();delete global.Page;delete global.wx}
})
test('the chosen world landmark stays after animation; no completed state required',()=>{
 const samples=Object.fromEntries(['advance','rest','play'].map((pick,i)=>['2026-12-'+(16+i),{pick,done:false}]))
 const g=new Proxy({},{get:(_,key)=>key.includes('Gradient')?()=>({addColorStop(){}}):()=>{},set:()=>true})
 for(const z of [0,.5,1]){
   const dots=G.frame(g,{...M.empty(),eventDays:samples},[.04,.12],[],null,null,z)
   for(const pick of ['advance','rest','play'])assert.ok(dots.some(o=>o.id==='event-'+pick))
 }
})

test('home slider and visit log stay independent of the journal and a visit remains claimable from calendar',()=>{
 const V=require('../miniprogram/lib/visits')
 let page,calendar
 const wxMock={...local(),getAppBaseInfo:()=>({reduceMotionEnabled:true})}
 const setup=(path,assign)=>{
   global.Page=o=>{assign(o);o.setData=(p,cb)=>{Object.assign(o.data,p);cb?.()}}
   const mod=require.resolve(path);delete require.cache[mod];require(mod)
 }
 global.wx=wxMock
 setup('../miniprogram/pages/planet/index',o=>{page=o})
 try{
   page.onLoad();page.onShow()
   const today=page.data.todayVisit.date,prev='2026-12-01'
   assert.ok(page.data.todayVisit&&!page.data.todayVisit.claimed)
   page.slideZoom({detail:{value:58}});assert.equal(page.zoom,.58)
   page.endZoom({detail:{value:100}});assert.equal(page.data.zoomPercent,100)
   page.visitPlace('studio');assert.equal(page.zoom,0);assert.equal(page.data.activePlace.id,'studio')
   page.openVisit();page.claimVisit();assert.equal(page.data.todayVisit.claimed,true)
   assert.equal(page.book.entries.length,0);assert.deepEqual(page.book.eventDays,{})
   M.write(wxMock,{...page.book,visits:V.openDay(page.book.visits,prev)})
   setup('../miniprogram/pages/calendar/index',o=>{calendar=o})
   calendar.onLoad({date:prev});calendar.onShow()
   assert.equal(calendar.data.visit.claimed,false)
   assert.equal(calendar.data.cells.find(x=>x.id===prev).active,false)
   calendar.claimGift();assert.equal(calendar.data.visit.claimed,true)
   assert.equal(V.seen(M.open(wxMock,S).visits,prev).claimed,true)
   assert.equal(V.seen(M.open(wxMock,S).visits,today).claimed,true)
 }finally{page.onUnload();delete global.Page;delete global.wx}
})
