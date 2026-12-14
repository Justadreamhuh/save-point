// Two alternating slots. A failed write cannot replace the active journal.
// Remove the old slot after the new one is durable, including on deletion.
const journal=require('./journal')
const HEAD='sp.v1.head'
const DRAFT='sp.v1.draft'
const chunkKey=(slot,i)=>'sp.v1.'+slot+'.'+i
const CHUNK=128*1024
function join(storage,head) {
  if (!head || ![0,1].includes(head.slot) || !Number.isInteger(head.n) || head.n<1 || head.n>32) {
    throw new Error('INVALID')
  }
  let raw=''
  for (let i=0;i<head.n;i++) {
    const part=storage.getStorageSync(chunkKey(head.slot,i))
    if (!part || typeof part!=='string') throw new Error('MISSING')
    raw+=part
  }
  return raw
}
function load(storage) {
  const head=storage.getStorageSync(HEAD)
  if (head===''||head===undefined) return journal.EMPTY()
  return journal.read(JSON.parse(join(storage,head)))
}
function write(storage,book) {
  const txt=journal.serialize(book), old=storage.getStorageSync(HEAD)
  const head={slot:old?1-old.slot:0,n:0}
  let pos=0
  try {
    while (pos<txt.length) {
      let end=Math.min(pos+CHUNK,txt.length)
      if (/[\uD800-\uDBFF]/.test(txt.charAt(end-1))) end--
      storage.setStorageSync(chunkKey(head.slot,head.n++),txt.slice(pos,end))
      pos=end
    }
    if (join(storage,head)!==txt) throw new Error('VERIFY')
    storage.setStorageSync(HEAD,head)
  } catch(err) {
    for (let i=0;i<head.n;i++) {
      try { storage.removeStorageSync(chunkKey(head.slot,i)) } catch (_) {}
    }
    throw err
  }
  if (old) for (let i=0;i<old.n;i++) {
    try { storage.removeStorageSync(chunkKey(old.slot,i)) } catch (_) {}
  }
}
function draft(storage,value) {
  if (value===undefined) {
    const saved=storage.getStorageSync(DRAFT)
    return saved && typeof saved.text==='string' && typeof saved.step==='string'?
      {text:saved.text,step:saved.step}:{text:'',step:''}
  }
  if (value.text||value.step) storage.setStorageSync(DRAFT,value)
  else storage.removeStorageSync(DRAFT)
}
module.exports={load,write,draft}
