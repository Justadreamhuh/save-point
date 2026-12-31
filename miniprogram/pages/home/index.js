const Play=require('../../lib/play')
const Sudoku=require('../../lib/sudoku')
const A=require('../../lib/atlas')
const Palace=require('../../lib/palace')
const Places=require('../../lib/places')
const Planet=require('../../lib/planet')
const L=require('../../lib/life')
const I=require('../../lib/island')
const W=require('../../lib/world')
const V=require('../../lib/visits')
const J=require('../../lib/journal')
const Music=require('../../lib/music')
const Tide=require('../../lib/tide')
const today=()=>J.dateKey(new Date())
const id=e=>e.currentTarget.dataset.id
const toast=title=>wx.showToast({title,icon:'none'})
const scenes=['晚风港','小镇','星球']
const titles={gift:'今日签到',visit:'今日来信',cards:'选一张卡',step:'选卡',bag:'收藏柜',item:'藏品',calendar:'回忆日历',studio:'计划与日记',logs:'时间线',edit:'修改记录',fish:'钓个灵感',caught:'今天的灵感',rest:'果园',settings:'偏好设置',map:'星球手记',arrange:'布置晚风港'}
const blank={text:'',target:'',prompt:''}
Page({
 ...Play.methods(),...Sudoku.methods(),...Palace.methods(),...Places.methods(),...Planet.methods(),
 data:{...Play.initial,...Palace.initial,...Places.initial,turned:false,
   scenes,scene:0,top:48,safe:20,height:812,day:'',sheet:'',title:'',dateLabel:'',
   levels:[1,2,3,4,5],...blank,week:['一','二','三','四','五','六','日'],tracks:Music.tracks,
   reducing:false,items:[],count:0,aim:0,line:42,fish:[],busy:false,tip:'',
   nav:[{key:'calendar',title:'日历',icon:'calendar'},
    {key:'bag',title:'收藏',icon:'box'},{key:'settings',title:'设置',icon:'settings'}]
 },
 growthPage(){
   const {days,garden,count}=this.data
   this.show('growth',{title:'星球成长记录',guest:false,stats:{days,plots:garden.length,stars:garden.filter(g=>g.level>=3).length,count}})
 },
 onShareAppMessage(e){
   const base={title:'来 SAVE POINT 种一颗自己的星球',path:'/pages/home/index',imageUrl:'/assets/view2.jpg'}
   if(e?.from!=='button'||this.data.sheet!=='growth'||this.data.guest)return base
   const {days,plots,stars,count}=this.data.stats
   return {...base,title:'我的星球记录了 '+days+' 天，点亮了 '+stars+' 颗星',path:base.path+'?growth='+[days,plots,stars,count].join('-')}
 },
 onLoad(options={}){
   this.resize()
   try{
     this.s=I.open(wx)
     const volume=wx.getStorageSync('sp.nature.volume')
     if(typeof volume==='number'&&volume>=0&&volume<=100)this.setData({soundLevel:volume})
     const d=wx.getStorageSync(I.DRAFT)||(!wx.getStorageSync(I.KEY)&&wx.getStorageSync("sp.island.draft.v3"))||(!wx.getStorageSync(I.KEY)&&wx.getStorageSync(W.DRAFT))
     const reduce=wx.getStorageSync('sp.world.reduce')
     this.setData({reducing:reduce===true||(reduce===''&&!!wx.getAppBaseInfo?.().reduceMotionEnabled)})
     if(d&&typeof d.text==='string')this.setData({text:d.text,target:d.target||'',prompt:d.prompt||''})
     this.refresh()
   }catch(err){
     this.s=null
     this.setData({failed:true})
     return
   }
   if(/^\d{1,6}-[0-7]-[0-7]-\d{1,5}$/.test(options.growth||'')){
     const [days,plots,stars,count]=options.growth.split('-').map(Number)
     if(stars<=plots)this.show('growth',{title:'朋友的星球',guest:true,stats:{days,plots,stars,count}})
   }
   this.music=Music.controller(wx,music=>this.setData({music}),()=>require('../../lib/audio-bytes'))
 },
 resize(){
   const w=wx.getWindowInfo(),m=wx.getMenuButtonBoundingClientRect()
   const safe=Math.max(10,w.screenHeight-(w.safeArea?.bottom||w.screenHeight))
   const height=w.windowHeight,width=w.windowWidth,top=m.top||w.statusBarHeight+4
   const compact=height<720||height/width<1.82
   const deck=(compact?168:195)+safe
   const stage=height-deck
   const dockHeight=compact?156:182
   const roomHeight=height-dockHeight-safe+18
   const roomWidth=Math.max(width,Math.min(width*1.22,roomHeight*.75))
   const board9=Math.min(410,Math.floor(width*.91),Math.max(270,height-top-safe-336))
   const board4=Math.min(284,board9,Math.max(220,height-top-safe-300))
   const artWidth=Math.max(width,Math.min(width*1.1,(stage+22)*.75)),artHeight=Math.min(Math.max(width*1.29,stage+22),width*1.5)
   const petSide=Math.round(Math.min(artWidth*.31,artHeight*.23))
   this.setData({width,height,top,safe,compact,deck,stage,dockHeight,roomHeight,roomWidth,board9,board4,petSide,artWidth,artHeight,sky:Math.max(0,stage+22-width*1.5)})
 },
 onResize(){this.resize();this.mountPlanet();if(this.data.sheet==='review')this.review({currentTarget:{dataset:{id:this.data.tab}}})},
 onShow(){
   if(!this.s)return
   this.restoreClock();this.updateClock();this.playRain()
   if(this.data.sheet==='river')this.riverSound();else this.music?.wake()
   this.sync()
   clearInterval(this.rollover)
   this.rollover=setInterval(()=>this.sync(),30000)
   if(this.data.sheet==='fish')this.startFish()
 },
 sync(){
   if(today()!==this.data.day||!V.seen(this.s.world.visits,today())){
     const next=I.visit(this.s,today())
     if(!this.store(next)){this.s=next;this.refresh()}
   }
 },
 onHide(){this.stopPlay();clearTimeout(this.tick);this.stopRain();if(this.data.game)this.endGame();if(this.data.note)this.fold();this.hush();clearInterval(this.rollover);this.stopFish();this.music?.sleep()},
 onUnload(){clearTimeout(this.bloomOff);this.onHide()},
 store(s){
   try{this.s=I.write(wx,s)}
   catch(e){toast(e.message==='LIMIT'?'存档已满，未保存':'本机写入失败，请重试');return false}
   this.refresh()
   return true
 },
 refresh(){
   const s=this.s,w=s.world, day=today(), d=s.days[day]||{},visit=V.seen(w.visits,day)
   const items=I.inventory(s),gift=items[d.gift]||null, route=w.eventDays[day]
   const target=w.objects.find(x=>x.id===this.data.target)
   const pending=W.nextEvent(w)
   const last=route?.pick?I.cards(s,day).find(c=>c.id===route.pick):null
   this.setData({...this.gardenState(),day,visit,gift,items,decor:L.home(s.days),hasLife:!!d.life,
     fromYesterday:!!s.days[J.dayOffset(day,-1)]?.life?.next,count:items.filter(x=>x.count).length,
     dateLabel:J.dateLabel(day)+'  周'+'日一二三四五六'[new Date().getDay()],
     growth:I.growth(s),pin:items[s.pin]||null,spot:s.spot||0,
     target:target?.id||'',targetName:target?.name||'',
     hasNote:w.entries.some(e=>e.date===day), pending:pending.step||pending.pending||'',pendingLabel:pending.step?'上次的计划':'上次的卡',
     route:route||null,last:last||null,days:L.dates(s).size})
 },
 draft(patch){
   this.setData(patch)
   const {text,target,prompt}=this.data
   try{wx.setStorageSync(I.DRAFT,{text,target,prompt})}catch(_){toast('草稿未保存')}
 },
 typing(e){this.draft({text:e.detail.value})},
 clearLink(){this.draft({target:'',prompt:''});this.refresh()},
 save(){
   if(!this.s)return
   const {text,target}=this.data
   if(!text.trim()){this.setData({focus:true});toast('先写一句吧');return}
   this.sync()
   const date=today(),fresh=!Number.isInteger(this.s.days[date]?.drop)
   try{
     const s=I.record(this.s,text,target)
     if(!this.store(s))return
   }catch(_){toast('日记没存好，请重试');return}
   this.draft({...blank,focus:false})
   wx.hideKeyboard()
   const drop=this.s.days[date]?.drop
   this.celebrate(date,true,fresh&&Number.isInteger(drop)?'收到「'+I.names[drop]+'」':'')
 },
 openDay(e){
   const from=this.data.sheet==='calendar'
   const date=from?this.data.date:today()
   const life=this.s.days[date]?.life||L.empty()
   this.form={...life}
   this.original=JSON.stringify(life)
   this.enteredFromCalendar=from
   const yesterday=this.s.days[J.dayOffset(date,-1)]?.life
   this.show('life',{lifeDate:date,title:date===today()?'今日存档':J.dateLabel(date)+' · '+(this.s.days[date]?.life?'编辑':'补记'),
     sameDay:date===today(),includeNote:!from,yesterday:yesterday?.next||'',existing:!!this.s.days[date]?.life,
     sleepInput:life.sleep===null?'':String(life.sleep),nextInput:life.next,joyInput:life.joy,
     expanded:!!(life.body.length||life.factors.length),...L.picker(life,0)})
 },
 fieldInput(e){this.setData({[id(e)]:e.detail.value})},
 toggleMore(){this.setData({expanded:!this.data.expanded})},
 lifePick(e){
   const [key,value]=String(id(e)).split('|'),l=this.form
   if(key==='energy')l.energy=l.energy===Number(value)?null:Number(value)
   else if(L.choices[key]?.includes(value)){
     if(l[key].includes(value))l[key]=l[key].filter(x=>x!==value)
     else if(key==='mood'&&l.mood.length===3)return toast('最多选 3 个，点一下可取消')
     else l[key]=l[key].concat(value)
   }
   this.setData(L.picker(l,key==='tab'?Number(value):this.data.active))
 },
 collectForm(){
   const {sleepInput,joyInput,nextInput}=this.data
   const v=sleepInput.trim()
   return {...this.form,sleep:v===''?null:/^\d{1,2}(\.\d{1,2})?$/.test(v)?Number(v):NaN,joy:joyInput.trim(),next:nextInput.trim()}
 },
 organize(){
   const source=this.data.text.trim()||this.s.world.entries.find(e=>e.date===this.data.lifeDate)?.text||''
   const l=this.collectForm(),hint=L.suggest(source)
   if(!L.any(hint))return toast('试试写「睡了六小时，精力 3 分」')
   const before=JSON.stringify(l)
   if(l.sleep===null)l.sleep=hint.sleep
   if(!l.energy)l.energy=hint.energy
   if(!l.next)l.next=hint.next
   l.acts=Array.from(new Set([...l.acts,...hint.acts]))
   if(before===JSON.stringify(l))return toast('已有的内容已保留')
   this.form=l
   this.setData({...L.picker(l,this.data.active),sleepInput:this.data.sleepInput||(l.sleep===null?'':String(l.sleep)),nextInput:l.next})
   toast(this.data.text.trim()?'已试填，请核对':'已从今天最新的日记试填')
 },
 leaveForm(){
   if(this.enteredFromCalendar)this.calendar(this.data.lifeDate)
   else this.show('')
 },
 dismiss(){
   if(['categorize','thought'].includes(this.data.sheet)){
    if(!this.dirty)return this.returnSource()
    wx.showModal({title:'放弃这次修改？',content:'内容还没有保存。',confirmText:'放弃',cancelText:'继续写',success:r=>{if(r.confirm)this.returnSource()}})
    return
   }
   if(this.data.sheet==='moment'&&this.data.momentInput!==(this.s.days[this.data.momentDate]?.life?.joy||'')){
     wx.showModal({title:'放弃这次修改？',content:'刚写下的内容还没保存。',confirmText:'放弃',cancelText:'继续写',success:r=>{if(r.confirm)this.close()}})
     return
   }
   if(this.data.sheet!=='life')return this.close()
   const now=this.collectForm()
   if(Number.isNaN(now.sleep)||this.original!==JSON.stringify(now)){
     wx.showModal({title:'放弃这次修改？',content:this.data.includeNote&&this.data.text.trim()?'只保留日记草稿，其他修改会丢失。':'这次修改不会保存。',confirmText:'放弃',cancelText:'继续写',success:r=>{if(r.confirm)this.leaveForm()}})
   }else this.leaveForm()
 },
 saveLife(){
   const l=this.collectForm(),date=this.data.lifeDate
   if(l.sleep!==null&&(!Number.isFinite(l.sleep)||l.sleep>24))return toast('睡眠填 0 到 24 小时')
   const note=this.data.includeNote?this.data.text.trim():''
   if(note&&date!==today())return toast('已跨天，请先返回首页保存日记')
   if(!L.any(l)&&!this.data.existing&&!note)return toast('点一项就能存')
   const commit=()=>{
     const prev=this.data.decor
     let s=this.s
     try{
       if(note)s=I.record(s,note,this.data.target)
       s=I.saveLife(s,date,l,today())
     }catch(_){return toast('未保存，请检查填写内容')}
     const fresh=!Number.isInteger(this.s.days[date]?.drop)&&Number.isInteger(s.days[date]?.drop)
     if(this.data.sheet!=='life'||!this.store(s))return
     if(note)this.draft({...blank,focus:false})
     wx.hideKeyboard()
     this.leaveForm()
     const got=this.data.decor.find((x,i)=>x.earned&&!prev[i].earned)
     this.celebrate(date,!!note,got?'家园添了「'+got.name+'」':fresh?'收到「'+I.names[s.days[date].drop]+'」':'')
   }
   if(!L.any(l)&&this.data.existing){
     wx.showModal({title:'清空这天的状态和小事？',content:'好时刻和明天的计划也会清空。已存的日记和藏品保留。',confirmText:'清空',success:r=>{if(r.confirm)commit()}})
   }else commit()
 },
 review(e){
   const tab=Number(e?.currentTarget?.dataset?.id)||7
   this.show('review',{...A.overview(this.s,today(),tab===30?30:7),tab,report:tab===1?null:L.review(this.s,today(),tab,this.data.width*.88-42),
     moments:tab===1?L.moments(this.s):[],title:'生活回顾'})
 },
 previousDay(){this.openDay()},
 blur(){this.setData({focus:false})},
 show(sheet,patch={}){
   if(sheet==='bag')patch.shelf=A.shelf(this.s).map(({logs,...o})=>({...o,count:logs.length}))
   if(this.data.sheet==='fish')this.stopFish()
   this.setData({sheet,flourish:null,title:titles[sheet]||'',focus:false,...patch});if(!sheet)this.mountPlanet()
 },
 close(){const undo=this.data.sheet==='arrange'&&this.data.preview;this.show('',{preview:null,scene:undo?this.data.originalScene:this.data.scene})},
 noop(){},
 nav(e){
   if(this.rotatingUntil>Date.now())return
   const key=id(e)
   if(key==='calendar')this.calendar(today())
   else if(key==='river')this.river()
   else if(key==='fish')this.startFish()
   else if(key==='studio'||key==='orchard'||key==='rest'||key==='pier')this.enterRoom(key==='rest'?'orchard':key)
   else if(key==='map')this.map()
   else if(key==='gift')this.sign()
   else if(key==='visit'){this.sync();if(this.data.visit)this.show('visit',{story:this.data.visit});else toast('信还在路上')}
   else if(key==='bag')this.show('bag')
   else this.show(key)
 },
 sign(){
   this.sync()
   if(!this.data.gift&&!this.store(I.claim(this.s,today())))return
   this.show('gift',{prize:this.data.gift,title:'今日礼物'})
 },
 viewVisit(){
   const key=this.data.story.locationId
   this.close()
   this.enterRoom(key)
 },
 camera(e){this.changeScene(Number(id(e)))},
 changeScene(scene){this.setData({scene:Math.min(2,Math.max(0,scene)),highlight:''});this.mountPlanet()},
 touch(e){
   const [a,b]=e.touches
   if(this.data.scene===2){this.beginOrbit(a);return}
   this.gesture={x:a.clientX,y:a.clientY,gap:b?Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY):0}
 },
 move(e){
   const g=this.gesture,[a,b]=e.touches
   if(this.data.scene===2){this.dragOrbit(a);return}
   if(!g||!b||!g.gap)return
   const delta=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)-g.gap
   if(Math.abs(delta)>28){this.gesture=null;this.changeScene(this.data.scene+(delta>0?-1:1))}
 },
 end(e){
   const g=this.gesture,a=e.changedTouches[0]
   this.gesture=null
   if(this.data.scene===2){this.orbitEnd(a);return}
   if(!g||g.gap||!a)return
   if(Math.abs(a.clientX-g.x)>45&&Math.abs(a.clientY-g.y)<60)this.changeScene(this.data.scene+(a.clientX>g.x?-1:1))
 },
 map(){
   const w=this.s.world
   this.show('map',{marks:W.eventCards.map(c=>({...c,n:Object.values(w.eventDays).filter(x=>x.pick===c.id).length}))})
 },
 openCards(date,just=false){
   const s=this.s,slot=s.world.eventDays[date],d=s.days[date]||{}
   const entry=slot&&s.world.entries.find(e=>e.id===slot.proof)
   if(!entry){this.refresh();toast('写下今天的第一篇日记，就能选卡');return false}
   const cards=I.cards(s,date)
   this.show('cards',{storyCard:A.context(s,date),eventDate:date,cards,slot,quote:entry.text,advanced:!!d.advanced,drop:just&&Number.isInteger(d.drop)?I.item(d.drop):null})
 },
 resume(){
   this.sync()
   this.routeFor(this.s.world.eventDays[today()]?today():this.data.pending)
 },
 dateRoute(e){this.routeFor(id(e))},
 routeFor(date){
   if(this.openCards(date)===false)return
   if(this.data.slot?.pick)this.chooseCard(this.data.slot.pick)
 },
 pick(e){this.chooseCard(id(e))},
 chooseCard(key){
   const {eventDate,cards}=this.data
   const card=cards.find(c=>c.id===key)
   const slot=this.s.world.eventDays[eventDate]
   const saved=slot.pick===key
   this.show('step',{title:slot.done?'已完成':saved?'我的选择':'选卡',slot,card,step:saved&&slot.nextStep||card.suggest})
 },
 repick(){this.openCards(this.data.eventDate)},
 changeStep(e){this.setData({step:e.detail.value})},
 saveStep(e){
   const {eventDate,card,step}=this.data,keep=id(e)==='keep'
   if(keep&&!step.trim()){toast('写下想做的小事');return}
   if(this.store(I.select(this.s,eventDate,card.id,keep?step:''))){
     if(this.data.storyCard&&card.id==='play'){
       this.setData({slot:this.s.world.eventDays[eventDate]})
       this.followCard()
     }else{this.close();toast(keep?'计划已存到工作室':this.data.storyCard&&card.id==='rest'?'下次写到同一主题时收信':'已选「'+card.title+'」')}
   }
 },
 finish(e){
   const date=id(e),before=this.data.growth
   if(this.s.world.eventDays[date]?.nextStep&&!this.s.world.eventDays[date].done&&this.store(I.finish(this.s,date,today()))){
      this.rest()
      toast(this.data.growth.stage>before.stage?'果园有了新变化':'已完成')
   }
 },
 rest(){this.show('rest',{breath:0})},
 studio(){
   const w=this.s.world
   const steps=Object.keys(w.eventDays).sort().reverse().map(date=>({date,...w.eventDays[date]})).filter(x=>x.nextStep&&!x.done)
   const objects=W.state(w).map(o=>({id:o.id,name:o.name,count:o.logs.length,date:o.logs[0].date}))
   this.show('studio',{steps,objects})
 },
 timeline(e){
   const key=id(e),w=this.s.world
   const obj=W.state(w).find(x=>x.id===key)
   const logs=obj.logs.map(x=>this.log(x))
   this.show('logs',{logs,objId:key,objName:obj.name})
 },
 log(e){
   const slot=this.s.world.eventDays[e.date]
   const choice=this.s.world.choices.find(c=>c.proof===e.id)
   const legacy=choice?({light:'点亮窗台',record:'做了一张唱片',path:'接通小路',carry:choice.text,skip:''})[choice.kind]:e.step
   return {...e,area:A.info(this.s,e).label,legacy,slot:slot?.proof===e.id?slot:null}
 },
 continueLog(e){
   const key=id(e)
   this.writeTo(key)
 },
 calendar(date){
   const s=this.s,day=s.days[date]||{},slot=s.world.eventDays[date]
   const logs=s.world.entries.filter(e=>e.date===date).map(e=>this.log(e))
   const selected=slot&&I.cards(s,date).find(c=>c.id===slot.pick)
   const finished=Object.keys(s.days).filter(d=>d!==date&&s.days[d].finished===date&&s.world.eventDays[d]?.done).map(d=>s.world.eventDays[d].nextStep)
   this.show('calendar',{date,focusMinutes:day.focusMinutes||0,daily:L.summary(day.life),canNext:date.slice(0,7)<today().slice(0,7),month:date.slice(0,7).replace('-',' 年 ')+' 月',label:J.dateLabel(date),cells:I.month(s,date,today()),
     story:V.seen(s.world.visits,date),logs,slot:slot||null,selected:selected||null,finished,
     poems:day.poems||[],history:(day.fish||[]).map(i=>I.catches[i]),rewards:[day.gift,day.drop].filter(Number.isInteger).map(I.item)})
 },
 selectDate(e){const date=id(e);if(date&&date<=today())this.calendar(date)},
 monthMove(e){
   const [y,m]=this.data.date.split('-').map(Number)
   const next=J.dateKey(new Date(y,m-1+Number(id(e)),1,12))
   if(next>today())return
   const prefix=next.slice(0,7)
   const recorded=[...L.dates(this.s)].filter(d=>d.startsWith(prefix)).sort().pop()
   this.calendar(recorded||(today().startsWith(prefix)?today():next))
 },
 edit(e){
   const entry=this.s.world.entries.find(x=>x.id===id(e))
   this.show('edit',{visibleInRiver:!(this.s.hidden||[]).includes(entry.id),editId:entry.id,editText:entry.text,editDate:entry.date})
 },
 toggleLetter(){this.setData({visibleInRiver:!this.data.visibleInRiver})},
 editInput(e){this.setData({editText:e.detail.value})},
 update(){
   const {editId,editText,editDate}=this.data
   if(!editText.trim())return toast('内容不能为空')
   const s=this.s,w=W.edit(s.world,editId,{text:editText})
   const old=s.world.entries.find(x=>x.id===editId)
   const o=w.objects.find(x=>x.id===old.object)
   if(o.kind==='stone'&&o.name===Array.from(old.text).slice(0,12).join(''))o.name=Array.from(editText.trim()).slice(0,12).join('')
   if(this.store(I.visibility({...s,world:w},editId,this.data.visibleInRiver)))this.calendar(editDate)
 },
 erase(){
   const {editId,editDate}=this.data
   const linked=this.s.world.eventDays[editDate]?.proof===editId
   wx.showModal({title:'删除这条日记？',content:'相关的想法、纪念物和选卡会一起移除。已导出的文件不受影响。',confirmText:'删除',confirmColor:'#b45752',
    success:r=>{if(r.confirm&&this.store(I.remove(this.s,editId)))this.calendar(editDate)}})
 },
 inspect(e){
   const prize=this.data.items[Number(id(e))]
   if(!prize?.count)return toast('签到或记下今天，就有机会遇见它')
   this.show('item',{prize})
 },
 arrange(){
   this.show('arrange',{scene:0,preview:this.data.prize,pos:this.data.spot,originalScene:this.data.scene})
 },
 position(e){this.setData({pos:Number(id(e))})},
 pin(e){
   if(this.store({...this.s,pin:id(e)==='off'?null:this.data.preview.id,spot:this.data.pos||0}))this.show('',{preview:null})
 },
 reduce(){const reducing=!this.data.reducing;wx.setStorageSync('sp.world.reduce',reducing);this.setData({reducing})},
 sound(){if(this.data.music.enabled)this.music.disable();else this.music.toggle()},
 track(e){this.music.select(id(e))},
 backup(){
   wx.showModal({title:'复制私人存档？',content:'备份含日记、身心状态和所有选择，其他可读取剪贴板的应用也可能看到它。请只粘贴到自己保管的地方。',confirmText:'复制',success:r=>{
     if(r.confirm)wx.setClipboardData({data:JSON.stringify(this.s),fail:()=>toast('复制失败')})
   }})
 },
 restore(){
   wx.showModal({title:'读取剪贴板？',content:'仅用于识别 SAVE POINT 备份。确认恢复前不会写入。',success:r=>{
     if(!r.confirm)return
     wx.getClipboardData({success:res=>{
       try{
         const data=JSON.parse(res.data)
         const s=I.importBackup(data)
         wx.showModal({title:'恢复 '+L.dates(s).size+' 天的存档？',content:'这将替换本机存档。请先保管好当前备份。',confirmText:'恢复',success:a=>{
           if(a.confirm&&this.store(I.visit(s,today()))){this.draft({...blank});this.close();toast('已恢复')}
         }})
       }catch(_){toast('无法识别这份备份')}
     },fail:()=>toast('未读到剪贴板')})
   }})
 },
 startFish(){
   const canReview=this.s.world.entries.length>0
   const points=Tide.board(I.catches.filter(x=>canReview||![1,3].includes(x.where)).map(x=>x.id))
   const fish=points.map(p=>({...p,xp:p.x/3.2,yp:p.y/2.5,icon:I.catches[p.id].icon}))
   this.show('fish',{fish,busy:false,tip:'对准物件时放钩',line:Tide.length,aim:0,hooked:-1})
   this.swing()
 },
 swing(){
   if(this.data.reducing)return
   const t=Date.now()
   this.swingTimer=setInterval(()=>this.setData({aim:Tide.aim(Date.now()-t)}),40)
 },
 stopFish(){
   clearInterval(this.swingTimer);clearTimeout(this.pull);clearTimeout(this.reel)
 },
 cast(e){
   if(this.data.busy||this.data.sheet!=='fish')return
   this.stopFish()
   const {fish,aim,reducing}=this.data
   const target=fish.find(p=>p.id===Number(id(e)))
   const hit=reducing?(target||fish[Math.floor(Math.random()*fish.length)]):Tide.cast(fish,aim)
   const duration=reducing?0:420
   this.setData({busy:true,line:hit.distance||42,tip:'收线中…'})
   this.pull=setTimeout(()=>{
     this.setData({line:Tide.length,hooked:hit.id,catchCardIcon:I.catches[hit.id]?.icon||0})
     this.reel=setTimeout(()=>{
       if(hit.id<0){
         this.setData({busy:false,tip:'没钓到，再试一次吧'})
         this.swing()
       }else{
         if(!this.store(I.fish(this.s,today(),hit.id))){this.startFish();return}
         this.show('caught',{catchCard:I.catches[hit.id]})
       }
     },duration)
   },duration)
 },
 caughtAction(){
   const card=this.data.catchCard
   this.close()
   if(card.where===0){
     this.goHome()
     if(!this.data.text.trim())this.draft({prompt:card.story,target:''})
     else toast('已保留原草稿')
     this.refresh()
     this.setData({focus:true})
   }else if(card.where===1){
     this.calendar(this.s.world.entries.find(e=>e.date<today())?.date||today())
   }else this.enterRoom(card.where===2?'orchard':'studio')
 },
 writeTo(key){
   const begin=()=>{
     if(this.data.sheet==='river')this.leave()
     else this.close()
     this.goHome()
     this.draft({target:key,prompt:''})
     this.refresh()
     this.setData({focus:true})
   }
   if(this.data.text.trim()&&this.data.target!==key){
     wx.showModal({title:'带上当前草稿？',content:'草稿会接在这条记录后，保存前仍可取消关联。',confirmText:'带上草稿',success:r=>{if(r.confirm)begin()}})
   }else begin()
 },
 river(){
   this.lastPoem=0;this.lastWave=0
   this.queue=I.riverQueue(this.s.world,today(),this.s.hidden)
   this.show('river',{hasEntries:!!this.s.world.entries.length,note:null,waves:[],poem:'',visitors:[],...this.nextBoats()})
   this.music.sleep()
   this.riverSound()
 },
 nextBoats(){
   const ids=this.queue.splice(0,3)
   const anchors=ids.length===1?[[50,47]]:ids.length===2?[[38,36],[65,60]]:[[36,30],[67,47],[33,65]]
   const boats=ids.map((id,i)=>{
     const entry=this.s.world.entries.find(e=>e.id===id)
     return {id,x:anchors[i][0],y:anchors[i][1],stamp:entry.date===today()?'今天':entry.date.slice(5).replace('-','.')}
   })
   return {boats,more:this.queue.length>0}
 },
 moreBoats(){
   if(!this.queue.length)return
   this.setData({...this.nextBoats(),note:null,poem:'',visitors:[]})
 },
 openLetter(e){
   const key=id(e)
   if(!this.data.boats.some(b=>b.id===key))return
   const entry=this.s.world.entries.find(x=>x.id===key)
   if(!entry)return
   this.setData({note:{date:entry.date,time:entry.time,text:entry.text,object:entry.object},boats:this.data.boats.map(b=>b.id===key?{...b,read:true}:b),poem:''})
 },
 fold(){this.setData({note:null})},
 writeLetter(){this.writeTo(this.data.note.object)},
 firstLetter(){this.leave();this.writeHome()},
 writeHome(){this.close();this.goHome();this.setData({focus:true})},
 letterDay(){
   const date=this.data.note.date
   this.leave()
   this.calendar(date)
 },
 riverSound(){
   if(!this.data.music.enabled||!wx.createWebAudioContext)return
   try{
     const ctx=this.ctx=wx.createWebAudioContext()
     const n=ctx.sampleRate*6,b=ctx.createBuffer(1,n,ctx.sampleRate),pcm=b.getChannelData(0)
     let a=0
     for(let i=0;i<n;i++){
       a=a*.967+(Math.random()-.5)*.025
       pcm[i]=a*(.68+.22*Math.cos(i*2*Math.PI/n*3)+.1*Math.sin(i*2*Math.PI/n*7))
     }
     const source=ctx.createBufferSource()
     source.buffer=b;source.loop=true;source.connect(ctx.destination);source.start()
     this.source=source
   }catch(_){}
 },
 hush(){
   try{this.source?.stop();this.ctx?.close()}catch(_){}
   this.source=null;this.ctx=null
 },
 leave(){
   this.hush();this.music.wake();this.queue=[];this.setData({note:null,boats:[]});this.close()
 },
 drift(e){
   if(this.data.note)return
   const touch=e.touches?.[0]||e.detail
   const x=100*(touch.clientX??touch.x)/this.data.width,y=100*(touch.clientY??touch.y)/this.data.height
   if(!Number.isFinite(x)||!Number.isFinite(y))return
   const t=Date.now()
   if(t-this.lastWave<180)return
   this.lastWave=t
   const waves=[...this.data.waves.slice(-3),{x,y,t}]
   this.setData({waves})
   this.sing(t,x,y)
 },
 sing(t,x,y){
   try{
     if(this.ctx){
       const c=this.ctx,g=c.createGain(),o=c.createOscillator(),time=c.currentTime
       o.frequency.value=[392,440,523,587,659][Math.floor(Math.random()*5)]
       g.gain.setValueAtTime(.001,time);g.gain.linearRampToValueAtTime(.038,time+.04);g.gain.exponentialRampToValueAtTime(.0001,time+1.4)
       o.connect(g);g.connect(c.destination);o.start();o.stop(time+1.5)
     }
   }catch(_){}
   if(t-this.lastPoem<3700)return
   this.lastPoem=t
   const poems=['小鸭一划，月亮退了半步。','蝴蝶歇脚，河流长出翅膀。','荷花合上，留下半盏晚风。','鱼尾一摆，星星散了。','你一唱，蛙声就停了。']
   const index=Math.floor(Math.random()*poems.length)
   const discovery=Math.random()<.28
   this.setData({poem:discovery?poems[index]:'',visitors:[{x:x>50?x-15:x+15,y:y>50?y-7:y+7,icon:index,t}]})
   const day=today(),ids=this.s.days[day]?.poems||[]
   if(discovery&&!ids.includes(poems[index]))this.store(I.patch(this.s,day,{poems:[...ids,poems[index]]}))
 }
})

