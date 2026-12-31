const reactions=['squish','ears','blink','paws']
const spots=[
 [[30,29],[49,45],[71,32]],
 [[18,36],[45,26],[73,46]],
 [[27,47],[54,39],[68,28]]
]
const lines=['泥土喝了一大口。','苔藓冒出两片小叶子。','树脚开花了。','一颗水珠挂在叶尖。','有一点下雨的味道。']
const initial={leaving:-1,reaction:'',waterBeat:0,wet:false,flowers:0,looking:false,worms:[],leftWorms:0,orchardLine:'',
 sprays:[0,1,2,3,4,5],blooms:[[20,69],[28,70],[37,70],[43,68],[25,66]].map(([x,y],i)=>({i,x,y}))}
function methods(){return {
 petBunny(){
  if(this.data.sheet||this.data.room||this.data.scene!==0)return
  clearTimeout(this.petTimer)
  const reaction=reactions[this.cuddles||0]
  this.cuddles=((this.cuddles||0)+1)%reactions.length
  this.setData({reaction})
  this.petTimer=setTimeout(()=>this.setData({reaction:''}),this.data.reducing?650:reaction==='paws'?1300:960)
 },
 stopPlay(){
  clearTimeout(this.petTimer);clearTimeout(this.waterTimer);clearTimeout(this.gardenTimer);clearTimeout(this.wormFlight)
  this.setData({leaving:-1,reaction:'',wet:false,looking:false,worms:[],orchardLine:'',leftWorms:0})
 },
 gardenMessage(orchardLine){
  clearTimeout(this.gardenTimer)
  this.setData({orchardLine})
  this.gardenTimer=setTimeout(()=>this.setData({orchardLine:''}),2550)
 },
 waterTree(){
  if(this.data.room!=='orchard'||this.data.game||this.data.looking)return
  clearTimeout(this.waterTimer)
  const n=this.sips||0
  this.sips=n+1
  this.setData({wet:true,waterBeat:1-this.data.waterBeat,flowers:Math.min(this.data.blooms.length,n+1)})
  this.gardenMessage(lines[n<3?n:3+n%2])
  this.waterTimer=setTimeout(()=>this.setData({wet:false}),1200)
 },
 findWorms(){
  if(this.data.game||this.data.room!=='orchard')return
  if(this.data.looking){this.stopPlay();return}
  this.stopPlay()
  const k=this.searchRound||0
  this.searchRound=(k+1)%spots.length
  const worms=spots[k].map(([x,y],i)=>({x,y,i,caught:false}))
  this.setData({worms,looking:true,leftWorms:worms.length})
 },
 releaseWorm(e){
  const i=Number(e.currentTarget.dataset.id),list=this.data.worms
  if(!this.data.looking||!list[i]||list[i].caught)return
  const worms=list.map((w,j)=>i===j?{...w,caught:true}:w)
  const leftWorms=worms.filter(w=>!w.caught).length
  clearTimeout(this.wormFlight)
  this.setData({worms,leftWorms,leaving:i})
  this.wormFlight=setTimeout(()=>this.setData({leaving:-1}),740)
  if(!leftWorms){
   this.setData({looking:false})
   this.gardenMessage('三只小虫都搬去草地了。')
  }
 }
}}
module.exports={methods,initial}
