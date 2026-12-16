const test=require('node:test')
const assert=require('node:assert/strict')
const G=require('../miniprogram/lib/growth')
const M=require('../miniprogram/lib/world')
const V=require('../miniprogram/lib/visits')
function days(){return n=>new Date(2026,11,n,20)}
test('planet grows from acknowledged real work, not visits, moods, or awarded gifts',()=>{
  const time=days()
  let w=M.add(M.empty(),{text:'今天想重新弹琴',kind:'score'},time(10))
  const e=w.entries[0],obj=e.object
  w=M.offerDay(w,e);w=M.pickDay(w,e.date,'rest');w=M.saveStep(w,e.date,'歇两分钟');w=M.finishStep(w,e.date)
  const v=V.claim(V.openDay(w.visits,e.date),e.date)
  assert.equal(G.state({...w,visits:v}).stage,0)
  w=M.add(w,{text:'弹了八小节',object:obj,flag:'done'},time(12))
  const e2=w.entries[0]
  assert.deepEqual(G.state(w),{stage:1,count:1,message:'果园长出一株新苗'})
  w=M.offerDay(w,e2);w=M.pickDay(w,e2.date,'advance')
  w=M.saveStep(w,e2.date,'处理第九小节');w=M.finishStep(w,e2.date)
  assert.equal(G.state(w).count,1)
  for(const n of [14,16,19,21,24])w=M.add(w,{text:'确实又练了',object:obj,flag:'done'},time(n))
  assert.equal(G.state(w).stage,3)
  assert.equal(G.state(JSON.parse(M.serialize(w))).stage,3)
})
test('every growth stage adds visible art without replacing the approved harbor canvas',()=>{
 const log=[]
 const c=new Proxy({},{get:(_,k)=>k.includes('Gradient')?()=>({addColorStop(){}}):(...a)=>log.push([k,...a]),set:()=>true})
 const a=[]
 for(let i=0;i<=3;i++){log.length=0;G.draw(c,i,'harbor');a.push(log.length)}
 assert.equal(a[0],0);assert.ok(a[1]>a[0]&&a[2]>a[1]&&a[3]>a[2])
})
