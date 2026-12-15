const M=require('../../lib/world')
const G=require('../../lib/planet')
const J=require('../../lib/journal')
const legacy=require('../../lib/storage')
const weather=[{id:'sun',title:'晴'},{id:'cloud',title:'阴'},{id:'rain',title:'雨'}]
const kinds=Object.keys(M.names).map(id=>({id,title:M.names[id]}))
const titles={light:'窗台亮了',record:'多了一张唱片',carry:'已经夹好纸条',path:'草坡小路接通了'}
function id(e){return e.currentTarget.dataset.id}
function summary(e,o){return e.flag==='milestone'?'「'+o.name+'」到了一个新阶段':e.flag==='done'&&o.kind==='score'?'琴谱翻开了':e.flag==='done'?'「'+o.name+'」变了一个样子':o.logs.length===1?'多了'+(o.kind==='score'?'一本':'一件')+'「'+o.name+'」':'「'+o.name+'」多了一条记录'}
Page({
  data:{top:32,panel:'',decorating:false,text:'',status:'',feedback:'',active:null,draftStatus:'',target:'',targetName:'',kind:'stone',picking:false,did:false,milestone:false,
    objects:[],all:[],today:[],carry:null,routes:[],choice:null,choiceText:'',reviewAll:false,proof:'',headline:'',weather,weatherNow:'sun',kinds,props:[{id:'lamp',title:'台灯'},{id:'radio',title:'收音机'}],prop:'lamp',
    cameraReady:false,editing:'',isDemo:false,readError:false,stamp:'',nameDraft:'',moveId:'',reducing:false,choiceLogs:[]},
  onLoad(){
    let top=32
    try{const menu=wx.getMenuButtonBoundingClientRect();if(menu.top>0)top=menu.top+menu.height+10}catch(_){}
    this.setData({top})
    try{this.book=M.open(wx,legacy)}catch(_){this.book=M.empty();this.setData({readError:true,feedback:'读不到原存档，已暂停写入。'})}
    this.view=this.book.view.slice()
    try{
      const reduce=wx.getStorageSync('sp.world.reduce')
      this.setData({reducing:reduce===''?!!(wx.getAppBaseInfo&&wx.getAppBaseInfo().reduceMotionEnabled):reduce===true})
      const d=wx.getStorageSync(M.DRAFT)
      if(d&&typeof d.text==='string'&&d.text)this.setData({text:d.text,draftStatus:'草稿已保留',target:this.book.objects.some(o=>o.id===d.target)?d.target:'',targetName:this.book.objects.find(o=>o.id===d.target)?.name||''})
      else if(!wx.getStorageSync(M.KEY)){const old=legacy.draft(wx);if(old.text)this.setData({text:old.text,draftStatus:'已保留旧版草稿'})}
    }catch(_){}
    this.update()
  },
  onReady(){this.mountWorld()},
  mountWorld(){
    if(this.data.panel)return
    const generation=this.worldGeneration||0
    try{
      wx.createSelectorQuery().select('#world').fields({node:true,size:true,rect:true}).exec(([r])=>{
        if(this.data.panel||generation!==(this.worldGeneration||0)||!r||!r.node||!r.width||!r.height)return
        try{
          const scale=Math.min(2,wx.getWindowInfo?wx.getWindowInfo().pixelRatio:1)||1
          this.canvas=r.node;this.rect=r;this.minTap=22*G.W/r.width;this.rectScroll=this.scroll||0;this.ctx=r.node.getContext('2d')
          this.canvas.width=Math.round(r.width*scale);this.canvas.height=Math.round(r.height*scale)
          this.ctx.scale(this.canvas.width/G.W,this.canvas.height/G.H)
          this.paint()
          this.setData({cameraReady:true})
        }catch(_){this.ctx=null}
      })
    }catch(_){}
  },
  panelTo(patch){
    const was=!!this.data.panel, now=!!patch.panel, changed=patch.panel!==this.data.panel
    if(was!==now){
      this.worldGeneration=(this.worldGeneration||0)+1
      this.ctx=null;this.rect=null;this.dots=[];this.drag=null
      patch={...patch,cameraReady:false}
    }
    this.setData(patch,()=>{
      if(changed&&wx.pageScrollTo)wx.pageScrollTo({scrollTop:0,duration:0})
      if(was&&!now){if(wx.nextTick)wx.nextTick(()=>this.mountWorld());else this.mountWorld()}
    })
  },
  onPageScroll({scrollTop}){this.scroll=scrollTop},
  onShow(){if(this.book){this.update();if(this.data.panel==='today')this.review()}},
  onHide(){if(this.spin){clearTimeout(this.spin);this.spin=null;this.paint()}},
  onUnload(){clearTimeout(this.spin)},
  current(){return this.sample||(this.decorDraft?{...this.book,...this.decorDraft}:this.book)},
  update(){
    const w=this.current(), objects=M.state(w), now=new Date(), key=J.dateKey(now)
    this.objects=objects
    const byId=new Map(objects.map(o=>[o.id,o.name]))
    this.setData({objects,all:w.entries.map(e=>({...e,objectName:byId.get(e.object)||''})),carry:this.sample?null:M.carry(w,key),weatherNow:w.weather,prop:w.prop,stamp:key.replace(/-/g,'.'),isDemo:!!this.sample})
    this.paint()
  },
  paint(){if(this.ctx){try{this.dots=G.frame(this.ctx,this.current(),this.view,this.objects||[],this.flash)}catch(_){this.ctx=null;this.setData({cameraReady:false})}}},
  commit(next,fail='保存失败，原来的存档还在。'){
    if(this.data.readError||this.sample){this.setData({status:'目前不能写入。'});return false}
    try{this.book=M.write(wx,next)}catch(err){this.setData({status:err.message==='LIMIT'?'本地容量快满了。请先备份，腾出存档空间后再试。':fail});return false}
    this.update()
    return true
  },
  draft(){
    if(this.data.editing||this.sample||this.data.readError)return
    try{
      wx.setStorageSync(M.DRAFT,{text:this.data.text,target:this.data.target})
      this.setData({draftStatus:this.data.text?'草稿已保留':''})
    }catch(_){this.setData({draftStatus:'草稿未能留在本机，请先别关闭。'})}
  },
  openWrite(){
    if(this.sample||this.data.readError)return
    this.panelTo({panel:'write',status:'',editing:'',picking:false,did:false,milestone:false,kind:'stone',nameDraft:''})
  },
  attachWrite(){
    if(this.sample||!this.data.active)return
    const o=this.data.active
    if(this.data.text&&this.data.target!==o.id){
      wx.showModal({title:'把草稿放到「'+o.name+'」？',content:'草稿里的文字会保留。',success:r=>{if(r.confirm)this.startTarget(o)}})
    }else this.startTarget(o)
  },
  startTarget(o){this.openWrite();this.setData({target:o.id,targetName:o.name});this.draft()},
  type(e){this.setData({text:e.detail.value});this.draft()},
  name(e){this.setData({nameDraft:e.detail.value})},
  renameKind(e){this.setData({kind:id(e)})},
  togglePick(){this.setData({picking:!this.data.picking})},
  selectTarget(e){const o=this.objects.find(x=>x.id===id(e));this.setData({target:o?.id||'',targetName:o?.name||'',picking:false});this.draft()},
  done(){this.setData({did:!this.data.did,milestone:false})},
  milestone(){this.setData({milestone:!this.data.milestone})},
  save(){
    const d=this.data
    if(this.busy)return
    if(!d.text.trim()){this.setData({status:'先写一句，再保存。'});return}
    this.busy=true;this.setData({status:'正在保存…'})
    try{
      const already=new Set(this.book.entries.map(e=>e.id))
      const w=d.editing?M.edit(this.book,d.editing,{text:d.text}):M.add({...this.book,view:this.view},{text:d.text,object:d.target,name:d.nameDraft.trim(),kind:d.kind,flag:d.milestone?'milestone':d.did?'done':'note'})
      if(!this.commit(w,'保存失败，文字还在。'))return
      const saved=d.editing?this.book.entries.find(x=>x.id===d.editing):this.book.entries.find(x=>!already.has(x.id))
      const o=this.objects.find(x=>x.id===saved.object)
      if(!d.editing){try{wx.setStorageSync(M.DRAFT,{text:'',target:''});}catch(_){}}
      const suspended=this.suspendedDraft;this.suspendedDraft=null
      this.panelTo({panel:'',text:suspended?.text||'',target:suspended?.target||'',targetName:suspended?.targetName||'',status:'',editing:'',draftStatus:suspended?.draftStatus||'',
        feedback:d.editing?'已更新原话':'已保存 · '+summary(saved,o)})
      if(!d.editing)this.reveal(o.id)
    }catch(_){this.setData({status:'保存失败，文字还在。'})}finally{this.busy=false}
  },
  close(){
    const d=this.suspendedDraft
    this.suspendedDraft=null
    this.panelTo({panel:'',status:'',editing:'',choice:null,...(d||{})})
  },
  reveal(object,at=object){
    this.flash=object
    const [a,b]=G.position(at), start=this.view.slice(), target=-b, delta=Math.atan2(Math.sin(target-start[0]),Math.cos(target-start[0]))
    const ts=Date.now()
    clearTimeout(this.spin)
    const finish=()=>{
      this.spin=null
      if(!this.sample&&!this.data.readError){
        try{this.book=M.write(wx,{...this.book,view:this.view})}catch(_){}
      }
    }
    if(this.data.reducing){this.view=[target,a*.55];this.paint();finish();return}
    const tick=()=>{
      const t=Math.min(1,(Date.now()-ts)/310), s=1-(1-t)**3
      this.view=[start[0]+delta*s,start[1]+(a*.55-start[1])*s];this.paint()
      if(t<1)this.spin=setTimeout(tick,32);else finish()
    };tick()
  },
  touchStart(e){
    if(this.data.panel||!e.touches.length)return
    clearTimeout(this.spin);this.spin=null
    const t=e.touches[0];this.drag={x:t.clientX,y:t.clientY,moved:false}
  },
  touchMove(e){
    if(!this.drag||!e.touches.length)return
    const t=e.touches[0], dx=t.clientX-this.drag.x,dy=t.clientY-this.drag.y
    if(!this.drag.moved&&Math.hypot(dx,dy)<5)return
    this.drag={x:t.clientX,y:t.clientY,moved:true}
    this.view=[(this.view[0]+dx*.012)%(2*Math.PI),Math.max(-1.28,Math.min(1.28,this.view[1]+dy*.012))]
    this.flash=null;this.paint()
  },
  touchEnd(e){
    if(!this.drag)return
    const moved=this.drag.moved;this.drag=null
    if(moved){if(!this.sample&&!this.data.readError&&!this.decorDraft)try{this.book=M.write(wx,{...this.book,view:this.view})}catch(_){};return}
    const t=e.changedTouches[0], r=this.rect
    if(!t||!r)return
    const x=(t.clientX-r.left)*G.W/r.width,y=(t.clientY-r.top+(this.scroll||0)-(this.rectScroll||0))*G.H/r.height
    const dot=[...(this.dots||[])].reverse().filter(p=>Math.hypot(p.x-x,p.y-y)<Math.max(this.minTap||26,p.r)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]
    if(this.decorDraft)return
    if(dot?.id==='prop')this.arrange()
    else if(dot?.id==='light'||dot?.id==='path')this.panelTo({panel:'choiceObject',headline:dot.id==='light'?'窗灯':'草坡小路',choiceLogs:[],choiceText:'这里的变化来自你亲手确认的进展。'})
    else if(dot?.id?.endsWith('-choice'))this.openChoiceObject(dot.id.slice(0,-7))
    else if(dot)this.showObject(dot.id)
  },
  cancelTouch(){this.drag=null},
  oClick(e){this.showObject(id(e))},
  showObject(object){
    const o=this.objects.find(x=>x.id===object)
    if(!o)return
    this.panelTo({panel:'object',active:{...o,sub:o.stage?(o.kind==='score'?'琴谱已翻开':'有了新样子'):'原话都在这里'}})
  },
  openChoiceObject(proof){
    const w=this.current(),c=w.choices.find(x=>x.proof===proof)
    if(!c)return
    const entries=c.sources.map(k=>w.entries.find(e=>e.id===k)).filter(Boolean)
    this.panelTo({panel:'choiceObject',headline:c.kind==='record'?'唱片':'明天的纸条',choiceText:c.text,choiceLogs:entries})
  },
  history(){this.panelTo({panel:'all',status:''})},
  review(){
    const w=this.current(), today=this.sample?w.entries:w.entries.filter(x=>x.date===J.dateKey(new Date()))
    const latest=today[0], o=latest&&this.objects.find(x=>x.id===latest.object)
    const proof=today.find(e=>M.routes(w,e).length)
    this.panelTo({panel:'today',today,headline:latest?summary(latest,o):'今天还没记录',reviewAll:false,proof:proof?.id||'',routes:M.routes(w,proof),choice:null,status:''})
  },
  expand(){this.setData({reviewAll:!this.data.reviewAll})},
  offer(e){this.setData({choice:this.data.routes.find(x=>x.id===id(e))||null,choiceText:'',status:''})},
  chooseText(e){this.setData({choiceText:e.detail.value})},
  applyChoice(){
    const d=this.data
    if(!d.choice||this.sample)return
    if(d.choice.id==='carry'&&!d.choiceText.trim()){this.setData({status:'先写一句想接着做的事。'});return}
    try{if(this.commit(M.choose(this.book,d.proof,d.choice.id,d.choiceText))){this.panelTo({panel:'',choice:null,feedback:titles[d.choice.id],status:''});const e=this.book.entries.find(x=>x.id===d.proof);const anchor=d.choice.id==='light'||d.choice.id==='path'?d.choice.id:e.id+'-choice';this.reveal(anchor,d.choice.id==='light'||d.choice.id==='path'?anchor:e.object+'-choice')}}catch(_){this.setData({status:'还没保存这个选择。'})}
  },
  skip(){
    if(this.data.proof&&!this.sample){try{if(!this.commit(M.choose(this.book,this.data.proof,'skip')))return}catch(_){return}}
    this.close()
  },
  record(e){
    const row=this.current().entries.find(x=>x.id===id(e))
    if(row)this.panelTo({panel:'record',row,status:''})
  },
  edit(){
    if(this.sample)return
    const d=this.data
    this.suspendedDraft={text:d.text,target:d.target,targetName:d.targetName,draftStatus:d.draftStatus}
    this.panelTo({panel:'write',text:d.row.text,target:'',targetName:'',editing:d.row.id,picking:false,status:'',draftStatus:''})
  },
  move(){this.panelTo({panel:'move',moveId:this.data.row.id,status:''})},
  moveTo(e){
    if(this.sample)return
    try{
      if(this.commit(M.edit(this.book,this.data.moveId,{object:id(e)}))){this.showObject(id(e));this.setData({feedback:'已换到选中的物件'})}
    }catch(_){this.setData({status:'没能换物件。'})}
  },
  delete(){
    if(this.sample)return
    const key=this.data.row.id
    wx.showModal({title:'删除这条记录？',content:'原话和只依赖它的世界变化会一起消失。已导出的备份不受影响。',confirmText:'删除',confirmColor:'#ad3535',success:r=>{
      if(r.confirm&&this.commit(M.remove(this.book,key))){this.close();this.setData({feedback:'已删除'})}
    }})
  },
  continue(){const o=this.objects.find(x=>x.id===this.data.carry?.object);if(o)this.startTarget(o)},
  finishCarry(){
    const c=this.data.carry
    if(!c)return
    const next=c.legacy?M.edit(this.book,c.id,{done:true}):{...this.book,choices:this.book.choices.map(x=>x.proof===c.id?{...x,finished:true}:x)}
    if(this.commit(next))this.setData({feedback:'已收好这张纸条'})
  },
  arrange(){
    if(this.sample||this.data.readError||this.decorDraft)return
    clearTimeout(this.spin);this.spin=null;this.flash=null
    this.decorView=this.view.slice()
    this.decorDraft={prop:this.book.prop,weather:this.book.weather}
    const [,b]=G.position('prop')
    this.view=[-b,.12]
    this.setData({decorating:true,status:'',prop:this.book.prop,weatherNow:this.book.weather},()=>{
      // The planet stays mounted. Re-measure after the header compacts for phone layouts.
      if(wx.pageScrollTo)wx.pageScrollTo({scrollTop:0,duration:0})
      this.mountWorld()
    })
    this.paint()
  },
  place(e){
    const prop=id(e)
    if(!this.decorDraft||!M.props.includes(prop))return
    this.decorDraft={...this.decorDraft,prop}
    this.flash='prop';this.setData({prop,status:''});this.paint()
  },
  setWeather(e){
    const weather=id(e)
    if(!this.decorDraft||!M.skies.includes(weather))return
    this.decorDraft={...this.decorDraft,weather}
    this.setData({weatherNow:weather,status:''});this.paint()
  },
  endDecor(saved){
    this.decorDraft=null;this.flash=null
    if(!saved)this.view=this.decorView.slice()
    this.decorView=null
    this.setData({decorating:false,status:'',...(saved?{feedback:'布置已保存'}:{})},()=>this.mountWorld())
    this.update()
  },
  cancelDecor(){if(this.decorDraft)this.endDecor(false)},
  saveDecor(){
    if(!this.decorDraft)return
    if(this.commit({...this.book,...this.decorDraft,view:this.view},'没能保存布置。再试一次，或取消。'))this.endDecor(true)
  },
  menu(){this.panelTo({panel:'menu',status:''})},
  reducing(){try{wx.setStorageSync('sp.world.reduce',!this.data.reducing);this.setData({reducing:!this.data.reducing})}catch(_){this.setData({status:'没能保存设置。'})}},
  demo(){if(this.sample)return;this.sample=M.demo();this.view=this.sample.view.slice();this.update();this.panelTo({panel:'',feedback:'示例 · 不计入你的记录'});this.reveal(this.sample.objects[0].id)},
  endDemo(){clearTimeout(this.spin);this.spin=null;this.sample=null;this.flash=null;this.view=this.book.view.slice();this.update();this.panelTo({panel:'',feedback:''})},
  export(){
    wx.showModal({title:'导出明文备份？',content:'文件包含你的原话。请只保存到自己能访问的地方。',confirmText:'导出',success:r=>{
      if(!r.confirm)return
      try{
        const data=M.serialize({...this.book,view:this.sample?this.book.view:this.view}), fs=wx.getFileSystemManager(), fileName='save-point-'+J.dateKey(new Date())+'.json',filePath=wx.env.USER_DATA_PATH+'/'+fileName
        fs.writeFile({filePath,data,encoding:'utf8',success:()=>wx.shareFileMessage({fileName,filePath,fail:()=>this.setData({status:'未发送备份。'}),complete:()=>fs.unlink({filePath,fail:()=>{}})}),fail:()=>this.setData({status:'没有生成备份。'})})
      }catch(_){this.setData({status:'没有生成备份。'})}
    }})
  },
  import(){
    if(this.data.readError||this.sample)return
    const fail=()=>this.setData({status:'导入失败，原来的存档未改动。'})
    wx.chooseMessageFile({count:1,type:'file',extension:['json'],success:({tempFiles:[f]})=>{
      if(!f||f.size>4*1024*1024){fail();return}
      wx.getFileSystemManager().readFile({filePath:f.path,encoding:'utf8',success:({data})=>{
        let raw,result
        try{raw=JSON.parse(data);result=M.restore(this.book,raw)}catch(_){fail();return}
        if(!result.count){this.setData({status:'没有需要加入的新记录。'});return}
        wx.showModal({title:'加入 '+result.count+' 条存档？',content:'保留本机记录；不会覆盖同一条原话。',confirmText:'导入',success:r=>{
          if(!r.confirm)return
          try{const merged=M.restore(this.book,raw);if(this.commit(merged.book)){this.view=this.book.view.slice();this.paint();this.setData({status:'已导入 '+merged.count+' 条存档。'})}}catch(_){fail()}
        }})
      },fail})
    }})
  }
})
