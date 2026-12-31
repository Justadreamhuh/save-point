// Board space is 320 x 250. The line pivots at (160,0).
const positions=[[55,92],[147,115],[260,83],[84,200],[216,187]]
const length=42
function board(pool){
 const ids=pool.slice()
 return positions.map(([x,y])=>{
   const i=Math.floor(Math.random()*ids.length)
   return {x,y,id:ids.splice(i,1)[0]}
 })
}
function aim(elapsed){
 return Math.sin(elapsed/870)*57
}
function cast(points,angle){
 const a=angle*Math.PI/180, dx=-Math.sin(a), dy=Math.cos(a)
 const limit=Math.min(232/dy,146/Math.abs(dx))
 let best={distance:limit,id:-1}
 for(const {x,y,id} of points){
   const along=(x-160)*dx+y*dy
   const off=Math.abs((x-160)*dy-y*dx)
   if(off<=24 && along>length && along<best.distance) best={distance:along,id}
 }
 return best
}
module.exports={board,aim,cast,length}

