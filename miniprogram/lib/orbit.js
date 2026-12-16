'use strict'
// Original miniature orbit in native Canvas. Coordinates are world-anchored.
const W=480,H=331,PI=Math.PI,TA=PI*2,CX=240,CY=166,R=123
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const landforms=[
 [.69,.08,.79,1.25,.1],[.54,-.57,.57,.67,1],[.42,.63,.57,.75,3],
 [.64,1.43,.50,.67,.9],[.38,1.99,.29,.51,2.1],[.68,2.53,.39,.54,1.1],
 [.55,-2.56,.49,.62,.6],[.29,-1.87,.37,.46,2.5],[.47,-1.53,.29,.40,3.5],[.78,-1.02,.24,.35,1.7],
 [-.54,.38,.10,.19,7],[.21,2.78,.17,.24,3],[-.32,-.87,.15,.25,3.1]
]
const locations=[
 ['harbor','晚风港',.52,-.43,'house'],
 ['map-pier','码头',-.11,-.57,'boat'],
 ['map-orchard','果园',.40,.56,'tree'],
 ['map-studio','工作室',-.10,.43,'house']
]
const d=(a,b)=>{
 let value=-2
 for(const [u,v,h,w,n] of landforms){
  const x=wrap(b-v)/w,y=(a-u)/h,t=Math.atan2(y,x)
  value=Math.max(value,1-Math.hypot(x,y)+.10*Math.sin(t*3+n)+.05*Math.cos(t*5+n))
 }
 // Coast stays near the foot of the clay cap; irregular wavy strata wrap
 // horizontally around the entire sphere rather than outlining flat patches.
 const apron=(a+.55)*.42+.033*Math.cos(b*3+.85)+.026*Math.sin(b*5-a*3)
 return Math.max(value,apron)
}
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const height=x=>.028*smooth(0,.11,x)+.040*smooth(.27,.38,x)+.044*smooth(.54,.69,x)
const point=(a,b,k=1)=>[k*Math.cos(a)*Math.sin(b),k*Math.sin(a),k*Math.cos(a)*Math.cos(b)]
const palette=[
 [-.68,[64,119,127]],[-.34,[72,142,145]],[-.13,[117,172,153]],[-.035,[172,201,159]],
 [.012,[222,203,152]],[.069,[178,139,91]],[.14,[150,112,75]],[.204,[187,146,95]],
 [.255,[169,128,82]],[.309,[200,154,109]],[.36,[184,166,100]],[.43,[145,171,85]],
 [.55,[154,181,90]],[.75,[170,193,99]],[1.4,[185,202,113]]
]
function tint(k){
 let i=1;while(i<palette.length-1&&k>palette[i][0])i++;
 const [lo,a]=palette[i-1],[hi,b]=palette[i],t=clamp((k-lo)/(hi-lo))
 return a.map((x,j)=>x+(b[j]-x)*t)
}
const mesh=[],rows=68,cols=136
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
 sky.addColorStop(0,'#fff9ee');sky.addColorStop(1,'#eee1c7');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 for(let i=0;i<55;i++){const x=(i*173.839+21)%W,y=(i*79.563+15)%H,s=i%8===0?1.3:.62;oval(x,y,s,s,i%8===0?'#fff3d2':'#efe0ba')}
 const glow=ctx.createRadialGradient(CX,CY,R*.84,CX,CY,R*1.24);glow.addColorStop(0,'rgba(179,216,172,.42)');glow.addColorStop(1,'rgba(179,216,172,0)')
 ctx.fillStyle=glow;ctx.fillRect(CX-R*1.26,CY-R*1.26,R*2.52,R*2.52)
 oval(CX+9,CY+R+12,R*.71,9,'rgba(121,105,61,.13)');ctx.save();ctx.beginPath();ctx.arc(CX,CY,R,0,TA);ctx.clip()
 const water=ctx.createRadialGradient(CX-R*.39,CY-R*.51,R*.06,CX+R*.12,CY+R*.13,R*1.2);water.addColorStop(0,'#b0d2bb');water.addColorStop(.51,'#79b9b0');water.addColorStop(1,'#316974')
 ctx.fillStyle=water;ctx.fillRect(CX-R,CY-R,2*R,2*R)
 const tiles=mesh.map(([v,vs,t,m])=>[rot(v),vs,t,m]).filter(([v])=>v[2]>.022)
 for(const [v,vs,t,m] of tiles){
  const light=.84+.21*Math.max(0,-.48*v[0]+.52*v[1]+.67*v[2])
  const rgb=t.map((n,j)=>Math.round(n*light+(j===2?4:0)))
  const alpha=.24+.75*smooth(-.27,.024,m)
  const color='rgba('+rgb.join(',')+','+alpha+')'
  poly(vs.map(p=>proj(rot(p))),color,color,.46)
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
 shade.addColorStop(0,'rgba(30,59,61,0)');shade.addColorStop(.72,'rgba(30,59,61,0)');shade.addColorStop(1,'rgba(22,50,56,.33)')
 ctx.fillStyle=shade;ctx.fillRect(CX-R,CY-R,2*R,2*R);ctx.restore()
 ctx.beginPath();ctx.arc(CX,CY,R+.5,0,TA);ctx.strokeStyle='rgba(205,230,192,.52)';ctx.lineWidth=1;ctx.stroke()
 // Raised clay-like props live in the same 3D coordinate space. Their bases can
 // cross the sphere silhouette, while back-face props stay hidden.
 const stage=Math.max(0,Math.min(3,options&&Number.isFinite(options.growth)?options.growth:0))
 const props=[
  [.89,-.45,'oak',1.72],[.75,.65,'pine',1.20],[1.11,.24,'oak',1.32],[.57,-.59,'oak',1.11],
  [.56,.88,'oak',1.04],[.27,-.74,'pine',.86],[.34,.26,'oak',.88],
  [.43,1.71,'pine',1],[-.23,1.98,'oak',.84],[.30,-2.66,'oak',.86],[-.72,-1.8,'pine',.93],
  [.68,2.53,'pine',1],[.36,-1.55,'amber',.78],[.11,-.27,'house',.92],[.40,.53,'amber',.82]
 ]
 if(stage>=1)props.push([.47,.27,'oak',.72])
 if(stage>=2)for(let i=0;i<6;i++)props.push([.05+i*.045,.14+i*.052,'step',.7+i*.032])
 if(stage>=3)props.push([.39,.16,'flower',.91],[.46,.13,'flower',.87],[.41,.22,'flower',.83])
 function pearl(x,y,r,a,b){
  const g=ctx.createRadialGradient(x-r*.28,y-r*.38,r*.07,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b)
  oval(x,y,r,r,g)
 }
 const models=props.map(([a,b,k,s])=>{
  const lift=1+height(d(a,b));
  return [k,s,proj(rot(point(a,b,lift))),proj(rot(point(a,b,lift+.14)))]
 }).filter(([, ,p])=>p[2]>.025).sort((a,b)=>a[2][2]-b[2][2])
 for(const [k,s,[x,y,z],[u,v]] of models) {
  const size=(.65+Math.min(1,z)*.38)*s, r=size*12
  const ax=u-x,ay=v-y
  const cx=x+ax*.56,cy=y+ay*.56-6*size
  oval(x+2*size,y+2*size,12*size,4*size,'rgba(75,106,57,.24)')
  if(k==='house'){
   ctx.save();ctx.translate(cx,cy);ctx.scale(size,size);glyph('house',0,0,13);ctx.restore()
  }else if(k==='step'){
   oval(x,y,5.4*size,2.8*size,'#8a815c');oval(x-.5,y-.7,4.75*size,2.35*size,'#ead2a1')
  }else if(k==='flower'){
   for(let j=0;j<5;j++){const a=j*TA/5;pearl(cx+Math.cos(a)*3.9,cy+Math.sin(a)*3.9+5*size,r*.27,'#fbe1ac','#df926e')}
   pearl(cx,cy+5*size,r*.26,'#fff3be','#c99056')
  }else{
   line([[x,y],[cx,cy]],'#8b6e45',3.5*size)
   if(k==='pine'){
    for(let i=0;i<3;i++){
     const q=1-i*.22,xx=cx+ax*.23*i,yy=cy-5*i*size+ay*.20*i
     pearl(xx,yy,r*q*.72,['#9ab46f','#b2c982','#c1d58b'][i],['#60825a','#73955c','#89a468'][i])
    }
   }else{
    const amber=k==='amber'
    pearl(cx-r*.51,cy,r*.68,amber?'#f3cc84':'#c0d287',amber?'#c08955':'#7f9f58')
    pearl(cx+r*.45,cy-r*.03,r*.71,amber?'#f1cd89':'#b2cb79',amber?'#be8656':'#6d955a')
    pearl(cx,cy-r*.55,r*.85,amber?'#ffe09d':'#d1dd91',amber?'#cb985d':'#81a658')
   }
  }
 }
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
  const l=x-labelW/2,r=l+labelW,bot=by+16
  ctx.beginPath();ctx.moveTo(l+4,by);ctx.lineTo(r-4,by);ctx.quadraticCurveTo(r,by,r,by+4);ctx.lineTo(r,bot-4);ctx.quadraticCurveTo(r,bot,r-4,bot);ctx.lineTo(l+4,bot);ctx.quadraticCurveTo(l,bot,l,bot-4);ctx.lineTo(l,by+4);ctx.quadraticCurveTo(l,by,l+4,by);ctx.closePath();ctx.fill()
  ctx.fillStyle=hot?'#475e4a':'#fff2c8';ctx.font='600 11px sans-serif';ctx.textAlign='center';ctx.fillText(name,x,by+11.5)
  dots.push({id,x,y,r:17})
  // A label can be tapped as well as the house/object marker.
  dots.push({id,x,y:by+8,r:18})
 }
 ctx.restore();return dots
}
module.exports={frame,W,H}
