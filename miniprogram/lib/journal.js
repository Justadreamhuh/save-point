// Journal data is the only source of truth. No inferred tasks or fabricated insights.
const FORMAT = 'save-point/v1'
const MAX_BYTES = 3 * 1024 * 1024
const EMPTY = () => ({ format: FORMAT, entries: [] })
const pad = n => String(n).padStart(2, '0')
const dateKey = dt => [dt.getFullYear(), pad(dt.getMonth()+1), pad(dt.getDate())].join('-')
const clock = dt => pad(dt.getHours()) + ':' + pad(dt.getMinutes())
function dayOffset(key, delta) {
  const [year,month,day] = key.split('-').map(Number)
  return dateKey(new Date(year,month-1,day+delta,12))
}
function dateLabel(key) {
  const [,month,day] = key.split('-')
  return Number(month)+' 月 '+Number(day)+' 日'
}
function validateEntry(e) {
  if (!e || !/^[0-9a-z-]{1,64}$/.test(String(e.id)) || typeof e.id !== 'string' ||
      typeof e.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || dayOffset(e.date,0)!==e.date ||
      typeof e.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) ||
      typeof e.text !== 'string' || !e.text.trim() || e.text.length>1200 ||
      typeof e.step !== 'string' || e.step.length>160 ||
      typeof e.done !== 'boolean' || typeof e.star !== 'boolean' ||
      !Number.isSafeInteger(e.ts) || e.ts < 0 || e.ts > 8640000000000000 ||
      !Number.isSafeInteger(e.updated) || e.updated<e.ts || e.updated>8640000000000000) throw new Error('INVALID')
  const {id,date,time,text,step,done,star,ts,updated} = e
  return {id,date,time,text,step,done,star,ts,updated}
}
function read(raw) {
  if (!raw || raw.format !== FORMAT || !Array.isArray(raw.entries)) throw new Error('INVALID')
  const entries = raw.entries.map(validateEntry)
  if (new Set(entries.map(e=>e.id)).size !== entries.length) throw new Error('DUPLICATE')
  return { format:FORMAT, entries:entries.sort((a,b)=>b.ts-a.ts) }
}
function serialize(book) {
  const txt = JSON.stringify(read(book))
  // WeChat's native storage limit is per key. The adapter further shards this payload.
  if (encodeURIComponent(txt).replace(/%[0-9A-F]{2}/g, '_').length>MAX_BYTES) throw new Error('LIMIT')
  return txt
}
function create(book,text,step='',now=new Date()) {
  const ts=now.getTime()
  const id=ts.toString(36)+'-'+Math.random().toString(36).slice(2,12)
  const entry=validateEntry({id,date:dateKey(now),time:clock(now),text:text.trim(),step:step.trim(),
    done:false,star:false,ts,updated:ts})
  return {format:FORMAT,entries:[entry,...book.entries]}
}
function change(book,id,patch,now=Date.now()) {
  const current=book.entries.find(e=>e.id===id)
  if (!current) throw new Error('NOT_FOUND')
  const updated={...current, updated:Math.max(now,current.updated+1)}
  if (patch.text!==undefined) updated.text=patch.text.trim()
  if (patch.star!==undefined) updated.star=patch.star
  if (patch.done!==undefined) updated.done=patch.done
  if (patch.step!==undefined && patch.step.trim()!==current.step) {
    updated.step=patch.step.trim()
    updated.done=false
  }
  const replacement=validateEntry(updated)
  return {format:FORMAT,entries:book.entries.map(e=>e.id===id?replacement:e)}
}
function remove(book,id) {
  return {format:FORMAT,entries:book.entries.filter(e=>e.id!==id)}
}
function merge(book,backup) {
  // Never overwrite or replace an existing ID. Report conflicts instead of guessing.
  const existing=new Map(book.entries.map(e=>[e.id,e]))
  let skipped=0, conflicts=0
  const incoming=read(backup).entries.filter(e=>{
    const current=existing.get(e.id)
    if (!current) return true
    if (JSON.stringify(validateEntry(current))===JSON.stringify(e)) skipped++
    else conflicts++
    return false
  })
  return {book:read({format:FORMAT,entries:[...book.entries,...incoming]}),added:incoming.length,skipped,conflicts}
}
const WEEK=['日','一','二','三','四','五','六']
function project(book,now,{query='',filter='all',selected=''}={}) {
  const key=dateKey(now), days=[], byDay=new Map()
  const counts={days:0,notes:0,stars:0,steps:0,done:0}
  const entries=book.entries.map(e=>({...e,label:dateLabel(e.date),short:e.date.slice(5).replace('-','.') }))
  for (let i=6;i>=0;i--) {
    const d=dayOffset(key,-i)
    const one=entries.filter(e=>e.date===d)
    byDay.set(d,one)
    days.push({date:d,day:d.slice(-2),dayName:i?WEEK[(now.getDay()-i+7)%7]:'今',count:one.length,star:one.some(e=>e.star)})
    if (one.length) counts.days++
    counts.notes+=one.length
    counts.stars+=one.filter(e=>e.star).length
    counts.steps+=one.filter(e=>e.step).length
    counts.done+=one.filter(e=>e.step && e.done).length
  }
  const weekEntries=entries.filter(e=>byDay.has(e.date))
  const today=byDay.get(key)
  const steps=entries.filter(e=>e.step&&!e.done)
  const term=query.trim().toLowerCase()
  const results=entries.filter(e=>(filter==='all'||(filter==='star'&&e.star)||(filter==='step'&&e.step&&!e.done)) &&
      (!term||(e.text+'\n'+e.step+'\n'+e.date).toLowerCase().includes(term)))
  return {key, date:dateLabel(key), weekday:WEEK[now.getDay()], days, counts, today,
    week:byDay.has(selected)?byDay.get(selected):weekEntries,
    weeklyPick:weekEntries.find(e=>e.star)||weekEntries[weekEntries.length-1]||null,
    steps, results, total:entries.length}
}
module.exports={FORMAT,MAX_BYTES,EMPTY,dateKey,dayOffset,dateLabel,clock,create,change,remove,merge,read,serialize,project}
