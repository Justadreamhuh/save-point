const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url'),os=require('os')
const S=require('../miniprogram/lib/sudoku')
for(const n of [4,9]){
 for(let k=0;k<100;k++){
  const g=S.create(n)
  assert(S.valid(g,n))
  assert.equal(S.countSolutions(n,g.given),1)
  assert.equal(g.given.filter(v=>!v).length,n===4?9:43)
 }
}
for(const mode of [10,11])for(let k=0;k<25;k++){
 const g=S.create(9,mode)
 assert(S.valid(g,9,mode))
 assert(g.given.filter(v=>!v).length>=(mode===10?49:51))
}
console.log('OK · 250 sudoku grids with unique solutions')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 for(const [width,height] of [[390,844],[320,568],[430,932]]){
 const p=await b.newPage({viewport:{width,height}}),errors=[]
 p.setDefaultTimeout(3000)
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('dialog',d=>d.accept())
 await p.goto(pathToFileURL(path.resolve('预览.html')).href)
 const wait=t=>p.waitForTimeout(t)
 const click=async sel=>{await p.locator(sel).first().click();await wait(65)}
 const tap=async t=>{await p.getByText(t,{exact:true}).last().click();await wait(75)}
 const data=k=>p.evaluate(k=>page.data[k],k)
 const shot=async tag=>{if(process.env.SP_SHOTS)await p.waitForTimeout(['four','nine','win'].includes(tag)?260:0);if(process.env.SP_SHOTS)await p.screenshot({path:path.join(os.tmpdir(),'sp41-'+width+'-'+tag+'.png')})}
 await click('.navItem[data-id="settings"]');await tap('Notion 与 Obsidian');await tap('原版 Markdown');await click('.x')
 assert.equal(await p.locator('.card-fan').count(),0)
 await shot('home')
 for(const r of ['squish','ears','blink']){
  await click('.bunny');assert.equal(await data('reaction'),r);assert.equal(await data('sheet'),'')
  if(process.env.SP_SHOTS){await wait(135);await shot(r)}
 }
 await click('.post-button[data-id="visit"]');assert.equal(await data('sheet'),'visit');await click('.x')
 await p.locator('.compose input').fill('今日随笔');await tap('保存')
 await click('.navItem[data-id="settings"]');await tap('Notion 与 Obsidian');await click('.x')
 await shot('card')
 await click('.card-fan');assert.equal(await data('sheet'),'cards');await click('.x')
 await click('.post-button[data-id="visit"]');assert.equal(await data('sheet'),'visit');await click('.x')
 await tap('星球');await shot('globe');await click('.growth-link');await wait(250);await shot('growth')
 const shared=await p.evaluate(()=>page.onShareAppMessage({from:'button'}))
 assert.match(shared.path,/^\/pages\/home\/index\?growth=1-\d-\d-\d+$/)
 assert.equal(await p.evaluate(()=>page.onShareAppMessage({from:'menu'}).path),'/pages/home/index')
 const guest=await b.newPage({viewport:{width,height}})
 await guest.goto(pathToFileURL(path.resolve('预览.html')).href+'?'+shared.path.split('?')[1])
 assert.equal(await guest.evaluate(()=>page.data.guest),true)
 assert.equal(await guest.evaluate(()=>page.data.stats.days),1)
 await guest.close();await click('.x')
 await tap('小镇');await tap('果园');await shot('garden')
 const state=await p.evaluate(()=>JSON.stringify(page.s))
 await click('.watering');await wait(415);await shot('water')
 await tap('浇水');await tap('浇水')
 assert.equal(await data('flowers'),3)
 await tap('捉虫');await shot('bugs')
 for(const i of [2,0,1])await click('.leaf-guest[data-id="'+i+'"]')
 assert.equal(await data('leftWorms'),0);assert.equal(await data('looking'),false);await wait(800);assert.equal(await p.locator('.leaf-guest').count(),0)
 assert.equal(await p.evaluate(()=>JSON.stringify(page.s)),state)
 await tap('记忆苹果');assert.equal(await p.locator('.watering').count(),0);await tap('结束游戏')
 await click('.way-back');await tap('工作室');await shot('studio')
 await tap('环境音')
 for(const sound of ['rain','fire','stream']){
  await click('[data-click="chooseNature"][data-id="'+sound+'"]')
  assert.equal(await data('ambience'),sound)
  assert(await p.evaluate(()=>Math.abs(page.ambientGain.gain.value-.3)<.001))
 }
 await wait(220);await shot('sounds');await tap('关闭环境音');await click('.x')
 await click('.room-bun');assert.equal(await data('sheet'),'sudoku');await shot('four')
 const given=await p.evaluate(()=>page.grid.given.findIndex(Boolean))
 await click('.tile-num[data-id="'+given+'"]');await click('.num-key')
 assert.equal(await data('canUndo'),false)
 let [i,bad]=await p.evaluate(()=>{const g=page.grid,i=g.values.indexOf(0);return [i,g.values.find((v,j)=>v&&load('sudoku').cells({...g,active:i})[j].style.includes('near'))]})
 await click('.tile-num[data-id="'+i+'"]');await click('.num-key[data-id="'+bad+'"]')
 assert(await p.locator('.clash').count()>=2)
 await tap('撤销');assert.equal(await p.locator('.clash').count(),0)
 await tap('帮填一格');const snap=await p.evaluate(()=>page.grid.values)
 await tap('9 × 9');await shot('nine')
 assert(await p.locator('.puzzle-tool').last().evaluate(el=>el.getBoundingClientRect().bottom<=window.innerHeight))
 await tap('帮填一格');await click('.x')
 await p.reload();await tap('小镇');await tap('工作室');await tap('数独')
 assert.equal(await data('gridSize'),9);assert.equal(await data('empty'),42)
 await tap('困难');assert.equal(await data('empty'),50)
 await tap('专家');assert((await data('empty'))>50)
 await tap('帮填一格');const expert=await p.evaluate(()=>page.grid.values)
 await p.reload();await tap('小镇');await tap('工作室');await tap('数独')
 assert.equal(await data('difficulty'),11);assert.deepEqual(await p.evaluate(()=>page.grid.values),expert)
 await tap('4 × 4');assert.deepEqual(await p.evaluate(()=>page.grid.values),snap)
 for(let j=0;j<8;j++)await tap('帮填一格')
 assert.equal(await data('won'),true);await shot('win')
 await tap('再来一盘');assert.equal(await data('empty'),9);await click('.x')
 assert.equal(await p.evaluate(()=>JSON.stringify(page.s)),state)
 assert.deepEqual(errors,[]);await p.close()
 console.log('OK ·',width,'pet, inbox, card after export, garden, studio, Sudoku conflict + win + reload')
 }
 }finally{await b.close()}
})()
