const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {read,archive}=require('../archive.cjs')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
 for(const width of [375,320,430]){
  const p=await b.newPage({viewport:{width,height:width===320?640:815}})
  p.setDefaultTimeout(3200)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
  await p.goto(pathToFileURL(path.resolve('预览.html')).href)
  const tap=async t=>{await p.getByText(t,{exact:true}).last().click();await p.waitForTimeout(125)}
  await tap('设置');await tap('Notion 与 Obsidian')
  assert.equal(await p.getByText('导出联动包',{exact:true}).count(),0)
  await p.evaluate(()=>{
   const I=load('island'),L=load('life'),J=load('journal'),A=load('atlas'),d=J.dateKey(new Date())
   let s=I.saveLife(page.s,d,{...L.empty(),acts:['阅读','做饭'],joy:'路边的小猫',next:'散步',sleep:7},d)
   s=I.record(s,'正文测试','',new Date())
   s=A.set(s,s.world.entries[0].id,{topic:'好奇心',areas:[2],token:'',versions:[{date:d,view:'我的想法',why:'',except:'',use:''}]})
   page.store(s);page.exportPanel()
  })
  await p.waitForTimeout(330)
  assert.equal(await p.evaluate(()=>page.packet.notion.length),1)
  await p.screenshot({path:path.join(require('os').tmpdir(),'sp-'+width+'.png')})
  await tap('预览日记内容')
  assert.match(await p.locator('.prose').last().textContent(),/路边的小猫/)
  await tap('附上日记原文到 Notion'); await tap('附上睡眠、精力和心情等')
  assert.match(await p.evaluate(()=>page.packet.notion[0].text),/睡了 7 小时[\s\S]*正文测试/)
  await tap('近 7 天')
  const [file]=await Promise.all([p.waitForEvent('download'),tap('导出联动包')])
  const packet=read(await file.path())
  assert(!/正文测试|睡了/.test(JSON.stringify(packet)));assert.equal(packet.ideas.length,1)
  assert.equal(await p.evaluate(()=>document.body.scrollWidth),width)
  await tap('只要想法')
  assert.equal(await p.evaluate(()=>page.packet.notion.length),0)
  await tap('原版 Markdown');await tap('全部')
  assert.equal(await p.evaluate(()=>page.packet.docs.length),2)
  assert.deepEqual(errors,[])
  console.log('PASS · '+width+'px · empty, first archive, preview, consent reset, download, old export')
  await p.close()
 }
}finally{await b.close()}
})()
