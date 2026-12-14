// Pure model shared by the mini program and offline preview.
const J=require('./journal')
const KEY='sp.world.v2', DRAFT='sp.world.draft.v2', FORMAT='save-point/world-v2'
const names={stone:'小石头',ticket:'票根',butterfly:'蝴蝶',score:'琴谱',lamp:'台灯',radio:'收音机'}
const props=['lamp','radio']
const skies=['sun','cloud','rain']
const faces=['点亮窗台','做成一张唱片','夹一张明天的纸条','接通草坡小路']
const empty=()=>({format:FORMAT,objects:[],entries:[],choices:[],weather:'sun',prop:'lamp',view:[.12,.14]})
const ids=x=>typeof x==='string'&&/^[0-9a-z-]{1,64}$/.test(x)
const clean=(x,n)=>{if(typeof x!=='string'||x.length>n)throw Error('INVALID');return x.trim()}
const requireThat=ok=>{if(!ok)throw Error('INVALID')}
function normalize(w){
  requireThat(w&&w.format===FORMAT&&Array.isArray(w.objects)&&Array.isArray(w.entries)&&Array.isArray(w.choices)&&skies.includes(w.weather)&&props.includes(w.prop))
  requireThat(Array.isArray(w.view)&&w.view.length===2&&w.view.every(Number.isFinite))
  const result={...empty(),weather:w.weather,prop:w.prop,view:[w.view[0]%(2*Math.PI),Math.max(-1.28,Math.min(1.28,w.view[1]))]}
  const objects=new Set(), entries=new Map(), proofs=new Set(), rawEntries=new Map(w.entries.map(e=>[e?.id,e]))
  for(const o of w.objects){
    requireThat(ids(o.id)&&!objects.has(o.id)&&Object.prototype.hasOwnProperty.call(names,o.kind))
    const name=clean(o.name,36)
    requireThat(name)
    objects.add(o.id);result.objects.push({id:o.id,kind:o.kind,name})
  }
  for(const e of J.read({format:J.FORMAT,entries:w.entries}).entries){
    const raw=rawEntries.get(e.id)
    requireThat(objects.has(raw.object)&&['note','done','milestone'].includes(raw.flag))
    const record={...e,object:raw.object,flag:raw.flag}
    result.entries.push(record);entries.set(e.id,record)
  }
  const occupied=new Set(result.entries.map(e=>e.object))
  result.objects=result.objects.filter(o=>occupied.has(o.id))
  for(const c of w.choices){
    requireThat(ids(c.proof)&&ids(c.object)&&!proofs.has(c.proof)&&['light','record','carry','path','skip'].includes(c.kind)&&Array.isArray(c.sources))
    proofs.add(c.proof)
    const text=clean(c.text,160), proof=entries.get(c.proof)
    if(!proof||proof.object!==c.object||proof.flag==='note')continue
    if(c.kind==='path'&&proof.flag!=='milestone')continue
    if(c.kind==='record'&&(c.sources.length!==2||c.sources[0]!==c.proof||c.sources[0]===c.sources[1]||c.sources.some(id=>entries.get(id)?.object!==c.object)))continue
    if(c.kind==='carry'&&!text)continue
    result.choices.push({proof:c.proof,object:c.object,kind:c.kind,text,sources:c.kind==='record'?c.sources.slice():[],finished:c.finished===true})
  }
  return result
}
function serialize(w){
  const raw=JSON.stringify(normalize(w))
  if(raw.length>240000||encodeURIComponent(raw).replace(/%[0-9A-F]{2}/g,'_').length>640000)throw Error('LIMIT')
  return raw
}
function migrate(old){
  const w=empty()
  for(const e of old.entries){
    const id=e.id
    w.objects.push({id,kind:'stone',name:'小石头'})
    // Keep legacy explicit next steps and completion; do not award achievements for imported prose.
    w.entries.push({...e,object:id,flag:'note'})
  }
  return normalize(w)
}
function open(wx,legacy){
  const raw=wx.getStorageSync(KEY)
  if(raw===''||raw===undefined)return migrate(legacy.load(wx))
  return normalize(JSON.parse(raw))
}
function write(wx,w){
  const raw=serialize(w)
  wx.setStorageSync(KEY,raw)
  return JSON.parse(raw)
}
function add(w,{text,object='',kind='stone',name='',flag='note'},now=new Date()){
  const e=J.create(J.EMPTY(),text,'',now).entries[0]
  if(object&&!w.objects.some(o=>o.id===object))throw Error('NOT_FOUND')
  if(!object){
    object=e.id
    w={...w,objects:[...w.objects,{id:object,kind,name:name||names[kind]}]}
  }
  return normalize({...w,entries:[{...e,object,flag},...w.entries]})
}
function edit(w,id,patch){
  const originals=new Map(w.entries.map(e=>[e.id,e]))
  const entries=J.change({format:J.FORMAT,entries:w.entries},id,patch).entries.map(e=>{
    const old=originals.get(e.id)
    return {...e,object:e.id===id&&patch.object?patch.object:old.object,flag:old.flag}
  })
  return normalize({...w,entries})
}
const remove=(w,id)=>normalize({...w,entries:w.entries.filter(e=>e.id!==id)})
function state(w){
  const logsByObject=new Map()
  for(const e of w.entries){
    if(!logsByObject.has(e.object))logsByObject.set(e.object,[])
    logsByObject.get(e.object).push(e)
  }
  return w.objects.map(o=>{
    const logs=logsByObject.get(o.id)||[]
    return {...o,logs,stage:logs.some(e=>e.flag==='milestone')?2:logs.some(e=>e.flag==='done')?1:0}
  }).sort((a,b)=>(b.logs[0]?.ts||0)-(a.logs[0]?.ts||0))
}
function routes(w,e){
  if(!e||e.flag==='note'||w.choices.some(c=>c.proof===e.id))return []
  const older=w.entries.find(x=>x.object===e.object&&x.id!==e.id&&x.ts<=e.ts)
  const options=[]
  if(w.prop==='radio'&&older)options.push({id:'record',title:faces[1],detail:'把这两条原话放进一张唱片。',sources:[e.id,older.id]})
  if(w.prop==='lamp'&&!w.choices.some(c=>c.kind==='light'))options.push({id:'light',title:faces[0],detail:'窗边会留一盏暖灯。',sources:[]})
  if(e.flag==='milestone'&&!w.choices.some(c=>c.kind==='path'))options.push({id:'path',title:faces[3],detail:'工作室旁会多一段可以找到的小路。',sources:[]})
  options.push({id:'carry',title:faces[2],detail:'写一句下次想接着做的事。下次打开还能看见。',sources:[]})
  return options
}
function choose(w,id,kind,text=''){
  const e=w.entries.find(x=>x.id===id), options=routes(w,e)
  const route=options.find(r=>r.id===kind)
  if(!e||!options.length||(!route&&kind!=='skip'))throw Error('NOT_AVAILABLE')
  if(kind==='carry'&&!text.trim())throw Error('EMPTY')
  return normalize({...w,choices:[...w.choices,{proof:id,object:e.object,kind,text,sources:route?.sources||[],finished:false}]})
}
function carry(w,today){
  for(const e of w.entries){
    if(e.date>=today)continue
    const c=w.choices.find(x=>x.proof===e.id&&x.kind==='carry'&&!x.finished)
    if(c)return {id:e.id,object:e.object,text:c.text,legacy:false}
    if(e.step&&!e.done)return {id:e.id,object:e.object,text:e.step,legacy:true}
  }
  return null
}
function restore(w,raw){
  const other=raw.format===J.FORMAT?migrate(J.read(raw)):normalize(raw)
  const ids=new Set(w.entries.map(e=>e.id)), newEntries=other.entries.filter(e=>!ids.has(e.id))
  const active=new Set(newEntries.map(e=>e.object))
  const localObjects=new Set(w.objects.map(o=>o.id))
  const addedObjects=other.objects.filter(o=>active.has(o.id)&&!localObjects.has(o.id))
  const accepted=new Set(newEntries.map(e=>e.id))
  const useIncoming=!w.entries.length&&!w.choices.length
  const book=normalize({...w,view:useIncoming?other.view:w.view,weather:useIncoming?other.weather:w.weather,prop:useIncoming?other.prop:w.prop,
    objects:[...w.objects,...addedObjects],entries:[...w.entries,...newEntries],choices:[...w.choices,...other.choices.filter(c=>accepted.has(c.proof))]})
  return {book,count:newEntries.length}
}
const demo=()=>{const w=add(empty(),{text:'听到一段配乐，有点想重新弹琴。',kind:'score'},new Date(2025,1,1,21));const o=w.objects[0];return add(w,{text:'弹完了前八小节。',object:o.id,flag:'done'},new Date(2025,1,3,21))}
module.exports={KEY,DRAFT,FORMAT,names,props,skies,empty,open,write,serialize,normalize,migrate,add,edit,remove,state,routes,choose,carry,restore,demo}
