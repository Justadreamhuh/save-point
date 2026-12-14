const J=require('../../lib/journal')
const S=require('../../lib/storage')
const notice=title=>wx.showToast({title,icon:'none',duration:2300})
const confirm=(title,content,confirmText,accept,red=false)=>wx.showModal({
  title,content,confirmText,confirmColor:red?'#A53523':'#143BD0',
  success:r=>{if (r.confirm) accept()}
})
const idOf=e=>e.currentTarget.dataset.id
const BATCH=24
const blank={text:'',step:''}
Page({
  data:{
    top:44,navHeight:42,mode:'write',editing:false,
    text:'',step:'',stepOpen:false,canSave:false,draftWarning:false,
    saved:null,query:'',filter:'all',selected:'',blocked:false,
    tabs:[{id:'write',name:'记录'},{id:'week',name:'回放'},{id:'archive',name:'存档'}],
    filters:[{id:'all',name:'全部'},{id:'star',name:'收藏'},{id:'step',name:'待继续'}],
    ...J.project(J.EMPTY(),new Date())
  },
  onLoad(){
    try {
      const capsule=wx.getMenuButtonBoundingClientRect()
      if (capsule && capsule.height>0) this.setData({top:capsule.top,navHeight:capsule.height})
    } catch (_) {}
    this.init()
  },
  init(){
    this._book=null
    try {
      this._book=S.load(wx)
      const d=S.draft(wx)
      this.setData({...d,stepOpen:!!d.step,canSave:!!d.text.trim(),blocked:false})
      this.render()
    } catch (_) { this.setData({blocked:true}) }
  },
  onShow(){ if(this._book && !this.data.blocked) this.render() },
  onHide(){ this.persistDraft(); this.setData({editing:false}) },
  onUnload(){ this.persistDraft() },
  onReachBottom(){ this.more() },
  render(patch={},more=false) {
    if (!this._book) return
    const view={...this.data,...patch}
    const p=J.project(this._book,new Date(),view)
    const limit=more?(this._limit||BATCH)+BATCH:BATCH
    this._limit=limit
    const list=view.mode==='week'?p.week:view.mode==='archive'?p.results:p.today
    const rows=list.slice(0,limit).map((e,i)=>({...e,
      heading: (!i||e.date!==list[i-1].date) && view.mode!=='write' ? e.date.replace(/-/g,'.'):''
    }))
    const activeStep=p.steps.find(e=>e.date<p.key)||null
    const {today,week,results,steps,...rest}=p
    const entry=view.saved?this._book.entries.find(e=>e.id===view.saved.id):null
    this.setData({...rest,activeStep,...patch,saved:entry||null,rows,count:list.length,hasMore:rows.length<list.length,
      remaining:p.steps.length,todayCount:p.today.length,selected:p.days.some(d=>d.date===view.selected)?view.selected:''})
  },
  more(){ if(this.data.hasMore) this.render({},true) },
  go(e){
    this.persistDraft()
    const mode=typeof e==='string'?e:idOf(e)
    this.render({mode,saved:null,editing:false,selected:'',query:'',filter:'all'})
    wx.pageScrollTo({scrollTop:0,duration:0})
  },
  focus(){ this.setData({editing:true}) },
  blur(){ this.setData({editing:false}); this.persistDraft() },
  persistDraft(){
    clearTimeout(this._delay)
    if(!this._book||this.data.blocked) return
    try {
      S.draft(wx,{text:this.data.text,step:this.data.step})
      if(this.data.draftWarning) this.setData({draftWarning:false})
    } catch (_) { this.setData({draftWarning:true}) }
  },
  input(e){
    const {field}=e.currentTarget.dataset
    if(!['text','step'].includes(field)) return
    const value=e.detail.value
    this.setData({[field]:value,...(field==='text'?{canSave:!!value.trim()}:{})})
    clearTimeout(this._delay)
    this._delay=setTimeout(()=>this.persistDraft(),320)
  },
  toggleStep(){ this.setData({stepOpen:!this.data.stepOpen}) },
  commit(next,patch={}){
    if(this.data.blocked) return false
    try { S.write(wx,next) }
    catch(err) {
      notice(err.message==='LIMIT'?'本地存档已满，请先备份整理':'写入失败，内容仍保留')
      return false
    }
    this._book=next
    this.render(patch)
    return true
  },
  save(){
    if(!this.data.canSave || this._saving || this.data.blocked) return
    this._saving=true
    try {
      const next=J.create(this._book,this.data.text,this.data.step)
      if(this.commit(next,{...blank,canSave:false,stepOpen:false,saved:next.entries[0],editing:false})){
        this.persistDraft()
        wx.pageScrollTo({scrollTop:0,duration:140})
      }
    } catch (_) { notice("请检查记录长度后重试") } finally { this._saving=false }
  },
  again(){ this.go('write') },
  find(id){ return this._book.entries.find(e=>e.id===id) },
  star(e){
    const id=idOf(e),entry=this.find(id)
    if(entry) this.commit(J.change(this._book,id,{star:!entry.star}))
  },
  done(e){
    const id=idOf(e),entry=this.find(id)
    if (entry && entry.step && this.commit(J.change(this._book,id,{done:!entry.done}))) {
      notice(entry.done?'已恢复这一步':'这一步，完成了')
    }
  },
  editStep(e){ this.edit(idOf(e),'step') },
  edit(id,field){
    const entry=this.find(id)
    if(!entry) return
    const step=field==='step', max=step?80:600
    wx.showModal({title:step?'下一步，越小越好':'修改这一刻',editable:true,
      content:entry[field],placeholderText:step?'如：打开文档，写个标题':'写下一句话',
      confirmText:'保存',confirmColor:'#123CCC',
      success:r=>{
        if (!r.confirm) return
        const value=(r.content||'').trim()
        if (!step&&!value) return notice('记录不能为空')
        if (Array.from(value).length>max) return notice('请控制在 '+max+' 字内')
        if (value===entry[field]) return
        this.commit(J.change(this._book,id,{[field]:value}))
      }
    })
  },
  options(e){
    const id=idOf(e),entry=this.find(id)
    if(!entry) return
    wx.showActionSheet({itemList:['修改记录',entry.step?'修改下一步':'留个下一步','复制这一刻','删除记录'],
      success:({tapIndex:i})=>{
        if(i===0||i===1) this.edit(id,i===0?'text':'step')
        if(i===2) wx.setClipboardData({data:entry.text+(entry.step?'\n下一步：'+entry.step:'')})
        if(i===3) confirm('删除这一刻？','记录和关联的下一步都会删除，无法撤回。','删除',()=>{
          this.commit(J.remove(this._book,id))
        },true)
      }
    })
  },
  selectDay(e){ const d=idOf(e); this.render({selected:this.data.selected===d?'':d}) },
  search(e){ this.render({query:e.detail.value}) },
  clear(){ this.render({query:''}) },
  filter(e){ this.render({filter:idOf(e)}) },
  pending(){ this.go('archive'); this.render({filter:'step'}) },
  tools(){
    wx.showActionSheet({itemList:['导出 JSON 备份','从聊天文件导入','数据与隐私'],success:r=>{
      if(r.tapIndex===0) this.exportBook()
      if(r.tapIndex===1) this.importBook()
      if(r.tapIndex===2) wx.showModal({title:'只在这台设备',showCancel:false,
        content:'所有记录仅存在当前设备的微信小程序缓存，不自动上传或同步。清除缓存、更换设备或删除小程序可能导致丢失。备份是明文文件，请妥善保存；未提交的草稿不包含在内。'})
    }})
  },
  exportBook(){
    if (!this.data.total) return notice('还没有可导出的记录')
    if (typeof wx.shareFileMessage!=='function') return notice('请在新版手机微信中导出')
    confirm('导出明文备份？','将打开微信分享面板。建议只发给自己的文件传输助手。未保存的草稿不包含在内。','继续',()=>{
      const name='save-point-'+J.dateKey(new Date())+'.json'
      const path=wx.env.USER_DATA_PATH+'/'+name
      const fs=wx.getFileSystemManager()
      fs.writeFile({filePath:path,data:J.serialize(this._book),encoding:'utf8',
        success:()=>wx.shareFileMessage({filePath:path,fileName:name,
          fail:e=>{ if(!/cancel/.test(e.errMsg||'')) notice('未能分享，请在手机微信重试') },
          complete:()=>fs.unlink({filePath:path,fail:()=>{}})
        }),fail:()=>notice('无法生成文件，请检查剩余空间')})
    })
  },
  importBook(){
    if(typeof wx.chooseMessageFile!=='function') return notice('请在新版手机微信中导入')
    wx.chooseMessageFile({count:1,type:'file',extension:['json'],success:r=>{
      const file=r.tempFiles[0]
      if(!file||file.size>J.MAX_BYTES) return notice('请选择 3 MB 内的备份')
      wx.getFileSystemManager().readFile({filePath:file.path,encoding:'utf8',
        success:({data})=>{
          try {
            const merged=J.merge(this._book,JSON.parse(data))
            const msg='新增 '+merged.added+' 条，重复 '+merged.skipped+' 条，冲突 '+merged.conflicts+' 条。重复和冲突均保留本机原件。'
            if(!merged.added) return wx.showModal({title:'没有新记录',content:msg,showCancel:false})
            confirm('合并备份？',msg,'合并',()=>{
              if(this.commit(merged.book,{filter:'all',query:''})) notice('已合并 '+merged.added+' 条')
            })
          } catch(_) { notice('备份无效，未修改本机记录') }
        },fail:()=>notice('文件无法读取')})
    },fail:e=>{if(!/cancel/.test(e.errMsg||'')) notice('未能选取文件')}})
  }
})
