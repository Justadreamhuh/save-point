const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const H=require('../miniprogram/lib/harbor')
const Music=require('../miniprogram/lib/music')
const AudioBytes=require('../miniprogram/lib/audio-bytes')
const path=require('node:path')
test('all three places use different actual artwork, and home still uses approved harbor',()=>{
 const hits=[],casts=[]
 const c=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:k.includes('Gradient')?()=>({addColorStop(){}}):(...a)=>{if(k==='drawImage')casts.push(a[0])},set:(o,k,v)=>{o[k]=v;return true}})
 const imgs=Object.fromEntries(['base','pier','orchard','studio'].map(id=>[id,id]))
 const state={weather:'sun',prop:'lamp'}
 for(const id of ['pier','orchard','studio']){
   hits.push(H.frame(c,state,[.04,.12],[],null,imgs,0,false,'',id)[0].id)
   const img=path.resolve(__dirname,'../miniprogram/assets/districts/'+id+'.png')
   assert.ok(fs.statSync(img).size>50000)
 }
 H.frame(c,state,[.04,.12],[],null,imgs)
 assert.deepEqual(hits,['district-action','district-action','district-action'])
 assert.deepEqual(casts,['pier','orchard','studio','base'])
})
test('music cache writes local bytes, switches, pauses in background and remembers off',()=>{
 let pref,contexts=[],writes=[],cache=new Set()
 const fsMock={access(o){(cache.has(o.path)?o.success:o.fail)()},writeFile(o){writes.push(o.filePath);assert.equal(o.encoding,'base64');assert.ok(Buffer.from(o.data,'base64').length>120000);cache.add(o.filePath);o.success()}}
 const wx={env:{USER_DATA_PATH:'/tmp/music'},getStorageSync:()=>pref,setStorageSync:(_,v)=>{pref=v},getFileSystemManager:()=>fsMock,createInnerAudioContext:()=>{
   const x={onPlay(fn){this.on=fn},play(){this.on()},stop(){this.stopped=true},destroy(){this.destroyed=true}}
   contexts.push(x);return x
 }}
 let live
 const m=Music.controller(wx,x=>{live=x},()=>AudioBytes)
 assert.equal(live.enabled,true);m.wake()
 assert.equal(live.playing,true);assert.match(contexts[0].src,/bach-1\.mp3$/)
 m.select('satie-1')
 assert.equal(contexts[0].destroyed,true);assert.match(contexts[1].src,/satie-1\.mp3$/)
 m.sleep();assert.equal(live.playing,false)
 m.wake();assert.equal(live.playing,true);assert.equal(writes.length,2)
 m.disable();assert.equal(live.enabled,false);assert.equal(live.playing,false)
 const reload=Music.controller(wx,x=>{live=x},()=>AudioBytes)
 reload.wake();assert.equal(live.enabled,false);assert.equal(contexts.length,3)
})
test('manual playback can recover native or browser startup refusal',()=>{
 let live,fail=true
 const x=Music.controller({getStorageSync:()=>'',musicPreviewSource:()=>'/mock.mp3',createInnerAudioContext:()=>({onPlay(fn){this.on=fn},play(){if(fail)throw Error('gesture');this.on()}})},v=>{live=v},()=>AudioBytes)
 x.wake();assert.equal(live.blocked,true)
 fail=false;x.toggle();assert.equal(live.playing,true);assert.equal(live.blocked,false)
})
