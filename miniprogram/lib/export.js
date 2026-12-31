const A=require('./atlas'),J=require('./journal'),L=require('./life')
const safe=v=>String(v||'').replace(/\r/g,'').split('\n').map(t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([\\\[\]#!|*_\x60{}~$^])/g,'\\$1')).join('\n> ')
const quote=(key,t)=>t?'**'+key+'**\n\n> '+safe(t)+'\n\n':''
const links=e=>e.areas.map(i=>'[['+A.names[i]+']]').join('　')
function idea(e,linked){
 return '# '+safe(e.topic||'我的想法')+'\n\n[[知识库]]　'+links(e)+'\n\n来源日期　'+(linked?'[[日记-'+e.date+'|'+e.date+']]':e.date)+'　'+e.time+'\n\n'+
 e.versions.slice().reverse().map(v=>'## '+v.date+'\n\n'+quote('我的判断',v.view)+quote('依据',v.why)+quote('例外',v.except)+quote('可以用在哪',v.use)).join('')
}
function daily(s,date,includeBody,all){
 const d=s.days[date]||{},v=L.summary(d.life),slot=s.world.eventDays[date]
 const notes=all.filter(e=>!e.hidden&&e.date===date)
 const areas=new Set(notes.reduce((a,e)=>a.concat(e.areas),[]))
 let body=''
 if(v){
   if(includeBody)body+=quote('身心',v.stats)+quote('感受与因素',v.detail)
   body+=quote('做过的小事',v.acts)+quote('好时刻',v.joy)+quote('明天',v.next)
   for(const i of A.lifeAreas({...d.life,...(includeBody?{}:{mood:[],body:[],energy:null,sleep:null,factors:[]})}).keys())areas.add(i)
 }
 if(d.focusMinutes)body+='专注 '+d.focusMinutes+' 分钟\n\n'
 for(const e of notes){
   body+='## '+e.time+'　'+safe(e.topic)+'\n\n'+quote('原文',e.text)
   if(e.token)body+=quote('纪念物',e.token)
   if(e.versions.length)body+='[['+'想法-'+e.id+'|查看想法]]\n\n'
   if(slot?.proof===e.id&&slot.pick){
    const i=['advance','rest','play'].indexOf(slot.pick)
    body+=quote('选择',A.context(s,date)?.options[i]?.[0]||['再走一步','歇一会儿','做点喜欢的'][i])+quote(slot.done?'完成':'计划',slot.nextStep)
   }
 }
 return body?'# '+date+'\n\n[[生活日历]]　'+Array.from(areas,i=>'[['+A.names[i]+']]').join('　')+'\n\n'+body:''
}
function pack(s,range,date,body=false){
 const all=A.entries(s).filter(e=>!e.hidden)
 const start=range==='week'?J.dayOffset(date,-6):range==='day'?date:''
 const docs=[]
 if(range!=='ideas')for(const k of [...L.dates(s)].sort()){
  if(k<start||k>date)continue
  const md=daily(s,k,body,all)
  if(md)docs.push({name:'日记-'+k,md})
 }
 for(const e of all)if(e.versions.length&&(range==='ideas'||!start||e.date>=start&&e.date<=date||e.versions.some(v=>v.date>=start&&v.date<=date)))docs.push({name:'想法-'+e.id,md:idea(e,docs.some(d=>d.name==='日记-'+e.date))})
 return {format:'SAVE POINT Markdown 1',docs}
}

function link(s,range,date,{withBody=false,withText=false}={}){
 const start=range==='week'?J.dayOffset(date,-6):range==='day'?date:''
 const within=k=>k>=start&&k<=date
 const all=A.entries(s).filter(e=>!e.hidden)
 const ideas=all.filter(e=>e.versions.length&&(range==='ideas'||within(e.date)||e.versions.some(v=>within(v.date))))
   .map(e=>({id:e.id,date:e.date,time:e.time,topic:e.topic,areas:e.areas.map(i=>A.names[i]),versions:e.versions.map(({date,view,why,except,use})=>({date,view,why,except,use}))}))
 const notion=[],byDate=new Map()
 if(range!=='ideas'){
  if(withText)for(const e of all){
   if(!byDate.has(e.date))byDate.set(e.date,[])
   byDate.get(e.date).push(e)
  }
  for(const k of [...L.dates(s)].filter(within).sort()){
   const d=s.days[k]||{},v=L.summary(d.life),lines=[]
   function add(name,x){if(x)lines.push(name+'　'+x)}
   if(v){
    add('小事',v.acts);add('好时刻',v.joy);add('明天',v.next)
    if(withBody){add('身心',v.stats);add('感受与因素',v.detail)}
   }
   if(d.focusMinutes)add('专注',d.focusMinutes+' 分钟')
   for(const e of (byDate.get(k)||[]).slice().reverse())add(e.time,e.text)
   if(lines.length)notion.push({date:k,text:lines.join('\n')})
  }
 }
 return {format:'SAVE POINT Link 1',createdAt:Date.now(),notion,ideas}
}
function forNotion(p){
 return p.notion.map(d=>'SAVE POINT · '+d.date+'\n'+d.text).join('\n\n')
}
module.exports={pack,daily,idea,link,forNotion}

