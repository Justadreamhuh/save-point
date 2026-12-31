const key='sp.studio.sudoku.1'
const range=n=>Array.from({length:n},(_,i)=>i)
function shuffle(a){
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1)),v=a[j]
  a[j]=a[i];a[i]=v
 }
 return a
}
const box=(n,i)=>Math.floor(i/(n*Math.sqrt(n)))*Math.sqrt(n)+Math.floor((i%n)/Math.sqrt(n))
const peer=(n,i,j)=>Math.floor(i/n)===Math.floor(j/n)||i%n===j%n||box(n,i)===box(n,j)
// Count at most two completions. Pick the most constrained square first.
function countSolutions(n,grid){
 const rows=range(n).fill(0),cols=rows.slice(),boxes=rows.slice(),a=grid.slice()
 const full=(1<<n)-1
 function mask(i){return rows[Math.floor(i/n)]|cols[i%n]|boxes[box(n,i)]}
 function flip(i,b){rows[Math.floor(i/n)]^=b;cols[i%n]^=b;boxes[box(n,i)]^=b}
 for(let i=0;i<a.length;i++)if(a[i]){
  const b=1<<(a[i]-1)
  if(mask(i)&b)return 0
  flip(i,b)
 }
 let found=0
 function visit(){
  let best=-1,options=0,min=n+1
  for(let i=0;i<a.length;i++)if(!a[i]){
   const allowed=full&~mask(i)
   if(!allowed)return
   let len=0
   for(let bits=allowed;bits;bits&=bits-1)len++
   if(len<min){min=len;best=i;options=allowed;if(len===1)break}
  }
  if(best<0){found++;return}
  a[best]=1
  while(options&&found<2){
   const b=options&-options
   options^=b;flip(best,b);visit();flip(best,b)
  }
  a[best]=0
 }
 visit()
 return found
}
const modes=[4,9,10,11]
// Fill randomized legal digits. Unlike row/column permutations, this also changes the solution pattern.
function randomBoard(){
 const a=Array(81).fill(0),row=Array(9).fill(0),col=row.slice(),block=row.slice()
 function fill(){
  let best=-1,digits
  for(let i=0;i<81;i++)if(!a[i]){
   const used=row[Math.floor(i/9)]|col[i%9]|block[box(9,i)]
   const choices=[]
   for(let d=1;d<=9;d++)if(!(used&(1<<d)))choices.push(d)
   if(!choices.length)return false
   if(!digits||digits.length>choices.length){digits=choices;best=i}
  }
  if(best<0)return true
  const r=Math.floor(best/9),c=best%9,b=box(9,best)
  for(const d of shuffle(digits)){
   const bit=1<<d
   a[best]=d;row[r]|=bit;col[c]|=bit;block[b]|=bit
   if(fill())return true
   a[best]=0;row[r]^=bit;col[c]^=bit;block[b]^=bit
  }
  return false
 }
 fill();return a
}
function create(n,mode=n){
 const side=Math.sqrt(n),digits=shuffle(range(n).map(i=>i+1))
 const order=()=>shuffle(range(side)).reduce((arr,b)=>arr.concat(shuffle(range(side)).map(i=>b*side+i)),[])
 const rows=order(),cols=order()
 const answer=n===9?randomBoard():range(n*n).map(i=>{
  const r=rows[Math.floor(i/n)]
  return digits[(r*side+Math.floor(r/side)+cols[i%n])%n]
 })
 const given=answer.slice()
 let holes=n===4?9:mode===11?56:mode===10?50:43
 for(const i of shuffle(range(n*n))){
  given[i]=0
  if(countSolutions(n,given)!==1)given[i]=answer[i]
  else if(--holes===0)break
 }
 return {n,answer,given,values:given.slice(),active:given.indexOf(0),history:[]}
}
function valid(g,n,mode=n){
 const ok=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
 const arr=a=>Array.isArray(a)&&a.length===n*n&&a.every(x=>ok(x,n))
 return g&&g.n===n&&ok(g.active,n*n-1)&&arr(g.given)&&arr(g.values)&&arr(g.answer)
  &&g.answer.every(Boolean)&&g.given.some(v=>!v)&&g.given.every((v,i)=>!v||v===g.values[i]&&v===g.answer[i])
  &&Array.isArray(g.history)&&g.history.length<=120&&g.history.every(m=>Array.isArray(m)&&ok(m[0],n*n-1)&&!g.given[m[0]]&&ok(m[1],n))
  &&countSolutions(n,g.answer)===1&&g.given.filter(Boolean).length>=(n===4?7:mode===11?25:mode===10?31:38)&&countSolutions(n,g.given)===1
}
function cells(g){
 const {n,active,values,given}=g,side=Math.sqrt(n)
 return values.map((v,i)=>{
  const conflict=!!v&&values.some((u,j)=>i!==j&&v===u&&peer(n,i,j))
  const highlighted=active===i?'current':v&&v===values[active]?'equal':peer(n,i,active)?'near':''
  return {i,v:v||'',style:[highlighted,given[i]?'fixed':'ink',conflict?'clash':'',
   i%n&&i%side===0?'edge-v':'',i>=n&&(Math.floor(i/n)%side===0)?'edge-h':''].join(' '),conflict,
   label:'第'+(Math.floor(i/n)+1)+'行第'+(i%n+1)+'列，'+(v||'空格')+(given[i]?'，题目数字':conflict?'，重复':'')}
 })
}
function put(g,value){
 const i=g.active
 if(g.given[i]||!Number.isInteger(value)||value<0||value>g.n||g.values[i]===value)return false
 g.history.push([i,g.values[i]])
 if(g.history.length>120)g.history.shift()
 g.values[i]=value
 return true
}
function methods(){return {
 openSudoku(){
  if(this.data.room!=='studio')return
  if(!this.puzzles){
   this.puzzles={}
   try{
    const saved=wx.getStorageSync(key)
    for(const size of modes)if(valid(saved[size],Math.min(size,9),size))this.puzzles[size]=saved[size]
    this.puzzles.last=modes.includes(saved.last)?saved.last:4
   }catch(_){}
  }
  this.show('sudoku',{title:'兔兔数独'})
  this.loadGrid(this.puzzles.last||4)
 },
 loadGrid(mode,fresh=false){
  const n=Math.min(mode,9)
  if(fresh||!this.puzzles[mode]){
   let next=create(n,mode)
   if(this.puzzles[mode]&&next.given.join()===this.puzzles[mode].given.join())next=create(n,mode)
   this.puzzles[mode]=next
  }
  this.puzzles.last=mode
  this.grid=this.puzzles[mode]
  this.paintGrid('',true)
 },
 paintGrid(message='',persist=false){
  const g=this.grid,n=g.n,tiles=cells(g),empty=g.values.filter(x=>!x).length
  const won=!empty&&g.answer.every((x,i)=>x===g.values[i])
  const text=won?'填满啦。兔兔把最后一格也检查过了。':message||
   (tiles.some(t=>t.conflict)?'红色数字在同一行、列或粗框里重复了。':
   g.given[g.active]?'选一个空格，再点下方数字。':'每行、每列、每个粗框里，1 到 '+n+' 各出现一次。')
  if(persist){
   try{wx.setStorageSync(key,this.puzzles);this.gridLocal=false}
   catch(_){this.gridLocal=true}
  }
  this.setData({difficulty:this.puzzles.last,gridSize:n,tiles,won,empty,gridHint:text,gridLocal:!!this.gridLocal,canUndo:g.history.length>0,
   digits:range(n).map(i=>({v:i+1,full:g.values.filter(x=>x===i+1).length===n}))})
 },
 gridSizeTap(e){
  const n=Number(e.currentTarget.dataset.id)
  if(modes.includes(n)&&this.puzzles.last!==n)this.loadGrid(n)
 },
 gridPick(e){
  if(this.data.won)return
  this.grid.active=Number(e.currentTarget.dataset.id)
  this.paintGrid()
 },
 gridValue(e){
  if(this.data.won)return
  const v=Number(e.currentTarget.dataset.id),g=this.grid
  if(g.given[g.active])return this.paintGrid('深色数字是题目，选一个空格吧。')
  if(put(g,v))this.paintGrid('',true)
 },
 gridUndo(){
  const g=this.grid,m=g.history.pop()
  if(!m)return
  g.active=m[0];g.values[m[0]]=m[1];this.paintGrid('',true)
 },
 gridHelp(){
  const g=this.grid
  if(this.data.won)return
  let i=g.active
  if(g.values[i]===g.answer[i]){
   i=g.values.findIndex((v,j)=>v&&v!==g.answer[j])
   if(i<0)i=g.values.indexOf(0)
  }
  if(i<0)return
  g.active=i
  put(g,g.answer[i]);this.paintGrid('兔兔帮你填了 '+g.answer[i]+'，可以撤销。',true)
 },
 gridNew(){
  const g=this.grid
  if(this.data.won||g.values.every((v,i)=>v===g.given[i]))return this.loadGrid(this.puzzles.last,true)
  wx.showModal({title:'换一道题？',content:'这一盘的进度会清空。其他难度的棋盘会保留。',confirmText:'换题',cancelText:'接着玩',
    success:r=>{if(r.confirm&&this.grid===g&&this.data.sheet==='sudoku')this.loadGrid(this.puzzles.last,true)}})
 }
}}
module.exports={methods,create,valid,cells,countSolutions,put}
