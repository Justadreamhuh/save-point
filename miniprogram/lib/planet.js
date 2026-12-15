// Original projected 3D terrain; no network, textures, or native plugins.
const W=480,H=420,R=134, PI=Math.PI, TA=2*PI
const v=(a,b,k=1)=>[k*Math.cos(a)*Math.sin(b),k*Math.sin(a),k*Math.cos(a)*Math.cos(b)]
// The coasts are part of the sphere, not a painted background. The upper shelf
// and cliff are raised geometry. A slow orbit changes both the silhouette and
// which shoreline, garden, and records the camera can see.
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const islands=[[.29,-.18,.88,.98],[.20,1.77,.58,.65],[-.25,-2.03,.81,.94],[.39,3.0,.63,.95]]
function land(a,b){
  let h=-2
  for(const [lat,lon,ra,rb] of islands)
    h=Math.max(h,1-Math.hypot((a-lat)/ra,wrap(b-lon)/rb))
  return h+Math.sin(8*b+2*a)*.057+Math.sin(7*a-4*b)*.051+Math.cos(13*a+6*b)*.025
}
function elevation(m){return m>.34?.15:m>.27?.07:m>.02?.047:m>-.07?.013:0}
const palette=[[91,164,186],[119,197,199],[177,222,205],[237,205,143],[186,128,97],[158,187,110],[216,170,122],[189,211,131]]
function tint(m){
  return palette[m<-.29?0:m<-.17?1:m<-.065?2:m<.035?3:m<.092?4:m<.27?5:m<.34?6:7]
}
const mesh=[], cols=62, rows=34
const vertex=(a,b)=>v(a,b,1+elevation(land(a,b)))
for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const h=PI/rows,w=TA/cols,a=-PI/2+i*h,b=j*w,p=a+h/2,q=b+w/2,m=land(p,q)
  const texture=Math.sin(p*29+q*18)*1.8+Math.cos(q*9-p*5)*2.4
  mesh.push([v(p,q),[vertex(a,b),vertex(a+h,b),vertex(a+h,b+w),vertex(a,b+w)],tint(m).map(x=>x+texture)])
}
function position(id){
  if(id==='prop')return [.22,-.35]
  if(id==='light')return [.31,.57]
  if(id==='path')return [-.31,-.02]
  let h=0;for(const q of id)h=(Math.imul(h,31)+q.charCodeAt(0))>>>0
  return [.65*Math.sin(h*.17),h*.0037%TA]
}
function frame(c,state,view,objects,flash){
const dots=[]
const ca=Math.cos(view[0]),sa=Math.sin(view[0]),cb=Math.cos(view[1]),sb=Math.sin(view[1])
function rot([x,y,z]){const X=x*ca+z*sa, Z=z*ca-x*sa;return [X,y*cb-Z*sb,y*sb+Z*cb]}
function xy([x,y,z]){let k=4/(4-z);return [W/2+R*x*k,208-R*y*k,k]}
function col(a,f){return 'rgb('+a.map(x=>Math.min(255,Math.round(x*f))).join(',')+')'}
function poly(points,fill){c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=fill;c.lineWidth=.65;c.stroke()}
function orb(x,y,r,hi,lo){let g=c.createRadialGradient(x-r*.33,y-r*.43,r*.08,x,y,r);g.addColorStop(0,hi);g.addColorStop(1,lo);c.beginPath();c.arc(x,y,r,0,TA);c.fillStyle=g;c.fill()}
function oval(x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TA);c.fillStyle=fill;c.fill()}

function object(o){let [a,b,type,id,stage]=o, ground=land(a,b), base=rot(v(a,b));if(base[2]<(id===undefined?.03:.17))return;
 let n=rot(v(a,b,1+elevation(ground))),[x,y,k]=xy(n),s=k*(type==='house'?25:type==='crown'?26:id!==undefined?(stage?27:22):type==='tree'?13:10);c.save();c.translate(x,y);oval(0,2,s*1.06,s*.27,'#183d5550')
 if(ground<-.05&&id!==undefined&&type!=='path'){
   oval(0,2,s*.92,s*.28,'#a7e3de')
   poly([[-s*.69,-s*.13],[s*.69,-s*.13],[s*.48,s*.23],[-s*.48,s*.23]],'#947654')
   oval(0,-s*.13,s*.68,s*.165,'#dbc08b')
 }
 if(type==='crown'){
   poly([[-s*.19,0],[s*.18,0],[s*.12,-s*1.20],[-s*.07,-s*1.28]],'#887260')
   c.strokeStyle='#8e725d';c.lineWidth=s*.095;c.beginPath();c.moveTo(-2,-s*.54);c.lineTo(-s*.57,-s*1.33);c.moveTo(2,-s*.69);c.lineTo(s*.58,-s*1.45);c.stroke()
   orb(s*.30,-s*1.55,s*.76,'#f9ce9a','#cf8872')
   orb(-s*.52,-s*1.39,s*.62,'#fee8aa','#df9c72')
   orb(-s*.06,-s*1.91,s*.71,'#ffe9b0','#dfa284')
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

 if(type==='house'){
   poly([[s*.65,.025],[s*1.03,-s*.18],[s*1.03,-s*1.21],[s*.53,-s*1.41]],'#cbb180')
   poly([[-s*.83,0],[s*.82,0],[s*.81,-s],[0,-s*1.54],[-s*.82,-s]],'#f1deab')
   poly([[s*.01,-s*1.65],[s*.48,-s*1.78],[s*1.16,-s*1.11],[s*.94,-s*.95]],'#365666')
   poly([[-s*.96,-s*.95],[0,-s*1.65],[s*.94,-s*.95]],'#37587c')
   for(let j=0;j<4;j++){const y=-s*(1.02+.14*j),w=s*(.83-.17*j);c.strokeStyle='#5b7994';c.lineWidth=.7;c.beginPath();c.moveTo(-w,y);c.lineTo(w,y);c.stroke()}
   poly([[-s*1.02,-s*.97],[s*.95,-s*.97],[s*.86,-s*.89],[-s*.9,-s*.89]],'#233e5c')
   c.fillStyle='#547791';c.fillRect(-s*.50,-s*.82,s*.69,s*.46)
   c.fillStyle=state.choices.some(x=>x.kind==='light')?'#ffd477':'#faffdc';c.fillRect(-s*.45,-s*.77,s*.57,s*.35)
   c.fillStyle='#68839b';c.fillRect(-s*.20,-s*.77,s*.04,s*.35);c.fillRect(-s*.45,-s*.63,s*.57,s*.03)
   c.fillStyle='#9c7444';c.fillRect(-s*.52,-s*.43,s*.75,s*.08)
   c.fillStyle='#745d52';c.fillRect(s*.32,-s*.60,s*.28,s*.60)
   c.fillStyle='#805f63';c.fillRect(s*.42,-s*1.62,s*.19,s*.47)
   c.fillStyle='#eec98d';c.fillRect(s*.61,-s*.35,s*.08,s*.05)
   for(let j=0;j<3;j++)oval(s*(.39+j*.17),s*(.13+j*.10),s*.115,s*.065,'#e6cc97')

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
 if(type==='tree'||type==='tree3'){c.fillStyle='#927b57';c.fillRect(-s*.13,-s*1.25,s*.25,s*1.3);orb(0,-s*1.48,s*.76,'#fbf6ab','#78a771');orb(-s*.46,-s*1.20,s*.43,'#f4f3b3','#9fbb75');if(type==='tree3')orb(s*.62,-s*1.33,s*.55,'#fff4b8','#78a771')}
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
 if(id!==undefined&&id===flash){c.strokeStyle='#fff3a0';c.lineWidth=2;c.beginPath();c.ellipse(0,0,s*1.12,s*.33,0,0,TA);c.stroke()}
 if(type==='bridge'){let cs=state.bridge?'#fae1b1':'#b87857';for(let j=0;j<7;j++){if(!state.bridge&&j>1&&j<5)continue;c.fillStyle=cs;c.fillRect(s*(j-3.5)*.29,-s*(.52-Math.abs(j-3)*.046),s*.27,s*.21)}}
 c.restore();if(id!==undefined)dots.push({x,y:y-s*.55,r:s*1.25,id})
}
function picture(){
 const rainy=state.weather==='rain', cloudy=state.weather==='cloud'
 const g=c.createLinearGradient(0,0,0,H)
 g.addColorStop(0,rainy?'#596c86':cloudy?'#829aa0':'#9eb8d3')
 g.addColorStop(.56,rainy?'#8ca3b6':cloudy?'#b2c7c5':'#d5dfe7')
 g.addColorStop(1,rainy?'#b7c8c8':cloudy?'#e4e7d7':'#f3e8d5')
 c.fillStyle=g;c.fillRect(0,0,W,H)
 for(let j=0;j<41;j++){
   const x=(j*113+16)%W,y=(j*73+23)%H
   oval(x,y,j%6===0?1.65:.85,j%6===0?1.65:.85,j%3===0?'#fff4cfbf':'#f9fcff7f')
 }
 for(const [x,y,r] of [[77,82,1],[407,119,.72],[105,335,.48],[430,302,.35]]){
   oval(x,y,r*35,r*5,'#fdfeef99');oval(x-9*r,y-3*r,18*r,7*r,'#fdfeef99');oval(x+9*r,y-7*r,15*r,10*r,'#fdfeef9c')
 }
 oval(240,386,121,12,'#405c8020');oval(240,386,80,7,'#30476916')
 orb(240,208,138,'#bee7dd','#588eaa')
 const surface=mesh.map(([m,vs,tone])=>[rot(m),vs,tone]).filter(([n])=>n[2]>.19).sort((a,b)=>a[0][2]-b[0][2])
 for(const [n,vs,tone] of surface){
   const bright=(rainy?.82:cloudy?.9:.99)*(.72+.37*Math.max(0,n[0]*-.46+n[1]*.60+n[2]*.66))
   poly(vs.map(w=>xy(rot(w))),col(tone,bright))
 }
 for(let j=0;j<70;j++){
   const a=-1.35+((j*79)%997)/997*2.7,b=((j*211)%991)/991*TA
   if(land(a,b)>-.07)continue
   const n=rot(v(a,b,1.003))
   if(n[2]<.30)continue
   const [x,y,k]=xy(n)
   oval(x,y,k*(j%4===0?4.3:2.4),k*.65,'#dbf5e36e')
 }
 if(state.weather==='rain'){c.strokeStyle='#e9f3ff99';c.lineWidth=1.2;for(let n=0;n<31;n++){let x=(n*129+13)%W,y=(n*83+31)%H;c.beginPath();c.moveTo(x,y);c.lineTo(x-9,y+21);c.stroke()}}if(state.weather==='cloud'){oval(106,98,22,5,'#fafff295');oval(355,115,33,6,'#fafff295')}
 const os=[
   [.43,-.08,'house'],[.51,-.63,'crown'],[.28,.44,'tree'],[.13,-.69,'tree'],
   [.34,.23,'garden'],[-.05,.25,'steps'],[.05,-.20,'rabbit'],[-.32,-.75,'sail'],[-.46,.83,'sail'],
   [-.22,1.72,'tree'],[.12,2.02,'crown'],[.38,1.72,'garden'],
   [-.21,-1.94,'crown'],[-.37,-2.43,'tree'],[-.46,-1.91,'rabbit'],[.48,2.92,'house'],
   [.53,.31,'blossom'],[.35,-.57,'blossom'],[.02,.54,'blossom']]
 os.push([...position('prop'),state.prop==='radio'?'radio':'lamp','prop'])
 if(state.choices.some(x=>x.kind==='light'))os.push([...position('light'),'lamp','light'])
 if(state.choices.some(x=>x.kind==='path'))os.push([...position('path'),'path','path'])
 for(const o of [...objects.slice(0,22),...objects.slice(22).filter(x=>x.id===flash)])os.push([...position(o.id),o.kind==='score'&&o.stage?'scoreOpen':o.kind,o.id,o.stage]); for(const x of state.choices.filter(x=>x.kind==='record'||x.kind==='carry'&&!x.finished).slice(0,6)){const [a,b]=position(x.object+'-choice');os.push([a,b,x.kind==='record'?'vinyl':'note',x.proof+'-choice'])} os.sort((a,b)=>rot(v(a[0],a[1]))[2]-rot(v(b[0],b[1]))[2]).forEach(object)
}
picture()
return dots
}
module.exports={frame,position,W,H}
