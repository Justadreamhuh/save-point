const test = require('node:test')
const assert = require('node:assert/strict')
const C = require('../miniprogram/pages/calendar/model')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const date = '2024-02-29'
const world = {
  objects:[{id:'a', name:'一张唱片'}],
  entries:[{date,id:'first',text:'第一条',time:'08:00',ts:1,object:'a'},
    {date,id:'second',text:'第二条',time:'10:00',ts:2,step:'查资料',done:true},
    {date:'2024-02-28',id:'before',text:'昨天',ts:0}],
  choices:[{proof:'first',kind:'carry',text:'弹一小节',finished:false}],
  eventDays:{
    [date]: {pick:'advance',nextStep:'读一页',done:true},
    '2024-02-25': {pick:'play',nextStep:'',done:false},
    '2024-02-27': {pick:'rest'}, '2024-02-26':{pick:''}
  }
}
test('calendar: Monday first, leap year, whole weeks and month boundaries',()=>{
  assert.equal(C.valid('2023-02-29'),false)
  assert.equal(C.shift('2024-01',-1),'2023-12')
  assert.equal(C.shift('2023-12',1),'2024-01')
  const grid=C.project(new Map(),date,date)
  assert.equal(grid.cells[3].n,1)
  assert.equal(grid.cells.length,35)
  assert.equal(grid.cells.filter(c=>c.n).length,29)
  assert.equal(C.project(new Map(),'2024-09-01',date).cells.length,42)
  assert.equal(C.project(new Map(),'2021-02-01',date).cells.length,28)
})
test('calendar: all original notes, independent event status and legacy actions',()=>{
  const days=C.indexWorld(world)
  assert.equal(days.size,4)
  const view=C.project(days,date,date)
  assert.equal(view.cells.filter(c=>c.active).length,4)
  assert.equal(view.count,2)
  assert.deepEqual(view.notes.map(n=>n.text),['第二条','第一条'])
  assert.deepEqual(view.card,{label:'再走一步',step:'读一页',done:true})
  assert.equal(view.notes[0].done,true)
  assert.equal(view.notes[1].step,'弹一小节')
  assert.equal(view.notes[1].objectName,'一张唱片')
  assert.equal(days.get('2024-02-25').card.label,'做点喜欢的')
  assert.equal(days.get('2024-02-27').card.label,'歇一会儿')
  assert.equal(days.has('2024-02-26'),false)
  assert.equal(C.pickDay(days,'2024-02','2024-03-15'),date)
  assert.equal(C.pickDay(days,'2024-03','2024-03-15'),'2024-03-15')
  assert.equal(C.pickDay(days,'2024-01','2024-03-15'),'2024-01-01')
  assert.equal(C.project(C.indexWorld({entries:[]}),date,date).card,null)
})
test('calendar page: native lifecycle is read-only, reacts to day selection and handles unavailable data',()=>{
  let page, broken=false
  const mock={open(){if(broken)throw Error('READ');return world}}
  const imports={'../../lib/world':mock,'../../lib/storage':{},'./model':C}
  const source=fs.readFileSync(path.resolve(__dirname,'../miniprogram/pages/calendar/index.js'),'utf8')
  vm.runInNewContext(source,{Page:p=>{page=p},wx:{},require:name=>imports[name]})
  page.setData=patch=>Object.assign(page.data,patch)
  page.onLoad({date});page.onShow()
  assert.equal(page.data.count,2)
  page.choose({currentTarget:{dataset:{date:'2024-02-25'}}})
  assert.equal(page.data.count,0)
  assert.equal(page.data.card.label,'做点喜欢的')
  page.pageMonth({currentTarget:{dataset:{delta:'-1'}}})
  assert.equal(page.data.month,'2024-01')
  page.pickMonth({detail:{value:'2024-02'}})
  assert.equal(page.data.selected,date)
  broken=true;page.onShow()
  assert.equal(page.data.failed,true)
  assert.equal(page.data.notes.length,0)
  broken=false;page.refresh()
  assert.equal(page.data.count,2)
  page.today()
  assert.equal(page.data.selected,C.keyFor(new Date()))
})
