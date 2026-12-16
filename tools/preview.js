// Build a self-contained browser demo from the actual WeChat files. No bundler,
// runtime eval, CDN, backend or account. Only the trusted local WXML is compiled.
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,'..','miniprogram')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const planet=process.argv.includes('--planet')
const page=planet?'pages/planet/index':'pages/studio/index'
const src=read(page+'.wxml')
const css=(read('app.wxss')+read(page+'.wxss')).replace(/(-?\d*\.?\d+)rpx/g,(_,x)=>'calc('+x+' * var(--u))')
  .replace(/\bpage\s*\{/g,'body {').replace(/\.main\[disabled\]/g,'.main[disabled]')
  .replaceAll('.ghost{','::placeholder{')
function parse(str) {
  const stack=[{children:[]}]
  for (const token of str.match(/<(?:"[^"]*"|[^">])+>|[^<]+/g)) {
    if(!token.trim()) continue
    if(token.startsWith('</')){
      if(stack.pop().tag!==token.slice(2,-1)) throw Error('Unbalanced WXML: '+token)
      continue
    }
    const parent=stack.at(-1)
    if(!token.startsWith('<')) {parent.children.push(token);continue}
    const tag=token.match(/^<(\w+)/)[1]
    const attrs={}
    for(const [,name,val] of token.matchAll(/\s+([\w:-]+)(?:="([^"]*)")?/g)) attrs[name]=val??'true'
    const node={tag,attrs,children:[]}
    parent.children.push(node)
    if(!token.endsWith('/>')) stack.push(node)
  }
  if(stack.length!==1) throw Error('Incomplete template')
  return stack[0].children
}
const expr=v=>v.startsWith('{{')&&v.endsWith('}}')&&!v.slice(2,-2).includes('{{')?'('+v.slice(2,-2)+')':
  v.split(/({{.*?}})/g).map(s=>s.startsWith('{{')?'String('+s.slice(2,-2)+')':JSON.stringify(s)).join('+')
function compile(nodes){
  return nodes.map(n=>{
    if(typeof n==='string') return 'append('+expr(n)+');'
    const {tag,attrs:a,children}=n
    const attrs=Object.entries(a).filter(([k])=>!k.startsWith('wx:')).map(([k,v])=>JSON.stringify(k)+':'+expr(v)).join(',')
    let s=tag==='block'?compile(children):'element('+JSON.stringify(tag)+',{'+attrs+'},()=>{'+compile(children)+'});'
    if(a['wx:if']) s='if('+expr(a['wx:if'])+'){'+s+'}'
    if(a['wx:elif']) s='else if('+expr(a['wx:elif'])+'){'+s+'}'
    if(a['wx:else']) s='else{'+s+'}'
    if(a['wx:for']) s='for(const item of '+expr(a['wx:for'])+'){'+s+'}'
    return s
  }).join('\n')
}
const compiled=compile(parse(src))
const calendarTemplate=planet?compile(parse(read('pages/calendar/index.wxml'))):''
const calendarCss=planet?read('pages/calendar/index.wxss').replace(/(-?\d*\.?\d+)rpx/g,(_,x)=>'calc('+x+' * var(--u))').replace(/\bpage\s*\{/g,'body {'):''
const calendarBoot=planet?read('pages/calendar/index.js').replace("require('../../lib/world')","World").replace("require('../../lib/storage')","Store").replace("require('./model')","CalendarModel").replace("const V = require('../../lib/visits')","const V = Visits"):''

const boot=read(page+'.js').replace("require('../../lib/journal')","Journal").replace("require('../../lib/storage')","Store").replace("require('../../lib/world')","World").replace("require('../../lib/planet')","Planet").replace("require('../../lib/harbor')","Harbor").replace("require('../../lib/visits')","Visits").replace("require('../../lib/music')","MusicEngine").replace("require('../../lib/growth')","GrowthEngine").replace("require('../../lib/audio-bytes')","AudioBytes")
const journal=read('lib/journal.js')
const storage=read('lib/storage.js').replace("require('./journal')","Journal")
const rabbit=fs.readFileSync(path.join(root,'assets/bunny.png')).toString('base64')
const sceneAssets=planet?Object.fromEntries(['harbor','icons','districts'].flatMap(group=>{
  const folder=path.join(root,'assets',group)
  return fs.readdirSync(folder).filter(n=>n.endsWith('.png')).map(name=>['/assets/'+group+'/'+name,'data:image/png;base64,'+fs.readFileSync(path.join(folder,name)).toString('base64')])
})):{}
const source=[
  'const rabbit="data:image/png;base64,'+rabbit+'";',
  'const Journal=(()=>{const module={};'+journal+'\nreturn module.exports})();',
  'const Store=(()=>{const module={};'+storage+'\nreturn module.exports})();',
  ...(planet?[
    'const Visits=(()=>{const module={};'+read('lib/visits.js')+'\nreturn module.exports})();',
    'const World=(()=>{const module={};'+read('lib/world.js').replace("require('./journal')","Journal").replace("require('./visits')","Visits")+'\nreturn module.exports})();',
    'const Planet=(()=>{const module={};'+read('lib/planet.js')+'\nreturn module.exports})();',
    'const OrbitEngine=(()=>{const module={};'+read('lib/orbit.js')+'\nreturn module.exports})();',
    'const IslandLife=(()=>{const module={};'+read('lib/island-life.js')+'\nreturn module.exports})();',
    'const GrowthEngine=(()=>{const module={};'+read('lib/growth.js')+'\nreturn module.exports})();',
    'const Harbor=(()=>{const module={};'+read('lib/harbor.js').replace("require('./orbit')","OrbitEngine").replace("const Visits=require('./visits')","").replace("require('./island-life')","IslandLife").replace("require('./growth')","GrowthEngine")+'\nreturn module.exports})();',
    'const sceneAssets='+JSON.stringify(sceneAssets)+';',
    'const AudioBytes='+JSON.stringify(require('../miniprogram/lib/audio-bytes'))+';',
    'const MusicEngine=(()=>{const module={};'+read('lib/music.js')+'\nreturn module.exports})();',
    'const CalendarModel=(()=>{const module={};'+read('pages/calendar/model.js').replace("require('../../lib/visits')","Visits").replace("require('../../lib/music')","MusicEngine").replace("require('../../lib/growth')","GrowthEngine").replace("require('../../lib/audio-bytes')","AudioBytes")+'\nreturn module.exports})();',
    'function calendarTemplate(data,element,append){with(data){'+calendarTemplate+'}}',
    'const calendarFactory=Page=>{'+calendarBoot+'};',
    'const calendarCss='+JSON.stringify(calendarCss)+';'
  ]:[]),
  'function template(data,element,append){with(data){'+compiled+'}}',
  fs.readFileSync(path.join(__dirname,planet?'web-planet.js':'web.js'),'utf8'),boot
].join('\n')
const style=fs.readFileSync(path.join(__dirname,planet?'web-planet.css':'web.css'),'utf8')
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>SAVE POINT · 交互预览</title><style>'+css+style+'</style><body><main></main><div id="toast" role="status"></div><dialog></dialog><script>'+source.replace(/<\/script/gi,'<\\/script')+'</script></body></html>'
const out=path.resolve(process.argv.slice(2).find(x=>!x.startsWith('--'))||'SAVE-POINT.html')
fs.writeFileSync(out,html)
console.log('Browser demo:',out)
