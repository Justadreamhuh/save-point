'use strict'
// Original miniature orbit in native Canvas. Coordinates are world-anchored.
const W=480,H=331,PI=Math.PI,TA=PI*2,CX=240,CY=164,R=138
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const landforms=[
 [.02,.04,.67,.77,.1],[.42,-.48,.36,.49,1],[-.43,.50,.36,.55,3],
 [.20,1.43,.52,.58,.9],[-.40,1.98,.39,.51,2.1],[.55,2.53,.37,.53,1.1],
 [.11,-2.56,.49,.56,.6],[-.64,-1.87,.37,.38,2.5],[.18,-1.53,.29,.35,3.5],[.72,-1.02,.24,.35,1.7],
 [-.76,.35,.13,.22,7],[.06,2.79,.12,.20,3],[-.39,-.93,.19,.30,3.1]
]
const locations=[
 ['harbor','晚风港',.37,-.05,'house'],
 ['map-pier','码头',-.29,-.43,'boat'],
 ['map-orchard','果园',.15,.49,'tree'],
 ['map-studio','工作室',-.34,.53,'house']
]
const d=(a,b)=>{
 let value=-2
 for(const [u,v,h,w,n] of landforms){
  const x=wrap(b-v)/w,y=(a-u)/h,t=Math.atan2(y,x)
  value=Math.max(value,1-Math.hypot(x,y)+.10*Math.sin(t*3+n)+.05*Math.cos(t*5+n))
 }
 return value
}
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const height=x=>.024*smooth(0,.15,x)+.028*smooth(.21,.42,x)+.026*smooth(.53,.76,x)
const point=(a,b,k=1)=>[k*Math.cos(a)*Math.sin(b),k*Math.sin(a),k*Math.cos(a)*Math.cos(b)]
const palette=[
 [-.72,[89,155,158]],[-.18,[101,176,164]],[-.04,[169,204,170]],[.018,[215,214,159]],
 [.083,[220,201,152]],[.17,[175,166,117]],[.28,[148,168,108]],[.51,[151,174,112]],
 [.72,[151,179,115]],[1.4,[176,193,129]]
]
function tint(k){
 let i=1;while(i<palette.length-1&&k>palette[i][0])i++;
 const [lo,a]=palette[i-1],[hi,b]=palette[i],t=clamp((k-lo)/(hi-lo))
 return a.map((x,j)=>x+(b[j]-x)*t)
}
const mesh=[],rows=66,cols=128
const da=PI/rows,db=TA/cols;
const grid=Array.from({length:rows+1},(_,i)=>Array.from({length:cols+1},(_,j)=>{
 const a=-PI/2+i*da,b=-PI+j*db,m=d(a,b)
 return point(a,b,1+height(m))
}))
for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
 const a=-PI/2+(i+.5)*da,b=-PI+(j+.5)*db,m=d(a,b);
 // The ocean shader handles the deep water; only paint the shore and terrain.
 if(m<-.27)continue;
 mesh.push([point(a,b),[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]],tint(m),m])
}
const flecks=[]
for(let i=0;i<430;i++){
 const a=-1.3+(i*77%439)/439*2.6,b=i*1.197,m=d(a,b)
 flecks.push([point(a,b,1+height(m)+.005),m,i])
}
function frame(ctx,state,view,objects,flash,options){
 const yaw=view&&Number.isFinite(view[0])?view[0]-.04:0
 const pitch=Math.max(-.9,Math.min(.9,view&&Number.isFinite(view[1])?view[1]-.12:0))
 const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
 const dots=[]
 function rot([x,y,z]){const v=z*co-x*si;return [x*co+z*si,y*cp-v*sp,y*sp+v*cp]}
 function proj([x,y,z]){return [CX+R*x,CY-R*y,z]}
 function oval(x,y,a,b,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,TA);ctx.fill()}
 function poly(ps,color,stroke=color,width=.6){ctx.beginPath();ps.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(width){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
 function line(ps,stroke,width){ctx.beginPath();ps.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
 function glyph(kind,x,y,s){
  if(kind==='boat'){
   poly([[x-s*.81,y+s*.17],[x+s*.88,y+s*.17],[x+s*.59,y+s*.51],[x-s*.57,y+s*.51]],'#b88362','#775d49',.75)
   poly([[x-s*.52,y+s*.10],[x+s*.04,y-s*.73],[x+s*.04,y+s*.10]],'#fff2ca','#a98868',.55)
   poly([[x+s*.13,y+s*.10],[x+s*.13,y-s*.58],[x+s*.58,y+s*.1]],'#e1e9cb','#889880',.55)
  }else if(kind==='tree'){
   line([[x,y+s*.48],[x,y-s*.33]],'#89674e',s*.23)
   oval(x-s*.31,y-s*.06,s*.42,s*.43,'#769568');oval(x+s*.31,y-s*.06,s*.38,s*.39,'#709369');oval(x,y-s*.46,s*.44,s*.43,'#91ad70')
   oval(x+s*.32,y-s*.18,s*.115,s*.12,'#f4b566');oval(x-s*.19,y-s*.48,s*.11,s*.112,'#f4b566')
  }else{
   poly([[x-s*.62,y-s*.06],[x+s*.58,y-s*.06],[x+s*.58,y+s*.57],[x-s*.62,y+s*.57]],'#ecd4a2','#a58c69',1)
   poly([[x-s*.78,y],[x,y-s*.74],[x+s*.78,y]],kind==='house'?'#bc795e':'#7c9e83','#936e5a',.65)
   poly([[x-s*.16,y+s*.57],[x-s*.16,y+s*.12],[x+s*.13,y+s*.12],[x+s*.13,y+s*.57]],'#779889','none',0)
  }
 }
 ctx.save()
 if(!options||options.clear!==false)ctx.clearRect(0,0,W,H)
 const sky=ctx.createLinearGradient(0,0,0,H)
 sky.addColorStop(0,'#223e48');sky.addColorStop(1,'#48665a');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 for(let i=0;i<55;i++){const x=(i*173.839+21)%W,y=(i*79.563+15)%H,s=i%8===0?1.3:.62;oval(x,y,s,s,i%8===0?'#efdb9e':'#8aa79a')}
 const glow=ctx.createRadialGradient(CX,CY,R*.84,CX,CY,R*1.24);glow.addColorStop(0,'rgba(179,216,172,.42)');glow.addColorStop(1,'rgba(179,216,172,0)')
 ctx.fillStyle=glow;ctx.fillRect(CX-R*1.26,CY-R*1.26,R*2.52,R*2.52)
 ctx.save();ctx.beginPath();ctx.arc(CX,CY,R,0,TA);ctx.clip()
 const water=ctx.createRadialGradient(CX-R*.39,CY-R*.51,R*.06,CX+R*.12,CY+R*.13,R*1.2);water.addColorStop(0,'#a1c6b0');water.addColorStop(.51,'#6ba89d');water.addColorStop(1,'#34666d')
 ctx.fillStyle=water;ctx.fillRect(CX-R,CY-R,2*R,2*R)
 const tiles=mesh.map(([v,vs,t,m])=>[rot(v),vs,t,m]).filter(([v])=>v[2]>.022)
 for(const [v,vs,t,m] of tiles){
  const light=.84+.21*Math.max(0,-.48*v[0]+.52*v[1]+.67*v[2])
  const rgb=t.map((n,j)=>Math.round(n*light+(j===2?4:0)))
  const alpha=.22+.77*smooth(-.27,.038,m)
  const color='rgba('+rgb.join(',')+','+alpha+')'
  poly(vs.map(p=>proj(rot(p))),color,color,.48)
 }
 for(const [p,m,i] of flecks){
  const [x,y,z]=proj(rot(p));if(z<.1)continue;
  if(m<-.09){
   const s=(i%6+3)*(.36+z*.64)
   ctx.beginPath();ctx.moveTo(x-s,y);ctx.quadraticCurveTo(x,y-1.4,x+s,y)
   ctx.strokeStyle=i%5===0?'rgba(233,239,197,.49)':'rgba(219,246,216,.27)';ctx.lineWidth=.8;ctx.stroke()
  } else if(m>.38&&i%3===0) {
   const s=(i%5+2)*(.43+z*.47)
   oval(x+1.1,y+1,s,s*.55,'#768e63');oval(x,y-1,s*.79,s*.83,i%2===0?'#91ac72':'#789767')
   oval(x-.75,y-1.8,s*.37,s*.36,'#aaba7c')
  }
 }
 const shade=ctx.createRadialGradient(CX-35,CY-27,radius(.3),CX+10,CY+4,radius(1.1));function radius(s){return s*R}
 shade.addColorStop(0,'rgba(30,59,61,0)');shade.addColorStop(.72,'rgba(30,59,61,0)');shade.addColorStop(1,'rgba(22,50,56,.20)')
 ctx.fillStyle=shade;ctx.fillRect(CX-R,CY-R,2*R,2*R);ctx.restore()
 ctx.beginPath();ctx.arc(CX,CY,R+.5,0,TA);ctx.strokeStyle='rgba(205,230,192,.52)';ctx.lineWidth=1;ctx.stroke()
 const visible=locations.map(([id,name,a,b,kind])=>[id,name,kind,...proj(rot(point(a,b,1+height(d(a,b)))))]).filter(o=>o[5]>.19).sort((a,b)=>a[5]-b[5])
 for(const [id,name,kind,x,y,z] of visible){
  const hot=options&&(options.featured===id||options.featured===''+id.replace('map-',''))
  if(hot){
   const ph=Number.isFinite(options.phase)?clamp(options.phase):0;
   ctx.beginPath();ctx.arc(x,y-4,14+ph*14,0,TA);ctx.lineWidth=2;ctx.strokeStyle='rgba(255,226,146,'+(1-.70*ph)+')';ctx.stroke()
  }
  const dist=id==='harbor'?10:8
  oval(x+1,y+2,dist+1,dist*.54,'rgba(49,83,62,.31)')
  oval(x,y-3,dist+1,dist+1,'#f3e5b5')
  glyph(kind,x,y-3,dist-1)
  const labelW=id==='harbor'?48:id==='map-studio'?46:36
  const by=y+(id==='harbor'?-30:10)
  ctx.fillStyle=hot?'#f6e6af':'#365d53'
  const l=x-labelW/2,r=l+labelW,bot=by+16;
  ctx.beginPath();ctx.moveTo(l+4,by);ctx.lineTo(r-4,by);ctx.quadraticCurveTo(r,by,r,by+4);ctx.lineTo(r,bot-4);ctx.quadraticCurveTo(r,bot,r-4,bot);ctx.lineTo(l+4,bot);ctx.quadraticCurveTo(l,bot,l,bot-4);ctx.lineTo(l,by+4);ctx.quadraticCurveTo(l,by,l+4,by);ctx.closePath();ctx.fill()
  ctx.fillStyle=hot?'#475e4a':'#fff2c8';ctx.font='600 11px sans-serif';ctx.textAlign='center';ctx.fillText(name,x,by+11.5)
  dots.push({id,x,y,r:20})
  // A label can be tapped as well as the house/object marker.
  dots.push({id,x,y:by+8,r:18})
 }
 ctx.restore();return dots
}
module.exports={frame,W,H}
