const A=require('./atlas')
const L=require('./life')
const J = require('./journal')
const W = require('./world')
const V = require('./visits')
const old = require('./storage')
const OLD='sp.island.v3'
const KEY='sp.island.v4'
const DRAFT = 'sp.island.draft.v4'
const names = ['顺风兔','星星汽水','雨后蘑菇','晚安月亮','草莓切角','小鲸鱼','丁香钢琴','珍珠贝','引路灯','苹果盆栽','午睡橘猫','心形信笺','远行帆船','彩虹云','星冠','微光小屋']
const notes = [
 '耳朵朝东。本人打算睡到中午。',
 '开瓶前请许愿。气泡只负责升空。',
 '伞下限乘两只蚂蚁。下雨时不限。',
 '月亮请了半天假。天文台说，正常月相。',
 '按规矩，切蛋糕的人最后选。草莓归你。',
 '海太大了。它先在你的杯子里练习。',
 '邻居申请再听一遍。你弹错的那段。',
 '一粒沙的自传，写了三年，没一个字。',
 '值夜班。等你回家就下班。',
 '只结了三个。树说，这是精装版。',
 '把今天的烦恼压在肚皮下。翻身再说。',
 '寄给明天的你。邮差坚持走慢一点。',
 '目的地那一栏，船长画了一条鱼。',
 '雨停了才来上班，但大家都很期待它。',
 '任期一天。第一道命令可以是再睡五分钟。',
 '房租是一盏灯。晚归的人免交。'
]
const item = id => ({id,name:names[id],note:notes[id],src:'/assets/'+id+'.png'})
// Shuffle IDs only. Old entries get priority. Resolve the text only on tap.
function riverQueue(world,date,hidden=[],random=Math.random){
 const old=[],recent=[],blocked=new Set(hidden)
 for(const e of world.entries){
   if(blocked.has(e.id))continue
   if(e.date<date)old.push(e.id)
   else if(e.date===date)recent.push(e.id)
 }
 for(const group of [old,recent]){
   for(let i=group.length-1;i>0;i--){
     const j=Math.floor(random()*(i+1))
     const v=group[j];group[j]=group[i];group[i]=v
   }
 }
 return old.concat(recent)
}
const places = ['晚风港','码头','果园','工作室']
const catches = [
 ['风寄来一封信','今天，哪句话想再听一遍？',11,0],
 ['靠岸的小鲸鱼','今天听到了什么？',5,0],
 ['晚班船票','看看上次写了什么。',12,1],
 ['贝壳里的回声','翻回上一次记录。',7,1],
 ['猫咪打了个哈欠','跟小猫一起发会儿呆。',10,2],
 ['苹果正好熟了','松松肩膀，歇歇眼睛。',9,2],
 ['琴房的窗开着','把上次的事接着做完。',6,3],
 ['夜灯亮了','选件想继续做的事。',8,3],
 ['云朵偷走了颜色','今天路上是什么颜色？',13,0],
 ['星光装瓶','今天，哪一刻想留住？',1,0],
 ['走慢一点','跟着树叶慢慢呼吸。',3,2],
 ['草莓来信','重读一段旧日记。',4,1]
].map(([title,story,icon,where],id)=>({title,story,icon,where,id,action:['写一句','翻日历','去果园','去工作室'][where]}))
function open(api) {
 const raw=api.getStorageSync(KEY)
 if(!raw){
  const oldData=api.getStorageSync(OLD)
  if(oldData)return importBackup(JSON.parse(oldData))
  return {version:4,world:W.open(api,old),days:{},pin:null}
 }
 const s=JSON.parse(raw)
 if(s.version!==4||!s.days||typeof s.days!=='object'||Array.isArray(s.days))throw Error('INVALID')
 for(const d of Object.values(s.days))if(d.life!==undefined)L.check(d.life)
 s.world=W.normalize(s.world)
 return A.validate(s)
}
function write(api,s) {
 const clean=A.validate({...s,version:4,world:W.normalize(s.world)})
 const raw=JSON.stringify(clean)
 if (raw.length>850000||encodeURIComponent(raw).replace(/%[0-9A-F]{2}/g,'_').length>900000) throw Error('LIMIT')
 api.setStorageSync(KEY,raw)
 return clean
}
const choose=list=>list[Math.floor(Math.random()*list.length)]
function inventory(s) {
 const items=names.map((_,i)=>({...item(i),count:0,first:''}))
 for(const date of Object.keys(s.days).sort()){
   const day=s.days[date]
   for(const k of ['gift','drop']){
     const it=items[day[k]]
     if(!it) continue
     if(!it.count) {it.first=date;it.from=k==='gift'?'签到':'记录'}
     it.count++
   }
 }
 return items
}
function roll(s){
 const items=inventory(s)
 const min=Math.min(...items.map(x=>x.count))
 return choose(items.filter(x=>x.count===min)).id
}
function patch(s,date,values){
 return {...s,days:{...s.days,[date]:{...s.days[date],...values}}}
}
function visit(s,date){
 if(V.seen(s.world.visits,date)) return s
 const visits=V.openDay(s.world.visits,date)
 const recent=Object.keys(visits.dates).filter(d=>d<date).sort().slice(-7).map(d=>visits.dates[d].card)
 visits.dates[date].card=choose(V.cards.filter(x=>!recent.includes(x.id))).id
 return {...s,world:{...s.world,visits}}
}
function claim(s,date){
 if(Number.isInteger(s.days[date]?.gift)) return s
 const visits=V.claim(s.world.visits,date)
 return patch({...s,world:{...s.world,visits}},date,{gift:roll(s)})
}
const prompts=[
 ['给想做的事留五分钟','写下第一步','先做两分钟','备好明天要用的东西'],
 ['去窗边看看天','慢慢喝杯水','听完一首歌','闭上眼，松松肩膀'],
 ['拍张照片','画一只猫','重听一首老歌','翻两页喜欢的书']
]
const piano=/钢琴|弹琴|小节|和弦|练琴|琴谱/
function growth(s){
 const seen=new Set()
 const byId=new Map(s.world.entries.map(e=>[e.id,e]))
 for(const e of byId.values()) if(e.flag!=='note') seen.add(e.date+e.object)
 for(const [date,r] of Object.entries(s.world.eventDays)){
   if(r.done&&byId.has(r.proof))seen.add((s.days[date]?.finished||date)+byId.get(r.proof).object)
 }
 const n=seen.size,stage=[1,3,6].filter(x=>n>=x).length
 return {n,stage,title:['果园','一株新苗','石子小路','花开满坡'][stage]}
}
function record(s,text,target,now=new Date()){
 const date=J.dateKey(now)
 const score=!target&&piano.test(text)
 const object=target||(score&&s.world.objects.find(o=>o.kind==='score')?.id)||''
 let world=W.add(s.world,{text,object,kind:score?'score':'stone',name:score?'琴谱':Array.from(text.trim()).slice(0,12).join('')},now)
 const previous=new Set(s.world.entries.map(x=>x.id))
 const e=world.entries.find(x=>!previous.has(x.id))
 const first=!world.eventDays[date]&&!s.days[date]?.dealt
 world=W.offerDay(world,e)
 if(!first) return {...s,world}
 const obj=world.objects.find(o=>o.id===e.object)
 const prev=world.entries.filter(x=>x.object===obj.id&&x.id!==e.id)
 const advanced=prev.some(x=>x.flag!=='note'||world.eventDays[x.date]?.proof===x.id&&world.eventDays[x.date].done)
 const options=prompts.map(choose)
 if(obj.kind==='score') {
   options[0]=advanced?'接着上次的琴谱，往下弹两小节':'从喜欢的曲子里，挑两小节慢慢弹'
   options[2]=advanced?'录一段自己的演奏，给它起个名字':'跟着喜欢的旋律，随便弹几下'
 } else if(advanced) options[0]='接着上次的进度，再试五分钟'
 return patch({...s,world},date,{dealt:true,deck:choose([1,2,3]),options,advanced,drop:s.days[date]?.drop??roll(s)})
}
function cards(s,date){
 const d=s.days[date]||{}
 const context=A.context(s,date)
 return W.cardsFor(s.world,date).map((x,i)=>{
  const option=context?.options[i]
  const suggest=d.options?d.options[i]:x.suggest
  return {...x,icon:option?'/assets/'+option[2]+'.png':item([12,8,6][i]).src,title:option?option[0]:x.title,effect:option?option[1]:'',suggest}
 })
}
function select(s,date,id,step){
 const slot=s.world.eventDays[date]
 if(!slot||slot.done)throw Error('LOCKED')
 const world={...s.world,eventDays:{...s.world.eventDays,[date]:{...slot,pick:id,nextStep:step.trim()}}}
 return {...s,world:W.normalize(world)}
}
function finish(s,date,today){
 return patch({...s,world:W.finishStep(s.world,date)},date,{finished:today})
}
function remove(s,id){
 const e=s.world.entries.find(x=>x.id===id)
 const slot=s.world.eventDays[e.date]
 let world=W.remove(s.world,id)
 if(slot?.proof===id){
   const next=world.entries.find(x=>x.date===e.date)
   if(next) world=W.offerDay(world,next)
   s=patch(s,e.date,{finished:'',advanced:false,options:null})
 }
 if(s.atlas){const atlas={...s.atlas};delete atlas[id];s={...s,atlas}}
 return {...s,world,hidden:(s.hidden||[]).filter(key=>key!==id)}
}
function visibility(s,id,visible){
 const ids=new Set(s.hidden||[])
 if(visible)ids.delete(id)
 else ids.add(id)
 return {...s,hidden:[...ids]}
}
function fish(s,date,id){
 const ids=s.days[date]?.fish||[]
 if(!catches[id]||ids.includes(id)) return s
 return patch(s,date,{fish:[...ids,id]})
}
function month(s,date,today){
 const [year,m]=date.split('-').map(Number)
 const start=new Date(year,m-1,1,12), max=new Date(year,m,0).getDate()
 const filled=L.dates(s)
 const cells=Array.from({length:(start.getDay()+6)%7},(_,i)=>({key:'pad'+i}))
 for(let n=1;n<=max;n++){
  const key=J.dateKey(new Date(year,m-1,n,12)),day=s.days[key]||{}
  cells.push({key,n,active:key===date,today:key===today,disabled:key>today,entry:filled.has(key),event:!!(day.fish||day.gift>=0||s.world.visits.dates[key])})
 }
 return cells
}
function importBackup(raw){
 if(raw.format===W.FORMAT)return {world:W.normalize(raw),days:{},pin:null}
 if(raw.format===J.FORMAT)return {world:W.migrate(J.read(raw)),days:{},pin:null}
 if(![3,4].includes(raw.version)||!raw.days||Array.isArray(raw.days)||typeof raw.days!=='object')throw Error('INVALID')
 const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&J.dayOffset(d,0)===d
 const isItem=n=>Number.isInteger(n)&&n>=0&&n<names.length
 const days={}
 for(const [date,d] of Object.entries(raw.days)){
   if(!valid(date)||!d||typeof d!=='object')throw Error('INVALID')
   for(const key of ['gift','drop'])if(d[key]!==undefined&&!isItem(d[key]))throw Error('INVALID')
   if(d.options&&(!Array.isArray(d.options)||d.options.length!==3||d.options.some(x=>typeof x!=='string'||x.length>160)))throw Error('INVALID')
   if(d.fish&&(!Array.isArray(d.fish)||d.fish.some(i=>!Number.isInteger(i)||!catches[i])))throw Error('INVALID')
   if(d.poems&&(!Array.isArray(d.poems)||d.poems.some(p=>typeof p!=='string'||p.length>120)))throw Error('INVALID')
   if(d.deck!==undefined&&![1,2,3].includes(d.deck))throw Error('INVALID')
   if(d.finished&&!valid(d.finished))throw Error('INVALID')
   for(const k of ['focusMinutes','focusEnd'])if(d[k]!==undefined&&(!Number.isSafeInteger(d[k])||d[k]<0))throw Error('INVALID')
   if(d.life!==undefined)L.check(d.life)
   days[date]={...d}
 }
 const s={version:4,world:W.normalize(raw.world),days,pin:null,spot:[0,1,2].includes(raw.spot)?raw.spot:0}
 if(raw.hidden!==undefined){
   if(!Array.isArray(raw.hidden)||raw.hidden.some(x=>typeof x!=='string'))throw Error('INVALID')
   const keys=new Set(s.world.entries.map(e=>e.id))
   s.hidden=raw.hidden.filter(x=>keys.has(x))
 }
 if(isItem(raw.pin)&&inventory(s)[raw.pin].count)s.pin=raw.pin
 if(raw.atlas!==undefined)s.atlas=raw.atlas
 return A.validate(s)
}
function saveLife(s,date,life,today){
 L.check(life)
 const row={...s.days[date]}
 if(L.any(life)){
   row.life=life
   if(date===today&&!Number.isInteger(row.drop)&&!row.dealt&&!s.world.eventDays[date])row.drop=roll(s)
 }else delete row.life
 return {...s,days:{...s.days,[date]:row}}
}
module.exports={saveLife,visibility,riverQueue,KEY,DRAFT,item,names,places,catches,open,write,inventory,visit,claim,growth,record,select,finish,remove,fish,cards,month,patch,importBackup}

