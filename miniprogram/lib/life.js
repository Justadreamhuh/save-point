const J=require('./journal')
const groups=[
 ['身体','健身','散步','拉伸','好好吃饭'],
 ['生活','洗衣服','收拾房间','照顾自己','做饭'],
 ['学习','阅读','学英语','学商业知识','学新技能'],
 ['事业','推进副业','输出作品','研究新收入','独立完成营销活动'],
 ['兴趣','弹琴','动笔写作','写完一篇文章','看电影','闻香'],
 ['社交','联系朋友','认识新朋友','表达感谢','拥抱'],
 ['休息','好好休息','晒太阳','放空','睡午觉']
]
const choices={
 acts:groups.reduce((a,g)=>a.concat(g.slice(1)),[]),
 mood:['开心','平静','期待','满足','感动','迷茫','焦虑','难过','生气','孤单','烦躁','委屈'],
 body:['舒适','疲惫','经期','腹胀','头疼','酸痛'],
 factors:['咖啡','饮酒','运动','争执','加班','出差']
}
function empty(){return {sleep:null,energy:null,acts:[],mood:[],body:[],factors:[],joy:'',next:''}}
function check(l){
 const bad=()=>{throw Error('INVALID_LIFE')}
 if(!l||typeof l!=='object'||Array.isArray(l))bad()
 if(l.sleep!==null&&(!Number.isFinite(l.sleep)||l.sleep<0||l.sleep>24))bad()
 if(l.energy!==null&&(!Number.isInteger(l.energy)||l.energy<1||l.energy>5))bad()
 for(const k of ['joy','next'])if(typeof l[k]!=='string'||l[k].length>160)bad()
 for(const k of Object.keys(choices)){
   const a=l[k]
   if(!Array.isArray(a)||new Set(a).size!==a.length||a.some(x=>!choices[k].includes(x)))bad()
 }
 if(l.mood.length>3)bad()
 return l
}
const any=l=>l.sleep!==null||l.energy||l.joy||l.next||Object.keys(choices).some(k=>l[k].length)
function summary(l){
 if(!l)return null
 return {stats:[l.sleep!==null?'睡了 '+l.sleep+' 小时':'',l.energy?'精力 '+l.energy+'/5':'',...l.mood].filter(Boolean).join(' · '),
   detail:l.body.concat(l.factors).join(' · '),acts:l.acts.join('、'),joy:l.joy,next:l.next}
}
function picker(l,index){
 const list=(arr,k)=>arr.map(name=>({name,on:l[k].includes(name),id:k+'|'+name}))
 return {tabs:groups.map(([name,...a],i)=>({name,index:i,on:a.some(x=>l.acts.includes(x))})),
   active:index,options:list(groups[index].slice(1),'acts'),selectedActs:list(l.acts,'acts'),
   moods:list(choices.mood,'mood'),bodies:list(choices.body,'body'),factors:list(choices.factors,'factors'),power:l.energy}
}
// Explicit request only. No inferred achievements or emotion labels.
function suggest(line){
 const toNum=t=>/^\d/.test(t)?Number(t):t==='两'?2:'零一二三四五六七八九十'.indexOf(t)
 const l=empty()
 for(const clause of line.split(/[，。！？；,\n!?;]+/)){
   const next=clause.trim().match(/^明天(?:要|想|打算|准备)?(.{1,160})$/)
   if(next){l.next=next[1].trim();break}
   if(/不|没|别|想|计划|准备|打算|希望|如果|要|明天|差点/.test(clause))continue
   const sleep=clause.match(/睡了?\s*(\d{1,2}(?:\.\d{1,2})?|[零一二两三四五六七八九十])\s*个?(半?)小时(半?)/)
   if(sleep){const n=toNum(sleep[1])+(sleep[2]||sleep[3]?0.5:0);if(n<=24)l.sleep=n}
   const energy=clause.match(/精力(?:是|有)?\s*([1-5一二两三四五])\s*分/)
   if(energy)l.energy=toNum(energy[1])
   for(const [pattern,name] of [[/洗了衣服/,'洗衣服'],[/散了步/,'散步'],[/晒了太阳/,'晒太阳'],[/收拾了房间/,'收拾房间'],[/看了电影/,'看电影']]){
     if(pattern.test(clause)&&!l.acts.includes(name))l.acts.push(name)
   }
 }
 return l
}
function home(days){
 const list=Object.keys(days).filter(k=>days[k].life).sort()
 return [
   ['弹琴',10,'窗边钢琴','piano'],['写完一篇文章',10,'第一本文集','book'],
   ['独立完成营销活动',1,'纪念海报','poster'],['好好休息',3,'一丛小花','bloom']
 ].map(([action,goal,name,icon])=>{
   const dates=list.filter(d=>days[d].life.acts.includes(action))
   return {name,icon,action,goal,total:dates.length,earned:dates[goal-1]||''}
 })
}
function dates(s){
 return new Set([...s.world.entries.map(e=>e.date),...Object.keys(s.days).filter(k=>s.days[k].life||s.days[k].focusMinutes)])
}
function stats(rows,k){
 const a=rows.map(row=>row.life?.[k]).filter(Number.isFinite)
 return {n:a.length,avg:a.length?(a.reduce((n,v)=>n+v,0)/a.length).toFixed(1):''}
}
function counts(rows,k){
 const tally=new Map()
 for(const r of rows)for(const tag of r.life?.[k]||[])tally.set(tag,(tally.get(tag)||0)+1)
 return Array.from(tally,([name,n])=>({name,n})).sort((a,b)=>b.n-a.n)
}
function review(s,date,n,width){
 const notes=new Map(),countsByDate=new Map(),done=new Map()
 for(const e of s.world.entries){
   if(!notes.has(e.date))notes.set(e.date,Array.from(e.text).slice(0,80).join(''))
   countsByDate.set(e.date,(countsByDate.get(e.date)||0)+1)
 }
 for(const [k,slot] of Object.entries(s.world.eventDays)){
   if(!slot.done||!slot.nextStep)continue
   const when=s.days[k]?.finished||k
   done.set(when,[done.get(when),slot.nextStep].filter(Boolean).join('、'))
 }
 const span=end=>Array.from({length:n},(_,i)=>{
   const key=J.dayOffset(end,i+1-n)
   return {key,life:s.days[key]?.life,note:notes.get(key)||''}
 })
 const rows=span(date),prev=span(J.dayOffset(date,-n))
 const gap=width/(n-1)
 const points=[]
 rows.forEach(({key,life},i)=>{
   if(!life?.energy)return
   const y=(5-life.energy)*17,prior=rows[i-1]?.life?.energy
   const dy=prior?(prior-life.energy)*17:0
   points.push({key,x:i*gap,y,value:life.energy,len:prior?Math.hypot(gap,dy):0,angle:Math.atan2(dy,gap)*180/Math.PI})
 })
 const energy=stats(rows,'energy'),sleep=stats(rows,'sleep')
 const moods=counts(rows,'mood'),before=counts(prev,'mood')
 const timeline=rows.filter(r=>r.life||r.note||done.has(r.key)||s.days[r.key]?.focusMinutes).reverse().map(r=>({key:r.key,note:r.note,minutes:s.days[r.key]?.focusMinutes||0,count:countsByDate.get(r.key)||0,done:done.get(r.key)||'',...summary(r.life)}))
 return {start:rows[0].key.slice(5),end:date.slice(5),timeline,energy,sleep,points,moods,
   before:before.slice(0,3).map(x=>x.name+' '+x.n+' 天').join(' · '),
   lastEnergy:stats(prev,'energy').avg,lastSleep:stats(prev,'sleep').avg,
   actions:counts(rows,'acts'),conditions:counts(rows,'body').concat(counts(rows,'factors'))}
}
function moments(s){
 return Object.keys(s.days).filter(k=>s.days[k].life?.joy).sort().reverse().map(key=>({key,joy:s.days[key].life.joy}))
}
module.exports={groups,empty,check,any,summary,picker,suggest,home,dates,review,moments,choices}

