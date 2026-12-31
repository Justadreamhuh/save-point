const J=require('./journal'),L=require('./life')
const names=['身心','日常','关系','学识','事业与自主','创作与审美','自我观察']
const icons=['3','4','11','book','poster','6','8']
const fields=['view','why','except','use']
const rules=[
 [/钢琴|弹琴|弹了.{0,4}小节|琴谱|练琴|和弦|琴键/,5,'钢琴','两小节的谱夹','6','全曲还在路上，开头已经到家了。'],
 [/香水|试香|闻香|香氛/,5,'香气','试香纸','11','前调是柑橘，后调是那天下午。'],
 [/巧克力|草莓/,1,'小甜点','草莓巧克力','4','保质期到拆开为止。'],
 [/香港|下雨|夜雨|雨声|雨天/,1,'雨天','雨夜纸船','boat0','船票上写着那场雨的日期。'],
 [/咖啡|挂耳|拿铁/,1,'咖啡','挂耳咖啡','1','今日份的清醒，需要自行注水。'],
 [/产品|小程序|草图|副业|独立开发|创业|SAVE POINT/i,4,'个人产品','第一张草图','poster','目前估值为一个舍不得放弃的下午。'],
 [/营销|工作|公司|项目|独立完成|电商|活动定价|收入|客户|品牌|折扣|加班/,4,'工作','黄铜名片','poster','正面是名字，背面全是改过的方案。'],
 [/阅读|读书|学了|学习|英语|方法论|商业|知识|经济学|笔记/,3,'学习','折角书签','book','页码会忘，折角记得。'],
 [/写作|写完|写了|画画|电影|创作|设计|展览|音乐/,5,'创作','未完的手稿','book','最后一页，留给下次。'],
 [/朋友|恋爱|伴侣|亲密|同事|家人|妈妈|爸爸|联系|感谢|拥抱/,2,'关系','双人船票','12','另一半票根，是下次见面的理由。'],
 [/我发现|原来|反思|意识到|以前总|不再|我以为|我总是|其实我/,6,'自我观察','窗边小灯','8','后来才看清的事，今晚也算数。'],
 [/困|累|精力|焦虑|情绪|睡|运动|跑步|散步|经期|休息|健身|拉伸|放空|午觉/,0,'身心','午睡毯','3','今日值班，把梦盖好。'],
 [/生活|逛街|洗衣|洗了衣|吃|收拾|打扫|做饭|晒太阳|美食|海边|日常/,1,'日常','洗净的衬衫','13','刚从阳台回来，带了一点风。']
]
function info(s,e){
 const hits=rules.filter(r=>r[0].test(e.text))
 const a=s.atlas?.[e.id],areas=a?.areas||[...new Set(hits.map(x=>x[1]))].slice(0,3)
 const topic=a?.topic||hits[0]?.[2]||''
 const found=hits.find(h=>h[2]===topic&&areas.includes(h[1]))
 const icon=found?.[4]||icons[areas[0]]||'14'
 const token=a?a.token:found?.[3]||''
 return {areas,label:areas.map(i=>names[i]).join(' · '),topic,icon,token,caption:token===found?.[3]?found[5]:'你亲手给这段记忆取了名字。',versions:a?.versions||[]}
}
function validate(s){
 if(s.atlas===undefined)return s
 const invalid=()=>{throw Error('INVALID')}
 if(!s.atlas||typeof s.atlas!=='object'||Array.isArray(s.atlas))invalid()
 const valid=new Set(s.world.entries.map(e=>e.id))
 for(const [key,a] of Object.entries(s.atlas)){
   if(!valid.has(key)||!a||!Array.isArray(a.areas)||a.areas.some(i=>!Number.isInteger(i)||!names[i])||new Set(a.areas).size!==a.areas.length)invalid()
   for(const k of ['topic','token'])if(typeof a[k]!=='string'||a[k].length>32)invalid()
   if(!Array.isArray(a.versions))invalid()
   for(const v of a.versions){
    if(!v||typeof v.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v.date)||J.dayOffset(v.date,0)!==v.date)invalid()
    for(const k of fields)if(typeof v[k]!=='string'||v[k].length>500)invalid()
    if(!v.view.trim())invalid()
   }
 }
 return s
}
function set(s,id,a){return validate({...s,atlas:{...s.atlas,[id]:a}})}
function lifeAreas(l){
 const result=new Map()
 if(!l)return result
 const add=(i,x)=>result.set(i,[...(result.get(i)||[]),x])
 const v=L.summary(l)
 if(v.stats||v.detail)add(0,[v.stats,v.detail].filter(Boolean).join(' · '))
 if(l.joy)add(1,l.joy)
 for(const act of l.acts){
  const i=L.groups.findIndex(g=>g.slice(1).includes(act))
  if(i>=0)add([0,1,3,4,5,2,0][i],act)
 }
 return result
}
function entries(s){return s.world.entries.map(e=>({...e,...info(s,e),hidden:(s.hidden||[]).includes(e.id)}))}
function chapters(s,today,n=7){
 const start=J.dayOffset(today,1-n),before=J.dayOffset(start,-n)
 const all=entries(s),rows=names.map((name,i)=>({i,name,icon:icons[i],logs:[],ideas:0}))
 for(const e of all)for(const i of e.areas){
  rows[i].logs.push({key:e.id,id:e.id,date:e.date,text:e.text,topic:e.topic,token:e.token,idea:!!e.versions.length})
  if(e.versions.length)rows[i].ideas++
 }
 for(const [date,d] of Object.entries(s.days)){
  for(const [i,texts] of lifeAreas(d.life))rows[i].logs.push({key:'l'+date,date,text:texts.join(' · '),topic:'当天状态'})
 }
 return rows.map(r=>{
  r.logs.sort((a,b)=>b.date.localeCompare(a.date))
  const dates=[...new Set(r.logs.map(x=>x.date))]
  const now=dates.filter(x=>x>=start&&x<=today).length,prev=dates.filter(x=>x>=before&&x<start).length
  return {...r,now,prev,total:dates.length,last:dates[0]||'',level:dates.length>=5?3:dates.length>=2?2:dates.length?1:0}
 })
}
function overview(s,today,n){
 const rows=chapters(s,today,n)
 const revised=entries(s).filter(e=>e.versions.length>1&&e.versions[e.versions.length-1].date>=J.dayOffset(today,1-n)).sort((a,b)=>b.versions[b.versions.length-1].date.localeCompare(a.versions[a.versions.length-1].date))[0]
 return {chapters:rows.map(({logs,...x})=>x),
  revised:revised?{id:revised.id,old:revised.versions[revised.versions.length-2].view,now:revised.versions[revised.versions.length-1].view}:null}
}
function library(s,q='',i=-1){
 const query=q.trim().toLowerCase()
 return entries(s).filter(e=>e.versions.length&&(i<0||e.areas.includes(i))&&[e.text,e.topic,e.token,e.label,...e.versions.map(v=>fields.map(k=>v[k]).join(' '))].join(' ').toLowerCase().includes(query))
 .map(e=>({id:e.id,topic:e.topic,label:e.label,count:e.versions.length,...e.versions[e.versions.length-1]})).sort((a,b)=>b.date.localeCompare(a.date))
}
function shelf(s){
 const seen=new Map()
 for(const e of entries(s)){
   if(e.hidden||!e.token)continue
   if(!seen.has(e.token))seen.set(e.token,{id:e.id,name:e.token,icon:e.icon,caption:e.caption,logs:[]})
   seen.get(e.token).logs.push({id:e.id,date:e.date,text:e.text})
 }
 return [...seen.values()]
}
function context(s,date){
 const slot=s.world.eventDays[date]
 if(!slot||!s.days[date]?.deck)return null
 const all=entries(s).filter(e=>!e.hidden)
 const e=all.find(e=>e.id===slot.proof)
 if(!e)return null
 const past=all.filter(x=>x.date<date)
 const similar=past.filter(x=>e.topic?x.topic===e.topic:x.object===e.object||!x.topic)
 const prev=similar.find(x=>s.world.eventDays[x.date]?.proof===x.id&&s.world.eventDays[x.date]?.pick&&s.days[x.date]?.deck)
 const prior=prev&&s.world.eventDays[prev.date].pick
 const eligible=past.filter(x=>x.token&&x.topic!==e.topic)
 const combos=[['钢琴','雨天','雨夜琴房'],['学习','咖啡','清晨研究室'],['香气','自我观察','气味记忆盒'],['身心','小甜点','冬天的避难所'],['个人产品','工作','独立商店']]
 const pair=combos.find(([topic,other])=>topic===e.topic&&eligible.some(x=>x.topic===other))
 const choice=eligible.slice(0,5)
 const linked=pair?eligible.find(x=>x.topic===pair[1]):choice[(s.days[date].deck-1)%choice.length]
 const rain=linked?.topic==='雨天'&&e.topic==='钢琴'
 const k=s.days[date].deck-1
 const count=new Set(similar.map(x=>x.date)).size+1
 const step=prior==='advance',letter=prior==='rest'
 const options=[
  [step?'续页 · '+count:e.topic==='钢琴'?'半页琴谱':['下一页','未完待续','铅笔书签'][k],step?'两页合成一个小故事。打开上次的原文。':'下次再记同一主题，从这里接着写。',step?'book':e.icon],
  [letter?'回信': ['寄给下次的我','慢递信封','时光邮票'][k],e.topic?'下次写到「'+e.topic+'」，顺风兔会送回这封信。':'下次写随笔时，顺风兔会送回这封信。','11'],
  [pair?pair[2]:linked?'记忆拼图':'口袋藏品',rain?'纸船和琴谱合在一起，打开下雨的工作室。':linked?'把「'+linked.token+'」和今天放在一起看。':'为今天的记忆取个名字，留在收藏柜。',rain?'boat0':linked?.icon||'14']
 ]
 const echo=prev?{id:prev.id,date:prev.date,topic:e.topic,kind:prior,title:letter?'过去的你寄来一封信':step?'上次写到了这里':'上次的纪念物',text:prev.text}:null
 return {id:e.id,topic:e.topic||'随笔',options,echo,count,step,link:linked?{id:linked.id,date:linked.date,text:linked.text,token:linked.token,rain}:null}
}
module.exports={names,icons,fields,validate,set,info,entries,chapters,overview,library,shelf,lifeAreas,context}

