const test=require('node:test')
const assert=require('node:assert/strict')
const M=require('../miniprogram/lib/world')
const J=require('../miniprogram/lib/journal')
const S=require('../miniprogram/lib/storage')
const G=require('../miniprogram/lib/planet')
const first=new Date(2026,11,14,21,0), second=new Date(2026,11,14,21,5)
const mem=()=>{
  const kv=new Map()
  return {kv,getStorageSync:k=>kv.get(k)??'',setStorageSync:(k,v)=>kv.set(k,v),removeStorageSync:k=>kv.delete(k)}
}
function seed(){
  const w=M.add(M.empty(),{text:'又想弹琴了。',kind:'score'},first)
  return M.add(w,{text:'弹完前八小节。',object:w.objects[0].id,flag:'done'},second)
}
test('one sentence leaves one object, only an explicit step opens the same score',()=>{
  const w=M.add(M.empty(),{text:'想试一试弹琴',kind:'score'},first)
  const object=w.objects[0].id
  const again=M.add(w,{text:'想起来了',object},second)
  assert.equal(M.state(again)[0].stage,0)
  assert.deepEqual(M.routes(again,again.entries[0]),[])
  const next=seed()
  assert.equal(M.state(next)[0].stage,1)
  assert.equal(next.objects.length,1)
  assert.equal(next.entries.length,2)
  assert.equal(M.state(M.edit(next,next.entries[0].id,{text:'弹完了！'}))[0].stage,1)
})
test('contextual options, finalized choice, carry tomorrow and consequence cleanup',()=>{
  const w=seed(), proof=w.entries[0], older=w.entries[1]
  assert.deepEqual(M.routes(w,proof).map(x=>x.id),['light','carry'])
  const radio={...w,prop:'radio'}
  assert.deepEqual(M.routes(radio,proof).map(x=>x.id),['record','carry'])
  const disc=M.choose(radio,proof.id,'record')
  assert.deepEqual(disc.choices[0].sources,[proof.id,older.id])
  assert.deepEqual(M.routes(M.normalize(JSON.parse(M.serialize(disc))),proof),[])
  assert.deepEqual(M.remove(disc,older.id).choices,[])
  const separate=M.add(disc,{text:'今天下雨'},second)
  assert.deepEqual(M.edit(separate,older.id,{object:separate.objects.at(-1).id}).choices,[])
  const note=M.choose(w,proof.id,'carry','从第九小节开始')
  assert.equal(M.carry(note,'2026-12-14'),null)
  assert.equal(M.carry(note,'2026-12-15').text,'从第九小节开始')
  assert.equal(M.carry(M.remove(note,proof.id),'2026-12-15'),null)
  const skipped=M.choose(w,proof.id,'skip')
  assert.deepEqual(M.routes(skipped,proof),[])
  const milestone=M.add(w,{text:'能弹完整首了',flag:'milestone'},new Date(2026,11,14,21,10))
  assert.ok(M.routes(milestone,milestone.entries[0]).some(x=>x.id==='path'))
  assert.equal(M.state(milestone)[0].stage,2)
})
test('preserve the original journal; support v1 and world backups; skip duplicate imports',()=>{
  const x=mem(), old=J.create(J.EMPTY(),'旧的原话','继续走',first)
  S.write(x,old)
  const migrated=M.open(x,S)
  assert.equal(migrated.entries[0].text,'旧的原话')
  assert.equal(migrated.entries[0].step,'继续走')
  assert.equal(migrated.entries[0].flag,'note')
  const w=seed()
  const restored=M.restore(migrated,JSON.parse(M.serialize(w)))
  assert.equal(restored.count,2)
  assert.equal(M.restore(restored.book,w).count,0)
  M.write(x,restored.book)
  assert.equal(S.load(x).entries.length,1)
  x.kv.set(M.KEY,'corrupt')
  assert.throws(()=>M.open(x,S))
  assert.throws(()=>M.normalize({...M.empty(),objects:[{id:'a',name:'a',kind:'toString'}]}))
})
test('3D projection rotates, shows the saved score, hides objects behind the globe',()=>{
  const w=seed(), objects=M.state(w), c=new Proxy({},{
    get:(_,key)=>key.includes('Gradient')?()=>({addColorStop(){}}):()=>{},set:()=>true
  })
  const [a,b]=G.position(objects[0].id)
  assert.ok(G.frame(c,w,[-b,a],objects,objects[0].id).some(p=>p.id===objects[0].id))
  assert.ok(!G.frame(c,w,[Math.PI-b,0],objects,null).some(p=>p.id===objects[0].id))
})
test('actual native Page adapter handles drafts, failed writes, save, replay, example isolation',()=>{
  let page,full=false
  const x=mem(), set=x.setStorageSync
  Object.assign(x,{getMenuButtonBoundingClientRect:()=>({top:30,height:34}),setStorageSync:(k,v)=>{if(full&&k===M.KEY)throw Error('FULL');set(k,v)}})
  global.wx=x
  global.Page=obj=>{page=obj;page.setData=obj=>Object.assign(page.data,obj)}
  require('../miniprogram/pages/planet/index')
  page.onLoad()
  page.reducing()
  page.openWrite()
  page.type({detail:{value:'想弹琴'}})
  page.renameKind({currentTarget:{dataset:{id:'score'}}})
  full=true;page.save()
  assert.equal(page.data.text,'想弹琴')
  assert.equal(page.book.entries.length,0)
  assert.equal(page.data.status,'保存失败，文字还在。')
  full=false;page.save()
  assert.equal(page.book.entries[0].text,'想弹琴')
  page.showObject(page.book.entries[0].object)
  page.attachWrite();page.type({detail:{value:'我弹完八小节了'}});page.done();page.save()
  page.review()
  assert.equal(page.data.headline,'琴谱翻开了')
  assert.equal(page.data.routes.length,2)
  page.offer({currentTarget:{dataset:{id:'light'}}})
  page.applyChoice()
  assert.equal(page.book.choices[0].kind,'light')
  const saved=x.kv.get(M.KEY)
  page.demo();page.endDemo()
  assert.equal(x.kv.get(M.KEY),saved)
  page.onUnload()
  delete global.wx;delete global.Page
})

test('an open panel invalidates any pending native Canvas mount; going back remounts it',()=>{
  let page,query
  const storage=mem()
  global.wx={...storage,getWindowInfo:()=>({pixelRatio:2}),
    createSelectorQuery:()=>({select:()=>({fields:()=>({exec:cb=>{query=cb}})})}),
    pageScrollTo(){},nextTick:fn=>fn()}
  global.Page=obj=>{page=obj;page.setData=(patch,cb)=>{Object.assign(page.data,patch);if(cb)cb()}}
  const modulePath=require.resolve('../miniprogram/pages/planet/index')
  delete require.cache[modulePath]
  require(modulePath)
  page.onLoad()
  page.onReady()
  const oldQuery=query
  page.openWrite()
  let count=0
  const fake={getContext:()=>{count++;return {scale(){}}}}
  oldQuery([{node:fake,width:320,height:275,left:0,top:0}])
  assert.equal(count,0)
  assert.equal(page.data.cameraReady,false)
  page.paint=()=>{}
  page.close()
  assert.notEqual(query,oldQuery)
  query([{node:fake,width:320,height:275,left:0,top:0}])
  assert.equal(count,1)
  assert.equal(page.data.cameraReady,true)
  assert.ok(page.minTap*320/G.W>=22)
  delete require.cache[modulePath]
  delete global.wx;delete global.Page
})

test('live decoration previews, can cancel, and only confirms successful writes',()=>{
  let page,full=false
  const storage=mem(), save=storage.setStorageSync
  global.wx={...storage,setStorageSync:(k,v)=>{if(full&&k===M.KEY)throw Error('FULL');save(k,v)}}
  global.Page=obj=>{page=obj;page.setData=(patch,cb)=>{Object.assign(page.data,patch);if(cb)cb()}}
  const mod=require.resolve('../miniprogram/pages/planet/index')
  delete require.cache[mod]
  require(mod)
  const event=id=>({currentTarget:{dataset:{id}}})
  page.onLoad()
  const oldView=page.view.slice()
  page.arrange();page.place(event('radio'));page.setWeather(event('rain'))
  assert.equal(page.data.panel,'')
  assert.equal(page.current().prop,'radio')
  assert.equal(page.current().weather,'rain')
  assert.equal(page.book.prop,'lamp')
  page.cancelDecor()
  assert.equal(page.current().weather,'sun')
  assert.deepEqual(page.view,oldView)
  page.arrange();page.place(event('radio'))
  full=true;page.saveDecor()
  assert.equal(page.data.decorating,true)
  assert.equal(page.book.prop,'lamp')
  assert.equal(page.current().prop,'radio')
  full=false;page.saveDecor()
  assert.equal(page.data.decorating,false)
  assert.equal(M.open(storage,S).prop,'radio')
  assert.equal(M.open(storage,S).entries.length,0)
  delete require.cache[mod]
  delete global.wx;delete global.Page
})
