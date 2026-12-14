const test=require('node:test')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {readFileSync,mkdtempSync,unlinkSync,rmdirSync}=require('node:fs')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const vm=require('node:vm')
test('browser adapter builds one offline file and emits each WXML state, treating user text as text',()=>{
  const dir=mkdtempSync(join(tmpdir(),'sp-test-')),out=join(dir,'index.html')
  execFileSync(process.execPath,[join(__dirname,'../tools/preview.js'),out])
  const html=readFileSync(out,'utf8')
  unlinkSync(out);rmdirSync(dir)
  assert(!html.includes('innerHTML='))
  assert(html.includes('data:image/png;base64,'))
  const script=html.split('<script>')[1].split('</script>')[0]
  new vm.Script(script)
  const render=vm.runInNewContext(script.slice(0,script.indexOf('const root=document'))+
    '\n (data)=>{let result=[];template(data,(tag,attrs,children)=>{result.push(tag);children()},s=>result.push(s));return result}',{})
  const data={...require('../miniprogram/lib/journal').project({entries:[]},new Date()),
    top:28,navHeight:32,tabs:[],filters:[],mode:'write',saved:null,blocked:false,
    text:'',step:'',stepOpen:false,draftWarning:false,canSave:false,activeStep:null,
    editing:false,count:0,query:'',selected:'',filter:'all'}
  assert(render(data).includes('存下这一刻'))
  assert(render({...data,mode:'week'}).includes('七日回放'))
  assert(render({...data,mode:'archive'}).includes('我的存档'))
  const example='<img onerror="invalid">'
  assert(render({...data,saved:{text:example}}).includes(example))
})
