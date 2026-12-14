const test=require('node:test')
const assert=require('node:assert/strict')
const J=require('../miniprogram/lib/journal')
const S=require('../miniprogram/lib/storage')
function memory(){
  const map=new Map()
  return {getStorageSync:k=>map.has(k)?map.get(k):'',
    setStorageSync:(k,v)=>map.set(k,v),removeStorageSync:k=>map.delete(k)}
}
const now=new Date(2026,0,2,1,6)
const tap=id=>({currentTarget:{dataset:{id}}})
const field=(field,value)=>({currentTarget:{dataset:{field}},detail:{value}})
function mount(storage){
  let page
  global.wx=storage
  global.Page=p=>{page=p}
  const path=require.resolve('../miniprogram/pages/studio/index')
  delete require.cache[path]
  require(path)
  page.setData=p=>Object.assign(page.data,p)
  page.onLoad();page.onShow()
  return page
}
test('local dates cross month/year and keep the local day of capture',()=>{
  assert.equal(J.dayOffset('2026-01-01',-1),'2025-12-31')
  assert.equal(J.dayOffset('2024-02-28',1),'2024-02-29')
  assert.equal(J.clock(now),'01:06')
  const book=J.create(J.EMPTY(),'  海风  ','',now)
  assert.equal(book.entries[0].text,'海风')
  assert.equal(book.entries[0].date,'2026-01-02')
  assert.throws(()=>J.create(book,'  '))
})
test('rolling week, star and remembered step belong to their own dates',()=>{
  let b=J.create(J.EMPTY(),'前一周','整理相册',new Date(2025,11,26))
  b=J.create(b,'弹琴','四小节',new Date(2025,11,27))
  const id=b.entries[0].id
  b=J.change(b,id,{star:true,done:true})
  b=J.create(b,'音乐','',now)
  const p=J.project(b,now)
  assert.equal(p.week.length,2)
  assert.equal(p.days[0].dayName,'六')
  assert.equal(p.weeklyPick.text,'弹琴')
  assert.equal(p.counts.done,1)
  assert.equal(p.steps.length,1)
  assert.equal(J.project(b,now,{selected:'2025-12-29'}).week.length,0)
  assert.equal(J.project(b,now,{filter:'star',query:'四小节'}).results.length,1)
  assert.equal(J.project(J.change(b,id,{step:'录下来'}),now).steps.length,2)
  assert.equal(J.project(J.remove(b,id),now).weeklyPick.text,'音乐')
})
test('merge is idempotent, does not overwrite conflicts or accept malformed files',()=>{
  const b=J.create(J.EMPTY(),'原件')
  const fresh=J.create(b,'新的')
  assert.equal(J.merge(b,fresh).added,1)
  assert.equal(J.merge(fresh,fresh).skipped,2)
  const alt=J.change(b,b.entries[0].id,{text:'旧备份'})
  assert.equal(J.merge(b,alt).conflicts,1)
  assert.equal(J.merge(b,alt).book.entries[0].text,'原件')
  assert.throws(()=>J.read({format:J.FORMAT,entries:[...b.entries,...b.entries]}))
  assert.throws(()=>J.read({format:J.FORMAT,entries:[{...b.entries[0],date:'2026-02-30'}]}))
  assert.throws(()=>J.read({format:'legacy'}))
})
test('local storage handles Unicode, multi-chunk writes and full-disk recovery',()=>{
  const mem=memory()
  let b=J.EMPTY()
  for(let i=0;i<160;i++) b=J.create(b,'🌱'.repeat(500))
  S.write(mem,b)
  assert.equal(S.load(mem).entries.length,160)
  assert.equal(S.load(mem).entries[0].text,b.entries[0].text)
  const save=mem.setStorageSync
  mem.setStorageSync=(k,v)=>{if(k.endsWith('head')) throw Error('quota');save(k,v)}
  assert.throws(()=>S.write(mem,J.EMPTY()))
  assert.equal(S.load(mem).entries.length,160)
})
test('native Page: blank, draft restore, storage fault, capture, search, star, step and deletion',()=>{
  const mem=Object.assign(memory(),{pageScrollTo(){},showToast(){},showActionSheet:r=>r.success({tapIndex:3}),
    showModal:r=>r.success({confirm:true})})
  let page=mount(mem)
  page.save()
  assert.equal(page.data.total,0)
  page.input(field('text','饭后去散步'));page.input(field('step','先穿鞋'))
  page.onHide()
  page=mount(mem)
  assert.equal(page.data.text,'饭后去散步')
  const save=mem.setStorageSync
  mem.setStorageSync=()=>{throw Error('quota')}
  page.save()
  assert.equal(page.data.text,'饭后去散步')
  assert.equal(page.data.total,0)
  mem.setStorageSync=save
  page.save()
  assert.equal(page.data.saved.step,'先穿鞋')
  const id=page.data.saved.id
  page.star(tap(id));page.done(tap(id))
  page.go('week')
  assert.equal(page.data.counts.done,1)
  page.go('archive')
  page.filter(tap('star'));page.search({detail:{value:'饭后'}})
  assert.equal(page.data.count,1)
  page.options(tap(id))
  page.onHide()
  assert.equal(mount(mem).data.total,0)
})
test('native Page: a corrupt journal must not be replaced with empty data',()=>{
  const mem=memory()
  mem.setStorageSync('sp.v1.head',{slot:0,n:1})
  const page=mount(mem)
  assert.equal(page.data.blocked,true)
  assert.equal(page.commit(J.EMPTY()),false)
  assert.equal(mem.getStorageSync('sp.v1.head').n,1)
})
