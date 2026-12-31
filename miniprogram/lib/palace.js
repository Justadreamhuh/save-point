const A=require('./atlas'),I=require('./island'),J=require('./journal'),X=require('./export')
const today=()=>J.dateKey(new Date()),key=e=>e?.currentTarget?.dataset?.id
const toast=title=>wx.showToast({title,icon:'none'})
const chips=selected=>A.names.map((name,i)=>({name,i,on:selected.includes(i)}))
const pos=[[39,62],[55,54],[32,49],[51,43],[64,50],[44,48],[60,59]]
const initial={garden:[],flourish:null,areas:A.names}
function methods(){return {
 gardenState(){
  const rows=A.chapters(this.s,today())
  const garden=rows.filter(r=>r.level).map(r=>({i:r.i,level:r.level,name:r.name,x:pos[r.i][0],y:pos[r.i][1]}))
  this.previousDays=this.areasByDate?.map(r=>r.total)||[]
  this.areasByDate=rows
  return {garden}
 },
 celebrate(date,entry,prize){
  if(this.data.sheet||date!==today()){toast(prize||'已保存');return}
  const note=entry?this.s.world.entries.find(x=>x.date===date):null
  const meta=note&&A.info(this.s,note)
  const i=meta?.areas[0]??(entry?undefined:A.lifeAreas(this.s.days[date]?.life).keys().next().value)
  const row=this.areasByDate[i]
  const spot=pos[i]||[54,38]
  const ctx=entry&&A.context(this.s,date)
  const title=row?row.name+' · 第 '+row.total+' 天':'已存入日历'
  const subtitle=row?(this.previousDays[i]===row.total?'已补进今天的记录':row.total===1?'星球多了一株芽':row.total===2?'星球上开了花':row.total===5?'花丛点亮了星光':'又留下了一天'):note?'点这里选板块':'点这里查看今天'
  clearTimeout(this.bloomOff)
  if(!this.data.room&&this.data.scene!==0)this.changeScene(0)
  this.setData({flourish:{title,id:note?.id||'',x:spot[0],y:spot[1],level:row?.level||1,i:i??-1,icon:meta?.icon||row?.icon||'8',
   subtitle:ctx?.id===note?.id&&ctx?.echo?.title||subtitle,prize:meta?.token||prize||''}})
  this.bloomOff=setTimeout(()=>this.setData({flourish:null}),3000)
 },
 openBloom(){
  const g=this.data.flourish
  if(!g)return
  this.setData({flourish:null})
  if(g.i>=0)this.chapter({currentTarget:{dataset:{id:g.i}}})
  else if(g.id&&this.findEntry(g.id)){
   this.entryPage({currentTarget:{dataset:{id:g.id}}})
   this.organizeEntry()
  }else this.calendar(today())
 },
 chapter(e){
  const i=Number(key(e))
  const c=A.chapters(this.s,today(),this.data.tab===30?30:7)[i]
  if(!c)return
  this.allChapter=c.logs
  this.show('chapter',{chapterInfo:{i:c.i,now:c.now,prev:c.prev,ideas:c.ideas,total:c.total},sources:c.logs.slice(0,40),title:c.name,period:this.data.tab===30?30:7})
 },
 sourceOrDay(e){if(this.findEntry(key(e)))this.entryPage(e);else this.selectDate(e)},
 moreSources(){this.setData({sources:this.allChapter.slice(0,this.data.sources.length+40)})},
 findEntry(id){return this.s.world.entries.find(x=>x.id===id)},
 entryPage(e){
  const id=key(e),entry=this.findEntry(id)
  if(!entry)return
  const a=A.info(this.s,entry)
  this.show('source',{title:'这篇日记',source:{...entry,...a},thoughts:a.versions.slice().reverse()})
 },
 organizeEntry(){
  const a=this.data.source
  this.tags=a.areas.slice()
  this.show('categorize',{title:'整理这篇日记',tags:chips(this.tags),tagTopic:a.topic,tagToken:a.token})
  this.dirty=false
 },
 markTag(e){
  const i=Number(key(e))
  this.tags=this.tags.includes(i)?this.tags.filter(x=>x!==i):this.tags.concat(i)
  this.dirty=true
  this.setData({tags:chips(this.tags)})
 },
 atlasField(e){this.dirty=true;this.setData({[key(e)]:e.detail.value})},
 keepEntry(){
  const a=this.data.source
  const patch={areas:this.tags,topic:this.data.tagTopic.trim(),token:this.data.tagToken.trim(),versions:a.versions}
  if(this.store(A.set(this.s,a.id,patch)))this.returnSource()
 },
 returnSource(){this.dirty=false;this.entryPage({currentTarget:{dataset:{id:this.data.source.id}}})},
 addThought(){
  this.dirty=false
  this.show('thought',{title:this.data.source.versions.length?'补充新看法':'留成一条想法',view:'',why:'',except:'',use:'',moreFields:false})
 },
 expandThought(){this.setData({moreFields:!this.data.moreFields})},
 saveThought(){
  const a=this.data.source
  if(!this.data.view.trim())return toast('先写一句自己的看法')
  const v={date:today()}
  for(const k of A.fields)v[k]=this.data[k].trim()
  if(this.store(A.set(this.s,a.id,{areas:a.areas,topic:a.topic,token:a.token,versions:a.versions.concat(v)}))){
   this.returnSource();toast('已收入知识库')
  }
 },
 forgetThought(){
   const a=this.data.source
   wx.showModal({title:'移除最近一版想法？',content:'原日记会保留。已导出的文件不会改变。',confirmText:'移除',success:r=>{
    if(r.confirm&&this.store(A.set(this.s,a.id,{areas:a.areas,topic:a.topic,token:a.token,versions:a.versions.slice(0,-1)})))this.returnSource()
   }})
 },
 library(e){
  const i=key(e)===undefined?-1:Number(key(e))
  this.show('library',{title:'我的知识库',filterArea:i,query:'',tags:chips([i])})
  this.filterIdeas()
 },
 filterIdeas(){
  const ideas=A.library(this.s,this.data.query,this.data.filterArea)
  this.ideaList=ideas
  this.setData({ideas:ideas.slice(0,30),found:ideas.length})
 },
 moreIdeas(){this.setData({ideas:this.ideaList.slice(0,this.data.ideas.length+30)})},
 searchIdeas(e){this.setData({query:e.detail.value});this.filterIdeas()},
 filterByArea(e){
  const i=Number(key(e))===this.data.filterArea?-1:Number(key(e))
  this.setData({filterArea:i,tags:chips([i])});this.filterIdeas()
 },
 pickSource(){
  this.allChapter=this.s.world.entries.map(e=>({key:e.id,id:e.id,date:e.date,text:e.text,topic:A.info(this.s,e).topic}))
  this.show('chapter',{chapterInfo:null,sources:this.allChapter.slice(0,40),title:'从日记中选一篇'})
 },
 openToken(e){
  const t=A.shelf(this.s).find(x=>x.id===key(e))
  if(t)this.show('token',{title:t.name,token:t})
 },
 followCard(){
  const {card,storyCard,eventDate}=this.data
  if(!storyCard)return
  if(card.id==='advance'&&storyCard.step&&storyCard.echo){
   this.show('pair',{title:'两页故事',pair:[storyCard.echo,this.findEntry(storyCard.id)]})
  }else if(card.id==='play'&&storyCard.link?.rain){
   this.enterRoom('studio')
   if(!this.data.rain)this.toggleRain()
  }else if(card.id==='play'&&storyCard.link){
   this.show('pair',{title:'两段记忆',pair:[storyCard.link,this.findEntry(storyCard.id)]})
  }else if(card.id==='advance'){
   this.writeTo(this.findEntry(storyCard.id).object)
  }else{
   this.entryPage({currentTarget:{dataset:{id:storyCard.id}}})
   if(card.id==='play')this.organizeEntry()
  }
 },
 exportPanel(e){
  const date=key(e)||today()
  this.show('export',{title:'Notion 与 Obsidian',exportMode:'link',withText:false,exportDate:date,scope:this.data.sheet==='library'?'ideas':'day',withBody:false,scopes:[{id:'day',name:date===today()?'今天':J.dateLabel(date)},{id:'week',name:'近 7 天'},{id:'all',name:'全部'},{id:'ideas',name:'只要想法'}]})
  this.describeExport()
 },
 describeExport(){
  const {scope,exportDate,withBody}=this.data
  const end=scope==='day'?exportDate:today()
  if(this.data.exportMode==='link'){
   const p=this.packet=X.link(this.s,scope,end,this.data)
   this.setData({nDays:p.notion.length,nIdeas:p.ideas.length,fileCount:p.notion.length+p.ideas.length,previewAt:-1,peek:''})
  }else{
   this.packet=X.pack(this.s,scope,end,withBody)
   this.setData({fileCount:this.packet.docs.length})
  }
 },
 routeExport(e){this.setData({exportMode:key(e),withText:false,withBody:false});this.describeExport()},
 textExport(){this.setData({withText:!this.data.withText});this.describeExport()},
 peekExport(e){
  const n=this.packet.notion,i=this.data.previewAt+Number(key(e))
  if(i<0||i>=n.length)return this.setData({previewAt:-1,peek:''})
  this.setData({previewAt:i,peek:X.forNotion({notion:[n[i]]})})
 },
 rangeExport(e){this.setData({scope:key(e),withBody:false,withText:false});this.describeExport()},
 bodyExport(){this.setData({withBody:!this.data.withBody});this.describeExport()},
 deliver(e){
  const mode=key(e),p=this.packet
  if(this.data.sheet!=='export'||!p||!this.data.fileCount)return toast('所选范围没有可导出的记录')
  const data=mode==='notion'?X.forNotion(p):mode==='md'?p.docs.map(x=>x.md).join('\n---\n\n'):JSON.stringify(p)
  const copy=()=>wx.setClipboardData({data,fail:()=>toast('复制失败，请缩小范围')})
  const file=mode==='file'||mode==='mdfile'
  wx.showModal({title:file?'导出私人记录？':'复制私人记录？',content:file?'文件是明文。请保存在自己的设备，或只发给自己的文件传输助手。':'其他应用可能读取剪贴板。仅在可信设备上操作。',confirmText:file?'导出':'复制',success:r=>{
   if(!r.confirm)return
   if(!file)return copy()
   const name=(p.notion?'SAVE-POINT-LINK-':'SAVE-POINT-')+Date.now()+'.txt'
   if(wx.saveLocalFile)return wx.saveLocalFile(name,data)
   if(!wx.shareFileMessage||!wx.getFileSystemManager)return toast('请使用下方的复制导入包')
   const fs=wx.getFileSystemManager(),path=wx.env.USER_DATA_PATH+'/'+name
   fs.writeFile({filePath:path,data,encoding:'utf8',success:()=>{
     wx.shareFileMessage({filePath:path,fileName:name,fail:()=>toast('未分享，可改用复制导入包'),complete:()=>fs.unlink({filePath:path,fail:()=>{}})})
   },fail:()=>toast('文件未保存，请尝试复制导入包')})
  }})
 }
}}
module.exports={initial,methods}

