'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const DATA=process.env.SAVE_POINT_NOTION_SOURCE||''
const DB=process.env.SAVE_POINT_NOTION_DB||'https://www.notion.so/'
const VAULT=path.resolve(process.env.SAVE_POINT_VAULT||path.join(__dirname,'..','vault'))
const areas=['身心','日常','关系','学识','事业与自主','创作与审美','自我观察']
const fingerprint=x=>crypto.createHash('sha256').update(x).digest('hex')
function check(ok,msg='联动包内容异常，请从小程序重新导出。'){if(!ok)throw Error(msg)}
const day=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
const str=(s,n)=>typeof s==='string'&&s.length<=n&&!s.includes('\0')
function validate(p){
 check(p?.format==='SAVE POINT Link 1','请选择「导出联动包」生成的 txt。旧版 Markdown 和本机备份不能用于联动。')
 check(Number.isSafeInteger(p.createdAt)&&p.createdAt>0&&Array.isArray(p.notion)&&Array.isArray(p.ideas))
 check(p.notion.length+p.ideas.length>0,'没有可归档的内容。')
 const dates=new Set(),ids=new Set()
 for(const d of p.notion){
  check(day(d.date)&&!dates.has(d.date)&&str(d.text,1000000)&&d.text.trim())
  dates.add(d.date)
 }
 for(const e of p.ideas){
  check(str(e.id,64)&&/^[0-9a-z-]+$/.test(e.id)&&!ids.has(e.id)&&day(e.date)&&str(e.time,5)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time))
  check(str(e.topic,32)&&Array.isArray(e.areas)&&e.areas.every(a=>areas.includes(a)))
  check(Array.isArray(e.versions)&&e.versions.length)
  for(const v of e.versions)check(day(v.date)&&['view','why','except','use'].every(k=>str(v[k],500))&&v.view.trim())
  ids.add(e.id)
 }
 return p
}
function read(file){
 check(fs.statSync(file).size<10000000,'文件过大，请按周分批导出。')
 let p
 try{p=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))}catch{throw Error('无法解析，请选择完整的联动包。')}
 return validate(p)
}
function escapeMD(s){
 return s.replace(/\r/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([\\\[\]#!|*_\x60{}~$^])/g,'\\$1').replace(/\n/g,'\n> ')
}
function note(e,url){
 const sections=[['view','我的判断'],['why','依据'],['except','例外'],['use','可以用在哪']]
 const versions=e.versions.slice().reverse().map((v,i)=>'## '+v.date+' · 第 '+(e.versions.length-i)+' 版\n\n'+sections.filter(([k])=>v[k]).map(([k,t])=>'**'+t+'**\n\n> '+escapeMD(v[k])).join('\n\n'))
 const title=(e.topic||e.versions.at(-1).view).split(/\r?\n/)[0].trim()
 return '# '+escapeMD(Array.from(title).slice(0,42).join('')||'我的想法')+'\n\n[[知识库]]　'+e.areas.map(a=>'[['+a+']]').join('　')+
  '\n\n来源　'+e.date+' '+e.time+'　['+(url?'当天的 Notion 日记':'Notion 日记本')+']('+(url||DB)+')\n\n'+versions.join('\n\n')+'\n'
}
function child(root,sub){
 const dir=path.join(root,sub)
 if(!fs.existsSync(dir))fs.mkdirSync(dir)
 const stat=fs.lstatSync(dir)
 check(stat.isDirectory()&&!stat.isSymbolicLink(),'目标目录异常，请检查 '+sub)
 return dir
}
function existing(f){
 try{const st=fs.lstatSync(f);check(st.isFile()&&!st.isSymbolicLink(),'目标文件异常。');return fs.readFileSync(f,'utf8')}
 catch(e){if(e.code==='ENOENT')return null;throw e}
}
function atomic(f,data,before){
 const tmp=f+'.'+crypto.randomUUID()+'.tmp'
 fs.writeFileSync(tmp,data,{flag:'wx',mode:0o600})
 try{check(existing(f)===before,'写入期间文件已变动，请重试。');fs.renameSync(tmp,f)}
 finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
function putIdea(root,e,stamp,url){
 const dir=child(root,'想法'),f=path.join(dir,'想法-'+e.id+'.md')
 const old=existing(f),body=note(e,url),digest=fingerprint(body)
 const content='<!-- SAVE POINT '+stamp+' '+digest+' -->\n'+body+'<!-- END SAVE POINT -->'
 let tail='\n\n## 我的续写\n\n'
 if(old!==null){
  const m=old.match(/^<!-- SAVE POINT (\d+) ([0-9a-f]{64}) -->\r?\n([\s\S]*?)<!-- END SAVE POINT -->([\s\S]*)$/)
  if(!m||fingerprint(m[3].replace(/\r\n/g,'\n'))!==m[2]){
   const file=path.join(child(root,'待核对'),'想法-'+e.id+'-'+digest.slice(0,12)+'.md')
   if(existing(file)===null)fs.writeFileSync(file,content+tail,{flag:'wx'})
   return '原文有手改，另存到待核对'
  }
  if(+m[1]>stamp)return '跳过较旧版本'
  if(m[2]===digest)return '相同，已跳过'
  tail=m[4]
 }
 atomic(f,content+tail,old)
 return old===null?'新建':'更新'
}
function client(token){
 check(/^[a-f0-9]{32}$/i.test(DATA.replaceAll('-',''))&&/^[0-9a-f-]{32,36}$/i.test(DATA),'请设置 SAVE_POINT_NOTION_SOURCE。')
 check(token&&/^[\x21-\x7e]+$/.test(token),'缺少 Notion 授权。')
 let last=0
 return async function request(method,route,obj){
  for(let i=0;i<3;i++){
   await new Promise(r=>setTimeout(r,Math.max(0,350+last-Date.now())));last=Date.now()
   const res=await fetch('https://api.notion.com/v1/'+route,{method,redirect:'error',signal:AbortSignal.timeout(25000),
    headers:{Authorization:'Bearer '+token,'Notion-Version':'2025-09-03','Content-Type':'application/json'},
    body:obj?JSON.stringify(obj):undefined})
   if(res.status===429){await new Promise(r=>setTimeout(r,1000*(Number(res.headers.get('retry-after'))||3)));continue}
   if(!res.ok)throw Error('Notion '+res.status+([401,403,404].includes(res.status)?'，请检查本机令牌和日记本读写权限。':'，保留原包后重试。'))
   return res.json()
  }
  throw Error('Notion 限流，稍后重试。')
 }
}
const title=date=>date+' 的日记', heading=date=>'SAVE POINT · '+date
function rich(d){
 const list=[{type:'text',text:{content:heading(d.date)},annotations:{bold:true}}]
 const letters=Array.from('\n'+d.text)
 for(let i=0;i<letters.length;i+=900)list.push({type:'text',text:{content:letters.slice(i,i+900).join('')}})
 check(list.length<=100,'这天原文过长，请关闭日记原文后再试。')
 return list
}
const pageURL=id=>{check(/^[a-f0-9-]{32,36}$/i.test(id));return 'https://app.notion.com/p/'+id.replaceAll('-','')}
async function sendDay(api,d,stamp,last){
 const name=title(d.date),text=heading(d.date)+'\n'+d.text,digest=fingerprint(text)
 if(last&&last.stamp>stamp)return {...last,result:'跳过较旧版本'}
 const paragraph={rich_text:rich(d)},children=[{object:'block',type:'paragraph',paragraph}]
 const r=await api('POST','data_sources/'+DATA+'/query',{filter:{property:'名称',title:{equals:name}},page_size:2})
 check(!r.has_more&&r.results.length<2,'同一天有多个同名页面，请先核对。')
 const page=r.results[0]
 const info={stamp,digest}
 if(!page){
  check(!last,'原日记已改名或移走，请先核对。')
  const created=await api('POST','pages',{parent:{type:'data_source_id',data_source_id:DATA},properties:{'名称':{title:[{type:'text',text:{content:name}}]}},children})
  return {...info,url:pageURL(created.id),result:'新建'}
 }
 info.url=pageURL(page.id)
 check(!last||last.url===info.url,'同名日记已更换，请先核对。')
 let cursor,match
 do{
  const list=await api('GET','blocks/'+page.id+'/children?page_size=100'+(cursor?'&start_cursor='+encodeURIComponent(cursor):''))
  for(const b of list.results){
   const parts=b[b.type]?.rich_text
   if(!parts)continue
   const raw=parts.map(t=>t.plain_text??t.text?.content??'').join('')
   if(raw.split('\n')[0].trim()!==heading(d.date))continue
   check(!match&&b.type==='paragraph','存在多个存档段落或格式有变动，请先核对。')
   match={id:b.id,raw,parts}
  }
  cursor=list.has_more?list.next_cursor:null
 }while(cursor)
 if(!match){
  check(!last,'原存档段落已移走，请先核对。')
  await api('PATCH','blocks/'+page.id+'/children',{children})
  return {...info,result:'追加'}
 }
 if(match.raw===text)return {...info,result:'相同，已跳过'}
 check(last&&last.digest===fingerprint(match.raw)&&match.parts.every(x=>x.type==='text'&&!x.href&&!x.text?.link),'已有内容被手改或未在本机登记，保留原段落。')
 await api('PATCH','blocks/'+match.id,{paragraph})
 return {...info,result:'更新'}
}
async function archive(p,root,api,log=console.log,receipts={}){
 validate(p)
 check(fs.existsSync(path.join(root,'00 从这里开始.md')),'未找到「SAVE_POINT_VAULT 指向的仓库」。')
 const dir=child(root,'.save-point'),lock=path.join(dir,'busy')
 try{fs.mkdirSync(lock)}catch{throw Error('正在归档。如曾异常退出，请确认没有任务后移除 .save-point/busy 空目录。')}
 let errors=0
 try{
  const f=path.join(dir,'pages.json')
  let before=existing(f),state=JSON.parse(before||'{}')
  if(api)for(const d of p.notion){
   try{
    const {result,...record}=await sendDay(api,d,p.createdAt,state[d.date])
    const now=JSON.stringify({...state,[d.date]:record})
    atomic(f,now,before);state[d.date]=record;before=now
    log('Notion '+d.date+'　'+result)
   }catch(e){errors++;log('Notion '+d.date+'　'+e.message);if(/401|403|404|fetch failed|timeout/i.test(e.message)){log('其余日记暂停，请保留原包重试。');break}}
  }
  else if(Object.keys(receipts).length){
   for(const d of p.notion){
    if(!receipts[d.date])continue
    const url=pageURL(receipts[d.date])
    const last=state[d.date]
    check(!last||last.url===url,'日期与已有回执冲突。')
    if(!last||last.stamp<=p.createdAt)state[d.date]={url,stamp:p.createdAt,digest:fingerprint(heading(d.date)+'\n'+d.text)}
   }
   atomic(f,JSON.stringify(state),before)
   log('已登记核实过的 Notion 页面。')
  }else if(p.notion.length)log('Notion 未写入，共 '+p.notion.length+' 天。请保留原包。')
  for(const e of p.ideas){
   try{
    const url=state[e.date]?.url
    if(url)check(/^https:\/\/app\.notion\.com\/p\/[a-f0-9]{32}$/i.test(url))
    const result=putIdea(root,e,p.createdAt,url)
    if(result.includes('待核对'))errors++
    log('Obsidian '+e.date+'　'+result)
   }catch(err){errors++;log('Obsidian '+e.date+'　'+err.message)}
  }
 }finally{fs.rmdirSync(lock)}
 return errors
}
module.exports={read,validate,archive,sendDay,putIdea,rich,note,VAULT,DATA}
if(require.main===module)(async()=>{
 const [mode,file]=process.argv.slice(2),p=read(file)
 if(mode==='--summary')return console.log(JSON.stringify({days:p.notion.length,ideas:p.ideas.length,dates:p.notion.map(d=>d.date)}))
 check(['--local','--sync','--receipts'].includes(mode),'请用「归档」启动。')
 const api=mode==='--sync'&&p.notion.length?client(process.env.SAVE_POINT_NOTION_TOKEN):null
 delete process.env.SAVE_POINT_NOTION_TOKEN
 const receipts=mode==='--receipts'?JSON.parse(fs.readFileSync(process.argv[4],'utf8').replace(/^\uFEFF/,'')):{}
 if(await archive(p,VAULT,api,console.log,receipts))process.exitCode=2
})().catch(e=>{console.error(e.message);process.exitCode=1})
