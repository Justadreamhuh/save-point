// Original projected 3D terrain; no network, textures, or native plugins.
const W=480,H=420,R=134, PI=Math.PI, TA=2*PI
const v=(a,b,k=1)=>[k*Math.cos(a)*Math.sin(b),k*Math.sin(a),k*Math.cos(a)*Math.cos(b)]
// The coasts are part of the sphere, not a painted background. The upper shelf
// and cliff are raised geometry. A slow orbit changes both the silhouette and
// which shoreline, garden, and records the camera can see.
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const islands=[[.29,-.18,.88,.95],[.23,1.72,.56,.57],[-.29,-2.03,.71,.73],[.39,3.0,.56,.75],[-.45,1.08,.22,.26],[-.31,.78,.17,.21],[.19,-1.42,.21,.22],[-.52,-2.96,.24,.26]]
function land(a,b){
  let h=-2
  for(const [lat,lon,ra,rb] of islands)
    h=Math.max(h,1-Math.hypot((a-lat)/ra,wrap(b-lon)/rb))
  return h+Math.sin(8*b+2*a)*.057+Math.sin(7*a-4*b)*.051+Math.cos(13*a+6*b)*.025
}
function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function elevation(m){return .020*smooth(-.095,.025,m)+.032*smooth(.02,.11,m)+.057*smooth(.17,.27,m)+.059*smooth(.40,.53,m)}
const stops=[[-1,[79,146,162]],[-.20,[101,180,182]],[-.07,[154,209,193]],[-.024,[193,225,191]],[.01,[244,222,173]],[.115,[216,184,135]],[.18,[191,166,117]],[.27,[146,178,119]],[.40,[158,188,117]],[.58,[164,192,123]],[1.25,[189,204,137]]]
function tint(m){
 let i=1;while(i<stops.length-1&&m>stops[i][0])i++;
 const [lo,a]=stops[i-1],[hi,b]=stops[i];
 const t=Math.max(0,Math.min(1,(m-lo)/(hi-lo)));
 return a.map((x,j)=>x+(b[j]-x)*t)
}
const mesh=[], cols=108, rows=57
const vertex=(a,b)=>v(a,b,1+elevation(land(a,b)))
for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const h=PI/rows,w=TA/cols,a=-PI/2+i*h,b=j*w,p=a+h/2,q=b+w/2,m=land(p,q)
  const texture=Math.sin(p*29+q*18)*.9+Math.cos(q*9-p*5)*1.3
  mesh.push([v(p,q),[vertex(a,b),vertex(a+h,b),vertex(a+h,b+w),vertex(a,b+w)],tint(m).map(x=>x+texture)])
}
function position(id){
  if(id==='prop')return [.22,-.35]
  if(id==='light')return [.31,.57]
  if(id==='path')return [-.31,-.02]
  let h=0;for(const q of id)h=(Math.imul(h,31)+q.charCodeAt(0))>>>0
  return [.65*Math.sin(h*.17),h*.0037%TA]
}
// Optional camera scale. Numeric argument six is also accepted for older hosts.
function frame(c,state,view,objects,flash,options,zoom){
 const zInput=typeof zoom==='number'?zoom:typeof options==='number'?options:1
 const wide=Math.max(0,Math.min(1,zInput)), close=1-wide
 const radius=R+70*close, cy=208+36*close, globeR=radius*1.032
 const sizing=radius/R
 const active=flash&&typeof flash==='object'?flash:null
 const flashId=active?active.id:flash
 const progress=active?Math.max(0,Math.min(1,active.progress||0)):0
 const selectedKinds=new Set(Object.values(state.eventDays||{}).filter(x=>x&&x.pick).map(x=>x.pick))
 const progressKinds=new Set(Object.values(state.eventDays||{}).filter(x=>x&&x.done).map(x=>x.pick))
 const moments={advance:[.10,.12,'signpost','#fff0ae'],rest:[.29,-.20,'lamp','#ffd88d'],play:[.13,.47,'vinyl','#ffcaad']}
 const now=active&&moments[active.id]

const dots=[]
const ca=Math.cos(view[0]),sa=Math.sin(view[0]),cb=Math.cos(view[1]),sb=Math.sin(view[1])
function rot([x,y,z]){const X=x*ca+z*sa, Z=z*ca-x*sa;return [X,y*cb-Z*sb,y*sb+Z*cb]}
function xy([x,y,z]){let k=4/(4-z);return [W/2+radius*x*k,cy-radius*y*k,k]}
function col(a,f){return 'rgb('+a.map(x=>Math.min(255,Math.round(x*f))).join(',')+')'}
function poly(points,fill){c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=fill;c.lineWidth=.65;c.stroke()}
function orb(x,y,r,hi,lo){let g=c.createRadialGradient(x-r*.33,y-r*.43,r*.08,x,y,r);g.addColorStop(0,hi);g.addColorStop(1,lo);c.beginPath();c.arc(x,y,r,0,TA);c.fillStyle=g;c.fill()}
function oval(x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TA);c.fillStyle=fill;c.fill()}

// Build the cottages from solid faces in the world's tangent plane: roof,
// walls and shutters turn with the planet rather than facing the camera.
function cottage(a,b,ground,kind){
  const scale=kind==='workshop'?.76:1
  const center=v(a,b,1+elevation(ground)), up=v(a+.43,b)
  const east=[Math.cos(b),0,-Math.sin(b)]
  const south=[Math.sin(a)*Math.sin(b),-Math.cos(a),Math.sin(a)*Math.cos(b)]
  const facing=-.21
  const origin=(u,z,h)=>{
    const x=u*Math.cos(facing)-z*Math.sin(facing), y=u*Math.sin(facing)+z*Math.cos(facing)
    return rot(center.map((n,i)=>n+scale*(east[i]*x+south[i]*y+up[i]*h)))
  }
  const faces=[]
  const roof=kind==='workshop'?['#77a797','#56877d']:['#e48772','#b95652']
  const wall=kind==='workshop'?['#fff0b6','#dcc492']:['#fff0cf','#e7be91']
  const add=(pts,fill,offset=0)=>{
    const room=pts.map(([u,z,h])=>origin(u,z,h)), d=room.reduce((n,p)=>n+p[2],0)/room.length
    faces.push({d:d+offset,pts:room.map(xy),fill})
  }
  const block=(u0,u1,z0,z1,h0,h1,tones)=>{
    add([[u0,z0,h1],[u1,z0,h1],[u1,z1,h1],[u0,z1,h1]],tones[0])
    add([[u0,z1,h0],[u1,z1,h0],[u1,z1,h1],[u0,z1,h1]],tones[1])
    add([[u0,z0,h0],[u1,z0,h0],[u1,z0,h1],[u0,z0,h1]],tones[1])
    add([[u0,z0,h0],[u0,z1,h0],[u0,z1,h1],[u0,z0,h1]],tones[2])
    add([[u1,z0,h0],[u1,z1,h0],[u1,z1,h1],[u1,z0,h1]],tones[2])
  }
  block(-.129,.129,-.091,.099,0,.115,[wall[0],wall[0],wall[1]])
  block(-.135,.135,-.097,.105,0,.023,['#e5b48b','#d5a380','#b18e77'])
  const ridge=.215, eave=.108, len=.117,w=.148
  const uverts=(left)=>[[(left?-w:w),-len,eave],[0,-len,ridge],[0,len,ridge],[(left?-w:w),len,eave]]
  add(uverts(true),roof[0]);add(uverts(false),roof[1])
  const gable=z=>[[-w,z,eave],[0,z,ridge],[w,z,eave]]
  add(gable(-len),roof[1]);add(gable(len),roof[0],.008)
  // Roof-edge rim and fine shingle bands hug the sloping faces.
  for(const sign of [-1,1])for(let j=1;j<4;j++){
    const f=j/4, u=w*f*sign, h=eave+(ridge-eave)*(1-f)+.002
    const u2=u+sign*.004
    add([[u,-len,h],[u2,-len,h-.002],[u2,len,h-.002],[u,len,h]],sign<0?'#eea08b':'#c96c5f',.003)
  }
  block(.064,.097,-.050,-.013,.156,.239,['#f5caab','#bd8071','#925d58'])
  const front=(u0,u1,h0,h1,color,d=.002)=>add([[u0,.101+d,h0],[u1,.101+d,h0],[u1,.101+d,h1],[u0,.101+d,h1]],color,.01)
  front(.021,.085,.020,.099,'#985f59')
  front(.030,.077,.022,.089,'#c88971',.003)
  front(.064,.070,.050,.055,'#f5dc9d',.004)
  front(-.105,-.023,.045,.096,'#966b64')
  front(-.095,-.033,.053,.087,(state.choices.some(x=>x.kind==='light')||(selectedKinds.has('rest')&&(!now||flashId!=='rest'||progress>.48)))?'#ffe093':'#9fc3bf',.003)
  front(-.069,-.061,.054,.087,'#fff0ce',.004)
  front(-.095,-.033,.069,.075,'#fff0ce',.004)
  front(-.110,-.020,.038,.045,'#b07a60',.005)
  faces.sort((x,y)=>x.d-y.d).forEach(f=>poly(f.pts,f.fill))
}
function object(o){let [a,b,type,id,stage]=o, ground=land(a,b), base=rot(v(a,b));if(base[2]<(id===undefined?.03:.17))return;
 let n=rot(v(a,b,1+elevation(ground))),[x,y,k]=xy(n);
 if(type==='house'||type==='workshop'){
   oval(x,y+4,k*25*sizing,k*7*sizing,'#52675838');cottage(a,b,ground,type);return
 }
 let s=k*sizing*(type==='house'?25:type==='crown'?20:id!==undefined?(stage?24:19):type==='tree'?13:10);c.save();c.translate(x,y);oval(0,2,s*1.06,s*.27,'#183d5550')
 if(ground<-.05&&id!==undefined&&type!=='path'){
   oval(0,2,s*.92,s*.28,'#a7e3de')
   poly([[-s*.69,-s*.13],[s*.69,-s*.13],[s*.48,s*.23],[-s*.48,s*.23]],'#947654')
   oval(0,-s*.13,s*.68,s*.165,'#dbc08b')
 }
 if(type==='crown'){
   poly([[-s*.19,0],[s*.18,0],[s*.12,-s*1.20],[-s*.07,-s*1.28]],'#887260')
   c.strokeStyle='#8e725d';c.lineWidth=s*.095;c.beginPath();c.moveTo(-2,-s*.54);c.lineTo(-s*.57,-s*1.33);c.moveTo(2,-s*.69);c.lineTo(s*.58,-s*1.45);c.stroke()
   orb(s*.30,-s*1.55,s*.76,'#e1c587','#af9c67')
   orb(-s*.52,-s*1.39,s*.62,'#e8cf94','#b59b67')
   orb(-s*.06,-s*1.91,s*.71,'#f0dca2','#bca06d')
   for(let j=0;j<8;j++)oval(s*.16*Math.sin(j*2),-s*(.18+.075*j),s*.044,s*.027,'#d9a572')
 }
 if(type==='sail'){
   oval(0,0,s*.94,s*.19,'#d8eee2');poly([[-s*.71,-s*.16],[s*.71,-s*.16],[s*.37,s*.13],[-s*.48,s*.13]],'#a76c5d')
   poly([[-s*.57,-s*.30],[s*.01,-s*1.55],[s*.01,-s*.30]],'#f8e8c5')
   poly([[s*.13,-s*1.27],[s*.64,-s*.29],[s*.13,-s*.29]],'#c8e0da')
 }
 if(type==='garden'){
   for(let j=0;j<3;j++){const yy=j*s*.18;oval(0,yy,s*.85,s*.13,'#987259')
     for(let i=0;i<4;i++)orb(s*(-.58+i*.37),yy-s*.075,s*.13,'#edf2ad',j===1?'#da9875':'#8ca565')}
 }
 if(type==='steps'){
   for(let j=0;j<6;j++){const yy=(j-2.5)*s*.16,xx=Math.sin(j*.66)*s*.16;oval(xx,yy,s*.52,s*.15,j%2?'#cbb294':'#e8cb9d')}
 }

 if(type==='fence'){
   c.fillStyle='#b48765';c.fillRect(-s*.90,-s*.43,s*1.80,s*.10);c.fillRect(-s*.90,-s*.22,s*1.80,s*.09)
   for(let j=0;j<4;j++){
     let xx=s*(-.82+j*.55)
     poly([[xx-s*.066,0],[xx+s*.069,0],[xx+s*.069,-s*.54],[xx,-s*.64],[xx-s*.066,-s*.55]],'#f6d6a4')
   }
 }
 if(type==='mailbox'){
   c.fillStyle='#9a795d';c.fillRect(-s*.10,-s*.72,s*.2,s*.74)
   oval(0,-s*.72,s*.42,s*.25,'#bd624e')
   c.fillStyle='#dc8767';c.fillRect(-s*.40,-s*.94,s*.80,s*.23)
   c.fillStyle='#f4d8a9';c.fillRect(-s*.21,-s*.90,s*.29,s*.054)
 }
 if(type==='pier'){
   c.fillStyle='#8c6e58';for(const [a,b] of [[-.49,.18],[.54,.18],[-.3,.44],[.71,.43]])c.fillRect(s*a,s*b,s*.13,s*.38)
   const deck=[[-s*.63,-s*.16],[s*.28,-s*.35],[s*.83,s*.30],[-s*.11,s*.49]]
   poly(deck,'#c9aa7b');c.strokeStyle='#927556';c.lineWidth=s*.034
   for(let i=1;i<6;i++){const n=i/6; c.beginPath();c.moveTo(deck[0][0]+(deck[3][0]-deck[0][0])*n,deck[0][1]+(deck[3][1]-deck[0][1])*n);c.lineTo(deck[1][0]+(deck[2][0]-deck[1][0])*n,deck[1][1]+(deck[2][1]-deck[1][1])*n);c.stroke()}
 }
 if(type==='signpost'){
   c.fillStyle='#8b684e';c.fillRect(-s*.17,-s*1.03,s*.15,s*1.05);c.fillRect(s*.17,-s*.97,s*.15,s*1.01)
   poly([[-s*.53,-s*1.19],[s*.34,-s*1.13],[s*.66,-s*.87],[s*.33,-s*.68],[-s*.53,-s*.76]],'#eac48c')
   c.fillStyle='#9e7756';c.fillRect(-s*.33,-s*.98,s*.57,s*.065)
 }
 if(type==='music'){
   c.strokeStyle='#f0b56b';c.lineWidth=s*.089;c.beginPath();c.moveTo(-s*.28,-s*.62);c.lineTo(-s*.28,-s*1.28);c.lineTo(s*.34,-s*1.45);c.lineTo(s*.34,-s*.88);c.stroke()
   oval(-s*.42,-s*.58,s*.19,s*.12,'#eaa263');oval(s*.2,-s*.84,s*.18,s*.12,'#eaa263')
 }
 if(type==='path'){for(let j=0;j<6;j++)oval((j-2.5)*s*.36,-j*s*.085,s*.25,s*.18,'#edce91')}
 if(type==='vinyl'){orb(0,-s*.62,s*.69,'#547185','#1f394a');orb(0,-s*.62,s*.23,'#ffcc94','#dd825a')}
 if(type==='ticket'){poly([[-s*.74,-s*.1],[s*.66,0],[s*.75,-s*.83],[-s*.64,-s*.95]],'#f8c897');c.fillStyle='#98654e';c.fillRect(-s*.43,-s*.60,s*.76,s*.11)}
 if(type==='radio'){c.fillStyle='#435c74';c.fillRect(-s*.76,-s*1.0,s*1.52,s*.91);orb(-s*.38,-s*.59,s*.22,'#fde4ab','#91a59e');c.fillStyle='#eebb88';c.fillRect(s*.04,-s*.64,s*.51,s*.16)}
 if(type==='score'||type==='scoreOpen'){
   poly([[-s*.79,0],[s*.75,0],[s*.64,-s],[0,-s*.89],[-s*.69,-s]],type==='score'?'#446793':'#fff2c8')
   c.fillStyle=type==='score'?'#f7e3b3':'#9e7d58'
   const rows=type==='score'?2:4
   for(let j=0;j<rows;j++){
     if(type==='score')c.fillRect(-s*.37,-s*(.65-j*.15),s*(.76-j*.31),s*.065)
     else{c.fillRect(-s*.59,-s*(.70-j*.11),s*.44,s*.032);c.fillRect(s*.11,-s*(.70-j*.11),s*.43,s*.032)}
   }
   if(type==='scoreOpen'){c.fillStyle='#8d624e';c.fillRect(s*.55,-s*.19,s*.62,s*.26)}
 }
 if(type==='tree'){
   poly([[-s*.15,0],[s*.17,0],[s*.11,-s*1.34],[-s*.10,-s*1.36]],'#a28160')
   const g=c.createRadialGradient(-s*.35,-s*1.74,1,0,-s*1.47,s*1.04)
   g.addColorStop(0,'#d9eb98');g.addColorStop(1,'#6fa578')
   c.beginPath();c.moveTo(-s*.8,-s*1.12)
   c.bezierCurveTo(-s*1.25,-s*1.44,-s*.61,-s*2.22,0,-s*2.18)
   c.bezierCurveTo(s*.64,-s*2.3,s*1.19,-s*1.37,s*.83,-s*1.02)
   c.bezierCurveTo(s*.48,-s*.72,-s*.51,-s*.79,-s*.8,-s*1.12)
   c.fillStyle=g;c.fill()
   for(const [u,h] of [[-.57,1.24],[.33,1.52],[.11,1.02]])orb(u*s,-h*s,.116*s,'#ffcb85','#e37e61')
 }
 if(type==='stone'){
   poly([[-s*.66,-s*.06],[-s*.58,-s*.49],[-s*.09,-s*.84],[s*.55,-s*.61],[s*.71,-s*.26],[s*.33,s*.06]],'#839094')
   poly([[-s*.62,-s*.31],[-s*.50,-s*.53],[-s*.09,-s*.83],[s*.54,-s*.62],[s*.36,-s*.32],[-s*.09,-s*.23]],'#e7e7d6')
 }
 if(type==='blossom'){
   for(let j=0;j<5;j++){const xx=s*(j-2)*.29, yy=-s*(.15+((j*7)%5)*.08);oval(xx,yy,s*.125,s*.115,j%3===0?'#ffb7a3':'#fff6c5')}
 }
 if(type==='lamp'){
   c.fillStyle='#785952';c.fillRect(-s*.075,-s*1.25,s*.15,s*1.25)
   oval(0,0,s*.38,s*.13,'#7b615b')
   poly([[-s*.36,-s*1.46],[s*.32,-s*1.46],[s*.58,-s*.84],[-s*.59,-s*.84]],'#efab62')
   oval(0,-s*.84,s*.58,s*.115,'#ffd991')
   orb(0,-s*.88,s*.16,'#fff9d4','#fbbd74')
 }
 if(type==='film'||type==='note'){poly([[-s*.65,0],[s*.55,0],[s*.64,-s*.95],[-s*.62,-s*1.13]],type==='film'?'#30717d':'#f4e5a6');c.fillStyle=type==='film'?'#fee8af':'#977054';for(let u=0;u<3;u++)c.fillRect(-s*.39,-s*(.29+.23*u),s*.73,s*.09)}
 if(type==='rabbit'){orb(-s*.34,-s*1.05,s*.24,'#fffef1','#c2d8ed');orb(s*.32,-s*1.10,s*.26,'#fffef1','#c2d8ed');orb(0,-s*.53,s*.64,'#fffef1','#c2d8ed');oval(-s*.23,-s*.59,s*.055,s*.06,'#0037b3');oval(s*.23,-s*.59,s*.055,s*.06,'#0037b3');oval(0,-s*.48,s*.047,s*.055,'#0037b3')}
 if(type==='butterfly'||type==='butterfly3'){oval(-s*.33,-s*.85,s*.42,s*.31,'#f6ac77');oval(s*.33,-s*.85,s*.42,s*.31,'#f7c17f');if(type==='butterfly3'){oval(-s*.30,-s*.56,s*.25,s*.2,'#f2a19b');oval(s*.30,-s*.56,s*.25,s*.2,'#f2a19b')}oval(0,-s*.75,s*.11,s*.24,'#6f4e56')}
 if(!active&&id!==undefined&&id===flashId){c.strokeStyle='#fff3a0';c.lineWidth=2;c.beginPath();c.ellipse(0,0,s*1.12,s*.33,0,0,TA);c.stroke()}
 if(type==='bridge'){let cs=state.bridge?'#fae1b1':'#b87857';for(let j=0;j<7;j++){if(!state.bridge&&j>1&&j<5)continue;c.fillStyle=cs;c.fillRect(s*(j-3.5)*.29,-s*(.52-Math.abs(j-3)*.046),s*.27,s*.21)}}
 c.restore();if(id!==undefined)dots.push({x,y:y-s*.55,r:s*1.25,id})
}
function picture(){
 const rainy=state.weather==='rain', cloudy=state.weather==='cloud'
 const g=c.createLinearGradient(0,0,0,H)
 const mix=(a,b)=>col(a.map((x,i)=>x+(b[i]-x)*close),1)
 g.addColorStop(0,rainy?'#596c86':cloudy?'#829aa0':mix([164,203,235],[232,213,173]))
 g.addColorStop(.56,rainy?'#8ca3b6':cloudy?'#b2c7c5':mix([218,235,239],[242,233,205]))
 g.addColorStop(1,rainy?'#b7c8c8':cloudy?'#e4e7d7':mix([255,241,216],[161,199,174]))
 c.fillStyle=g;c.fillRect(0,0,W,H)
 for(let j=0;j<41;j++){
   const x=(j*113+16)%W,y=(j*73+23)%H
   oval(x,y,j%6===0?1.65:.85,j%6===0?1.65:.85,j%3===0?'#fff4cfbf':'#f9fcff7f')
 }
 for(const [x,y,r] of [[77,82,1],[407,119,.72],[105,335,.48],[430,302,.35]]){
   oval(x,y,r*35,r*5,'#fdfeef99');oval(x-9*r,y-3*r,18*r,7*r,'#fdfeef99');oval(x+9*r,y-7*r,15*r,10*r,'#fdfeef9c')
 }
 oval(240,cy+globeR+38,globeR*.86,12,'#405c8017');oval(240,cy+globeR+38,globeR*.57,7,'#30476911')
 orb(240,cy,globeR+8,'#f4edd8','#bed8c93d')
 orb(240,cy,globeR,'#c6e5d6','#598f9c')
 const surface=mesh.map(([m,vs,tone])=>[rot(m),vs,tone]).filter(([n])=>n[2]>.13).sort((a,b)=>a[0][2]-b[0][2])
 for(const [n,vs,tone] of surface){
   const bright=(rainy?.82:cloudy?.93:1.02)*(.78+.29*Math.max(0,n[0]*-.49+n[1]*.65+n[2]*.59))
   poly(vs.map(w=>xy(rot(w))),col(tone,bright))
 }
 // A continuous ribbon on the terrain, rather than block-coloured path cells.
 const road=(a,b)=>rot(v(a,b,1+elevation(land(a,b))+.003))
 const sides=(p,w)=>{
   const mid=-.07+.235*Math.sin((p+.08)*4)
   return [road(p,mid-w),road(p,mid+w)]
 }
 for(let i=0;i<54;i++){
   const la=-.31+i*.014, lb=la+.015, width=.047+.012*Math.sin(i*.11)
   const pts=[...sides(la,width),...sides(lb,width).reverse()]
   if(pts.some(n=>n[2]<.28))continue
   const blend=.95+Math.sin(i*.1)*.035
   poly(pts.map(xy),col([238,211,156],blend*(rainy?.82:1)))
 }
 for(let j=0;j<70;j++){
   const a=-1.35+((j*79)%997)/997*2.7,b=((j*211)%991)/991*TA
   if(land(a,b)>-.037)continue
   const n=rot(v(a,b,1.003))
   if(n[2]<.30)continue
   const [x,y,k]=xy(n)
   oval(x,y,k*sizing*(j%4===0?4.4:2.3),k*.62,'#dbf5e364')
 }
 if(state.weather==='rain'){c.strokeStyle='#e9f3ff99';c.lineWidth=1.2;for(let n=0;n<31;n++){let x=(n*129+13)%W,y=(n*83+31)%H;c.beginPath();c.moveTo(x,y);c.lineTo(x-9,y+21);c.stroke()}}if(state.weather==='cloud'){oval(106,98,22,5,'#fafff295');oval(355,115,33,6,'#fafff295')}
 const os=[
   [.47,-.10,'house'],[.53,-.56,'tree'],[.26,.53,'crown'],[.05,-.67,'tree'],
   [.32,.31,'garden'],[.18,.02,'mailbox'],[.19,.37,'fence'],[-.05,.29,'steps'],[-.40,-.30,'pier'],
   [-.03,-.22,'rabbit'],[-.32,-.75,'sail'],[-.46,.83,'sail'],
   [-.22,1.72,'tree'],[.12,2.02,'crown'],[.38,1.72,'garden'],
   [-.21,-1.94,'crown'],[-.37,-2.43,'tree'],[-.46,-1.91,'rabbit'],[.48,2.92,'workshop'],
   [.53,.31,'blossom'],[.35,-.57,'blossom'],[.02,.54,'blossom'],[.35,1.91,'workshop'],[.20,1.64,'tree'],[-.43,-2.02,'garden'],[-.62,-2.02,'tree'],[.38,2.58,'tree'],[-.49,1.06,'tree'],[.17,-1.42,'tree'],[-.40,.60,'sail']]
 for(const [id,[a,b,kind]] of Object.entries(moments)){
   if(!selectedKinds.has(id)&&(!now||id!==flashId))continue
   const reveal=id===flashId&&now?progress:1
   const done=progressKinds.has(id)
   if(reveal>.37)os.push([a,b,kind,'event-'+id,0])
   if(id==='advance'&&reveal>.68&&done)os.push([a-.04,b+.08,'path',undefined,0])
   if(id==='rest')for(let j=0;j<4;j++)if(reveal>.46+j*.10)os.push([a-.046*j,b+.025*j,'blossom',undefined,0])
   if(id==='rest'&&reveal>.74&&done)os.push([a+.05,b-.09,'blossom',undefined,0])
   if(id==='play'&&reveal>.66&&done)os.push([a+.034,b+.07,'music',undefined,0])
 }
 os.push([...position('prop'),state.prop==='radio'?'radio':'lamp','prop'])
 if(state.choices.some(x=>x.kind==='light'))os.push([...position('light'),'lamp','light'])
 if(state.choices.some(x=>x.kind==='path'))os.push([...position('path'),'path','path'])
 for(const o of [...objects.slice(0,22),...objects.slice(22).filter(x=>x.id===flashId)])os.push([...position(o.id),o.kind==='score'&&o.stage?'scoreOpen':o.kind,o.id,o.stage]); for(const x of state.choices.filter(x=>x.kind==='record'||x.kind==='carry'&&!x.finished).slice(0,6)){const [a,b]=position(x.object+'-choice');os.push([a,b,x.kind==='record'?'vinyl':'note',x.proof+'-choice'])} os.sort((a,b)=>rot(v(a[0],a[1]))[2]-rot(v(b[0],b[1]))[2]).forEach(object)
}
picture()
if(now){
 const [lat,lon,,color]=now, n=rot(v(lat,lon,1+elevation(land(lat,lon))))
 if(n[2]>0.17){
  const [x,y]=xy(n), rise=1-Math.min(1,progress/.44), melt=1-Math.max(0,progress-.62)/.38
  c.save();c.globalAlpha=Math.max(0,melt)
  if(rise>0){for(let i=0;i<7;i++){const q=Math.min(1,rise+i*.038);oval(x+Math.sin(q*5)*42*q,y-140*q,5-i*.54,5-i*.54,color)}}
  else {const f=Math.min(1,(progress-.44)/.56);c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();c.ellipse(x,y,9+47*f,4+15*f,0,0,TA);c.stroke()
    for(let i=0;i<9;i++){const ang=i*TA/9+f*.8;oval(x+Math.cos(ang)*(12+48*f),y+Math.sin(ang)*f*21-f*36,2.8,2.8,color)}
  }
  c.restore()
 }
}
return dots
}
module.exports={frame,position,W,H}
