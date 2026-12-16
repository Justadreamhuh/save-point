// Shape the island from witnessed steps, not words written or visits.
// A record and its follow-up on the same object/day are one source of evidence.
const stages=[
 {at:1,title:'果园长出一株新苗'},
 {at:3,title:'通往果园的小路铺好了'},
 {at:6,title:'果园里多了一片花圃'}
]
function state(book){
 const evidence=new Set()
 const keys=new Map((book.entries||[]).map(e=>[e.id,e]))
 const add=e=>{if(e?.date&&e.object)evidence.add(e.date+'|'+e.object)}
 for(const e of keys.values())if(e.flag==='done'||e.flag==='milestone')add(e)
 for(const day of Object.values(book.eventDays||{}))if(day.pick==='advance'&&day.done===true)add(keys.get(day.proof))
 const stage=stages.filter(x=>evidence.size>=x.at).length
 return {stage,message:stage?stages[stage-1].title:'',count:evidence.size}
}
const points={harbor:[330,207],orchard:[305,261]}
function ellipse(c,x,y,rx,ry,color,a=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,2*Math.PI);c.fill()}
function circle(c,x,y,r,light,dark){
 const g=c.createRadialGradient(x-r*.26,y-r*.43,r*.07,x,y,r);g.addColorStop(0,light);g.addColorStop(1,dark);ellipse(c,x,y,r,r,g)
}
function draw(c,stage,place){
 if(!stage||!points[place])return
 const [x,y]=points[place],s=place==='orchard'?1.02:.62
 c.save();c.translate(x,y);c.scale(s,s)
 if(stage>=2){
   for(let j=0;j<6;j++){
     const a=j-3,px=-6+a*8,py=16+a*a*.54
     ellipse(c,px+1,py+2,7,3,'#535f4a54',-.14)
     ellipse(c,px,py,6.7,2.8,j%2?'#d7bb8d':'#e4cca2',-.14)
   }
 }
 if(stage>=3){
   for(let j=0;j<8;j++){
     const px=24+((j*19)%41),py=6+((j*11)%17)
     ellipse(c,px,py+1,5,2,'#758753')
     c.fillStyle='#789158';c.fillRect(px-.7,py-5,1.5,6)
     circle(c,px-2,py-5,2.4,j%3===0?'#ffe3a2':'#f6b598',j%3===0?'#eab768':'#d7827b')
     circle(c,px+1.4,py-5.5,2.1,'#ffecbd','#f2cf87')
   }
 }
 ellipse(c,0,0,11,3,'#59634466')
 c.fillStyle='#90684a';c.fillRect(-1.9,-14,3.8,15)
 if(stage===1){
   ellipse(c,-4,-15,5,3.5,'#789d5a',.4)
   ellipse(c,5,-19,7,4,'#9cb773',-.5)
 }else{
   circle(c,-6,-14,7,'#acce7b','#789d62')
   circle(c,5,-15,9,'#b9cf82','#739661')
   circle(c,0,-22,9,'#cfdb91','#92a96b')
   if(stage===3){circle(c,7,-20,2.6,'#f6bc7e','#cf7b58');circle(c,-5,-16,2.4,'#f7bd7e','#d57b57')}
 }
 c.restore()
}
module.exports={state,draw,stages}
