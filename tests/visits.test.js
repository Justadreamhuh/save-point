const test=require('node:test')
const assert=require('node:assert/strict')
const V=require(process.env.SP_VISITS_MODEL||'../miniprogram/lib/visits')

test('daily world offers repeatably cover all harbor locations and do not repeat on neighboring days',()=>{
 const ids=new Set(),locations=new Set()
 let yesterday
 for(let day=0;day<730;day++){
  const date=new Date(Date.UTC(2026,11,10+day)).toISOString().slice(0,10)
  const a=V.seen(V.openDay(null,date),date),b=V.seen(V.openDay({},date),date)
  assert.deepEqual(a,b)
  assert.notEqual(a.id,yesterday)
  ids.add(a.id);locations.add(a.location)
  yesterday=a.id
 }
 assert.deepEqual([...locations].sort(),['工作室','果园','码头'])
 assert.equal(ids.size,V.cards.length)
})

test('one gift per visited day, no claim without visit, no required visits or completion',()=>{
 const d='2026-12-15', later='2026-12-23'
 const empty=V.claim({},d)
 assert.deepEqual(empty,{dates:{}})
 const open=V.openDay(empty,d)
 const claimed=V.claim(open,d)
 assert.equal(V.seen(open,d).claimed,false)
 assert.equal(V.seen(claimed,d).claimed,true)
 assert.equal(V.seen(claimed,d).id,V.seen(open,d).id)
 assert.deepEqual(V.claim(claimed,d),claimed)
 assert.deepEqual(V.openDay(claimed,d),claimed)
 const returnState=V.openDay(claimed,later)
 assert.ok(V.seen(returnState,d).claimed)
 assert.ok(!V.seen(returnState,later).claimed)
 assert.equal(Object.keys(returnState.dates).length,2)
 assert.deepEqual(V.normalize(JSON.parse(JSON.stringify(returnState))),returnState)
})

test('restore keeps valid card ids, rejects unsafe keys and noncalendar dates',()=>{
 const date='2000-02-29', validCard=V.cards[0].id
 const raw=JSON.parse('{"dates":{"__proto__":{"card":"pier-ribbon","claimed":true},"constructor":{"card":"pier-ribbon"},"2026-02-29":{"card":"pier-ribbon"},"1900-02-29":{"card":"pier-ribbon"},"2026-12-20":{"card":"toString","claimed":true},"2026-12-21":{"card":"pier-ticket","claimed":"true"}}}')
 raw.dates[date]={card:validCard,claimed:true,personal:'discard'}
 const safe=V.normalize(raw)
 assert.deepEqual(safe,{dates:{'2026-12-21':{card:'pier-ticket',claimed:false},[date]:{card:validCard,claimed:true}}})
 assert.equal(V.seen(safe,date).id,validCard)
 for(const d of [null,20261215,'0000-01-01','2026-12-1','12/15/2026','2027-02-29','2027-04-31','2026-12-00','2026-00-15','constructor','__proto__']){
  assert.deepEqual(V.openDay(null,d),{dates:{}})
  assert.deepEqual(V.claim(safe,d),safe)
  assert.equal(V.seen(safe,d),null)
 }
})

test('physical moments cover all visual effects with stable original gifts',()=>{
 const effects=['bird','apple','sunlight','moonlight','tide','fireflies','pollen','paper']
 assert.deepEqual([...new Set(V.cards.map(x=>x.effect))].sort(),effects.sort())
 assert.equal(V.cards.length,36)
 assert.equal(new Set(V.cards.map(x=>x.id)).size,36)
 for(const location of ['pier','orchard','studio']){
  assert.equal(V.cards.filter(x=>x.locationId===location).length,12)
  assert.ok(new Set(V.cards.filter(x=>x.locationId===location).map(x=>x.effect)).size>=4)
 }
 for(const item of V.cards){
  assert.ok(item.title&&item.story&&item.gift&&item.mark&&item.giftStory)
  assert.equal(item.id.split('-')[0],item.locationId)
  assert.ok(Object.isFrozen(item))
 }
 const legacy=[
  ['pier-ribbon','一截蓝丝带'],['orchard-leaf','一片金边叶'],['studio-sketch','一张小船草图'],
  ['pier-ticket','一张空日期船票'],['orchard-tag','一枚果树纸签'],['studio-swatch','一张涨潮色样'],
  ['pier-buckle','一颗旧铜扣'],['orchard-wood','一片香香的木片'],['studio-spring','一截银弹簧'],
  ['pier-glass','一粒蓝海玻璃'],['orchard-seed','一包圆苹果种子'],['studio-stamp','一枚歪云印样']
 ]
 legacy.forEach(([id,gift],i)=>{
  const date=new Date(Date.UTC(2026,11,15+i)).toISOString().slice(0,10)
  const state=V.normalize({dates:{[date]:{card:id,claimed:true}}})
  const visit=V.seen(V.openDay(state,date),date)
  assert.deepEqual([visit.id,visit.gift,visit.claimed],[id,gift,true])
  assert.ok(effects.includes(visit.effect))
  assert.deepEqual(V.claim(state,date),state)
 })
})
