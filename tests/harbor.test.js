const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const A=require('../miniprogram/lib/harbor')
const O=require('../miniprogram/lib/orbit')
function mock(log){
 return new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:k.includes('Gradient')?()=>({addColorStop(){}}):(...args)=>log.push([k,...args]),set:(o,k,v)=>{o[k]=v;return true}})
}
test('the default near camera draws the accepted harbor, never the orbit',()=>{
 const log=[],img={id:'accepted-harbor'}
 A.frame(mock(log),{weather:'sun',prop:'lamp'},[.04,.12],[],null,{base:img})
 assert.deepEqual(log.filter(x=>x[0]==='drawImage'),[['drawImage',img,0,0,480,331]])
 assert.equal(log.some(x=>x[0]==='fillText'&&x[1]==='晚风港'),true)
 const orbitLog=[]
 const dots=A.frame(mock(orbitLog),{weather:'sun',prop:'lamp'},[.04,.12],[],null,{base:img},1)
 assert.equal(orbitLog.some(x=>x[0]==='drawImage'),false)
 assert.equal(dots.some(d=>d.id==='harbor'),true)
 assert.equal(O.W,A.W);assert.equal(O.H,A.H)
})
test('all local bitmap layers exist, and selected event art returns before completion after reopening',()=>{
 for(const name of Object.values(A.files)){
   const buffer=fs.readFileSync(path.join(__dirname,'../miniprogram',name.startsWith('/')?name.slice(1):'assets/harbor/'+name))
   assert.equal(buffer.readUInt32BE(0),0x89504e47)
 }
 const log=[],img={base:{id:'base'},advance:{id:'sign'},advanceChain:{id:'trail'}}
 const state={weather:'sun',prop:'lamp',eventDays:{'2026-12-16':{pick:'advance',done:false}}}
 const dots=A.frame(mock(log),state,[.04,.12],[],null,img,0)
 assert.deepEqual(log.filter(x=>x[0]==='drawImage').map(x=>x[1].id),['base','sign','trail'])
 assert.equal(dots[0].id,'event-advance')
 const active=[]
 A.frame(mock(active),state,[.04,.12],[],{id:'advance',progress:.14},img,0)
 assert.deepEqual(active.filter(x=>x[0]==='drawImage').map(x=>x[1].id),['base'])
})
