const test=require('node:test')
const assert=require('node:assert/strict')
const V=require('../miniprogram/lib/visits')

test('daily world offers repeatably cover all harbor locations and do not repeat on neighboring days',()=>{
 const ids=new Set(),locations=new Set()
 let yesterday
 for(let day=0;day<120;day++){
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
