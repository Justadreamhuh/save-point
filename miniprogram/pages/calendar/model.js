const V=require('../../lib/visits')
// Calendar dates are local civil dates saved at capture, never UTC conversions.
const weekdays = ['一', '二', '三', '四', '五', '六', '日']
const picks = { advance: '再走一步', rest: '歇一会儿', play: '做点喜欢的' }
const earlier = { light: '点亮窗台', record: '做成一张唱片', path: '接通草坡小路' }
const pad = n => String(n).padStart(2, '0')
const monthKey = (year, month) => year + '-' + pad(month)
const keyFor = date => monthKey(date.getFullYear(), date.getMonth() + 1) + '-' + pad(date.getDate())
function valid(key) {
  if (typeof key !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(key)) return false
  const [year, month, day] = key.split('-').map(Number)
  return keyFor(new Date(year, month - 1, day, 12)) === key
}
function shift(month, delta) {
  const [year, m] = month.split('-').map(Number)
  const target = new Date(year, m - 1 + delta, 1, 12)
  return monthKey(target.getFullYear(), target.getMonth() + 1)
}
function event(raw) {
  if (!raw) return null
  const label = Object.prototype.hasOwnProperty.call(picks, raw.pick) ? picks[raw.pick] : ''
  const step = typeof raw.nextStep === 'string' ? raw.nextStep.trim() : ''
  return label || step ? {label, step, done: !!step && raw.done === true} : null
}
function indexWorld(world) {
  const days = new Map()
  const names = new Map((world.objects || []).map(o => [o.id, o.name]))
  const choices = new Map((world.choices || []).map(c => [c.proof, c]))
  const get = date => {
    if (!days.has(date)) days.set(date, {notes: [], card: null, visit:null})
    return days.get(date)
  }
  for (const raw of world.entries || []) {
    if (!valid(raw.date)) continue
    const choice = choices.get(raw.id)
    const carry = choice && choice.kind === 'carry'
    const step = carry ? choice.text : raw.step
    get(raw.date).notes.push({
      id: raw.id, text: raw.text, ts: raw.ts, time: raw.time || '',
      objectName: names.get(raw.object) || '', progress:raw.flag==='milestone'?'完成阶段':raw.flag==='done'?'进展':'',
      legacy: choice && earlier[choice.kind] || '',
      step: step || '', done: !!step && (carry ? choice.finished === true : raw.done === true)
    })
  }
  for (const [date, raw] of Object.entries(world.eventDays || {})) {
    const card = event(raw)
    if (valid(date) && card) get(date).card = card
  }
  for (const date of Object.keys(world.visits?.dates||{})) {
    const item=valid(date)&&V.seen(world.visits,date)
    if(item)get(date).visit=item
  }
  for (const day of days.values()) day.notes.sort((a, b) => b.ts - a.ts)
  return days
}
function pickDay(days, month, today) {
  if (today.slice(0, 7) === month) return today
  const active = [...days.keys()].filter(key => key.slice(0, 7) === month).sort()
  return active[active.length - 1] || month + '-01'
}
function project(days, selected, today) {
  const [year, month, day] = selected.split('-').map(Number)
  const key = selected.slice(0, 7)
  const offset = (new Date(year, month - 1, 1, 12).getDay() + 6) % 7
  const end = new Date(year, month, 0, 12).getDate()
  const cells = []
  for (let i=0; i < Math.ceil((offset + end) / 7) * 7; i++) {
    const n = i - offset + 1
    if (n < 1 || n > end) { cells.push({id: 'gap-' + i}); continue }
    const date = key + '-' + pad(n)
    const row=days.get(date), active=!!(row&&(row.notes.length||row.card))
    cells.push({id:date, n, active, today:date === today, selected:date === selected,
      label: month + '月' + n + '日' + (date===today?'，今天':'') + (active?'，有存档':'') + (date===selected?'，已选':'')})
  }
  const record = days.get(selected) || {notes: [], card: null}
  return {month:key, monthLabel:year+'年'+month+'月', selected, today,
    heading: month+'月'+day+'日　周'+weekdays[(offset+day-1)%7],
    cells, card:record.card, visit:record.visit||null, notes:record.notes, count:record.notes.length,
    canPrev:key > '1000-01', canNext:key < today.slice(0,7)}
}
module.exports = {weekdays, keyFor, valid, shift, indexWorld, pickDay, project}
