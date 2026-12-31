const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {archive,validate,rich}=require('../archive.cjs')
const dir=path.join(__dirname,'../..','miniprogram/lib')
const [X,I,A,L]=['export','island','atlas','life'].map(x=>require(path.join(dir,x)))
const api={getStorageSync:()=>'',setStorageSync(){}}
let s=I.open(api)
const day='2026-12-31'
assert.deepEqual(X.link(s,'day',day).notion,[])
s=I.record(s,'私密文本','',new Date(2026,11,20,11))
const id=s.world.entries[0].id
s=A.set(s,id,{topic:'雨夜',token:'',areas:[5],versions:[{date:day,view:'第一版',why:'',except:'',use:''}]})
s=I.record(s,'今天原文','',new Date(2026,11,31,11))
s=I.saveLife(s,day,{...L.empty(),sleep:0,energy:2,joy:'日光',acts:['散步'],next:'看海'},day)
const p=validate(X.link(s,'day',day))
assert.equal(p.ideas.length,1)
assert.equal(p.notion.length,1)
assert(!/私密文本|今天原文|精力|睡了/.test(JSON.stringify(p)))
assert(!/第一版/.test(X.forNotion(p)))
assert.equal(X.link(s,'ideas',day,{withText:true}).notion.length,0)
const more=X.link(s,'day',day,{withText:true,withBody:true})
assert.match(more.notion[0].text,/睡了 0 小时/)
assert.match(more.notion[0].text,/今天原文/)
assert(!/私密文本|第一版/.test(JSON.stringify(X.link(I.visibility(s,id,false),'all',day,{withText:true,withBody:true}))))
assert.throws(()=>validate({...p,ideas:[{...p.ideas[0],id:'../danger'}]}))
assert.throws(()=>validate({...p,notion:[...p.notion,...p.notion]}))
assert.throws(()=>validate({...p,notion:[{date:'2026-02-31',text:'xx'}]}))
assert(rich({date:day,text:'🐰'.repeat(4000)}).every(v=>v.text.content.length<=2000))
assert.equal(p.ideas[0].date,'2026-12-20')
p.ideas[0].date=day
const root=fs.mkdtempSync(path.join(os.tmpdir(),'sp-test-')),file=path.join(root,'想法','想法-'+id+'.md')
fs.writeFileSync(path.join(root,'00 从这里开始.md'),'# test')
const page={id:'a'.repeat(32)},manual={id:'manual',type:'paragraph',paragraph:{rich_text:[{plain_text:'Dot 与手写的记录'}]}}
let blocks=[manual],requests=[],exists=true
const mock=async(method,route,data)=>{
 requests.push({method,route,data})
 if(route.includes('/query')){assert.equal(data.filter.title.equals,day+' 的日记');return {results:exists?[page]:[]}}
 if(route==='pages'){exists=true;blocks=[{id:'sp',...data.children[0]}];return page}
 if(method==='GET')return {results:blocks}
 if(route.endsWith('/children'))blocks.push({id:'sp',...data.children[0]})
 else{assert.equal(route,'blocks/sp');blocks.find(b=>b.id==='sp').paragraph=data.paragraph}
 return {}
}
const run=(packet,call=mock)=>archive(packet,root,call,()=>{})
;(async()=>{
 try{
  assert.equal(await run(p),0);assert.equal(blocks.length,2)
  assert(fs.readFileSync(file,'utf8').includes(page.id))
  assert(!JSON.stringify(requests).includes('第一版'))
  fs.appendFileSync(file,'手写的续篇')
  assert.equal(await run(p),0);assert.equal(requests.filter(x=>x.method==='PATCH').length,1)
  const b=structuredClone(p);b.createdAt+=100;b.notion[0].text+=' 修改';b.ideas[0].versions.push({...b.ideas[0].versions[0],view:'第二版'})
  assert.equal(await run(b),0);assert.equal(blocks.length,2);assert.equal(blocks[0],manual)
  assert.match(fs.readFileSync(file,'utf8'),/第二版[\s\S]+第一版[\s\S]+手写的续篇/)
  assert.equal(await run(p),0);assert.match(fs.readFileSync(file,'utf8'),/第二版/)
  blocks[1].paragraph.rich_text[1].text.content+=' 手写内容'
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('第一版','改写的第一版'))
  const c=structuredClone(b);c.createdAt+=200;c.notion[0].text+=' 内容'
  assert.equal(await run(c),2);assert.equal(fs.readdirSync(path.join(root,'待核对')).length,1)
  assert.match(fs.readFileSync(file,'utf8'),/改写的第一版/)
  assert.equal(await run({...b,ideas:[]},async()=>({results:[page,page]})),1)
  const f=path.join(root,'.save-point','pages.json')
  fs.unlinkSync(f);exists=false
  assert.equal(await run({...p,ideas:[]}),0);assert.equal(requests.at(-1).route,'pages')
  assert.equal(await run({...p,ideas:[]},async()=>{throw Error('offline')}),1)
  const receiptDay='2026-12-30'
  const receipt={...p,notion:[{date:receiptDay,text:'留存'}],ideas:[{...p.ideas[0],id:'receipt',date:receiptDay}]}
  assert.equal(await archive(receipt,root,null,()=>{},{[receiptDay]:'b'.repeat(32)}),0)
  assert.match(fs.readFileSync(path.join(root,'想法','想法-receipt.md'),'utf8'),/b{32}/)
  assert.equal(JSON.parse(fs.readFileSync(f,'utf8'))[receiptDay].url,'https://app.notion.com/p/'+'b'.repeat(32))
  console.log('PASS · routing, opt-in, source privacy, old idea edits, collisions, timestamps, dedupe, updates, offline retry, handwritten protection')
 }finally{fs.rmSync(root,{recursive:true,force:true})}
})()
