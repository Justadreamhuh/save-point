// Original projected 3D terrain; no network, textures, or native plugins.
const W=480,H=420,R=148, PI=Math.PI, TA=2*PI
const v=(a,b,k=1)=>[k*Math.cos(a)*Math.sin(b),k*Math.sin(a),k*Math.cos(a)*Math.cos(b)]
// A pond, a pale shore and a meadow make one readable world at phone scale.
const mesh=[]
for(let i=0;i<24;i++)for(let j=0;j<48;j++){
  const h=PI/24,w=TA/48,a=-PI/2+i*h,b=j*w,p=a+h/2,q=b+w/2
  const area=Math.cos(q-1.15)*.69-Math.sin(p)*.82+Math.sin(q*3+p*5)*.12
  const shade=Math.sin(p*17+q*11)*3+Math.cos(q*5-p*9)*5
  const tone=area>1.02?[107+shade,171+shade,181+shade]:
    area>.89?[151+shade,201+shade,195+shade]:area>.78?[231+shade,217+shade,162+shade]:
    [175+shade,208+shade,137+shade]
  mesh.push([v(p,q),[v(a,b),v(a+h,b),v(a+h,b+w),v(a,b+w)],tone])
}
function position(id){if(id==='light')return [.29,.66];if(id==='path')return [-.36,-.08];let h=0;for(const q of id)h=(Math.imul(h,31)+q.charCodeAt(0))>>>0;return [.65*Math.sin(h*.17),h*.0037%TA]}
function frame(c,state,view,objects,flash){
let dots=[];
function rot([x,y,z]){const [a,b]=view, X=x*Math.cos(a)+z*Math.sin(a), Z=z*Math.cos(a)-x*Math.sin(a);return [X,y*Math.cos(b)-Z*Math.sin(b),y*Math.sin(b)+Z*Math.cos(b)]}
function xy([x,y,z]){let k=4/(4-z);return [W/2+R*x*k,208-R*y*k,k]}
function col(a,f){return 'rgb('+a.map(x=>Math.min(255,Math.round(x*f))).join(',')+')'}
function poly(points,fill){c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=fill;c.lineWidth=.65;c.stroke()}
function orb(x,y,r,hi,lo){let g=c.createRadialGradient(x-r*.33,y-r*.43,r*.08,x,y,r);g.addColorStop(0,hi);g.addColorStop(1,lo);c.beginPath();c.arc(x,y,r,0,TA);c.fillStyle=g;c.fill()}
function oval(x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TA);c.fillStyle=fill;c.fill()}

function object(o){let [a,b,type,id,stage]=o, n=rot(v(a,b));if(n[2]<.12)return;let [x,y,k]=xy(n),s=k*(type==='house'?23:id!==undefined?(stage?27:22):type==='tree'?14:10);c.save();c.translate(x,y);oval(0,2,s*1.14,s*.28,'#284d5740');
 if(type==='house'){
   poly([[s*.65,.025],[s*1.03,-s*.18],[s*1.03,-s*1.21],[s*.53,-s*1.41]],'#cbb180')
   poly([[-s*.83,0],[s*.82,0],[s*.81,-s],[0,-s*1.54],[-s*.82,-s]],'#f1deab')
   poly([[s*.01,-s*1.65],[s*.48,-s*1.78],[s*1.16,-s*1.11],[s*.94,-s*.95]],'#365666')
   poly([[-s*.96,-s*.95],[0,-s*1.65],[s*.94,-s*.95]],'#4c7584')
   c.fillStyle='#547791';c.fillRect(-s*.50,-s*.82,s*.69,s*.46)
   c.fillStyle=state.choices.some(x=>x.kind==='light')?'#ffd477':'#faffdc';c.fillRect(-s*.45,-s*.77,s*.57,s*.35)
   c.fillStyle='#68839b';c.fillRect(-s*.20,-s*.77,s*.04,s*.35);c.fillRect(-s*.45,-s*.63,s*.57,s*.03)
   c.fillStyle='#9c7444';c.fillRect(-s*.52,-s*.43,s*.75,s*.08)
   c.fillStyle='#745d52';c.fillRect(s*.32,-s*.60,s*.28,s*.60)
   c.fillStyle='#b48870';c.fillRect(s*.42,-s*1.62,s*.19,s*.47)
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
 if(type==='lamp'){c.fillStyle='#735d58';c.fillRect(-s*.11,-s*1.67,s*.22,s*1.67);orb(0,-s*1.6,s*.73,'#fffac6','#f2a35d')}
 if(type==='film'||type==='note'){poly([[-s*.65,0],[s*.55,0],[s*.64,-s*.95],[-s*.62,-s*1.13]],type==='film'?'#30717d':'#f4e5a6');c.fillStyle=type==='film'?'#fee8af':'#977054';for(let u=0;u<3;u++)c.fillRect(-s*.39,-s*(.29+.23*u),s*.73,s*.09)}
 if(type==='rabbit'){orb(-s*.34,-s*1.05,s*.24,'#fffef1','#c2d8ed');orb(s*.32,-s*1.10,s*.26,'#fffef1','#c2d8ed');orb(0,-s*.53,s*.64,'#fffef1','#c2d8ed');oval(-s*.23,-s*.59,s*.055,s*.06,'#0037b3');oval(s*.23,-s*.59,s*.055,s*.06,'#0037b3');oval(0,-s*.48,s*.047,s*.055,'#0037b3')}
 if(type==='butterfly'||type==='butterfly3'){oval(-s*.33,-s*.85,s*.42,s*.31,'#f6ac77');oval(s*.33,-s*.85,s*.42,s*.31,'#f7c17f');if(type==='butterfly3'){oval(-s*.30,-s*.56,s*.25,s*.2,'#f2a19b');oval(s*.30,-s*.56,s*.25,s*.2,'#f2a19b')}oval(0,-s*.75,s*.11,s*.24,'#6f4e56')}
 if(id!==undefined&&id===flash){c.strokeStyle='#fff3a0';c.lineWidth=2;c.beginPath();c.ellipse(0,0,s*1.12,s*.33,0,0,TA);c.stroke()}
 if(type==='bridge'){let cs=state.bridge?'#fae1b1':'#b87857';for(let j=0;j<7;j++){if(!state.bridge&&j>1&&j<5)continue;c.fillStyle=cs;c.fillRect(s*(j-3.5)*.29,-s*(.52-Math.abs(j-3)*.046),s*.27,s*.21)}}
 c.restore();if(id!==undefined)dots.push({x,y:y-s*.55,r:s*1.25,id})
}
function picture(){
 const g=c.createLinearGradient(0,0,0,H)
 g.addColorStop(0,state.weather==='rain'?'#829eb8':state.weather==='cloud'?'#ccdcd6':'#c9e1dc')
 g.addColorStop(.64,state.weather==='rain'?'#c2d1de':'#e8ecd5')
 g.addColorStop(1,state.weather==='rain'?'#cfdddf':'#f5ecd0')
 c.fillStyle=g;c.fillRect(0,0,W,H)
 for(let j=0;j<23;j++){let x=(j*131+35)%W,y=(j*89+16)%H;oval(x,y,2+(j%4===0),2,'#fff9dbb0')}
 oval(240,384,124,14,'#426f7218');oval(240,384,86,8,'#426f7217')
 orb(240,208,153,'#dbe9a9','#86a06c')
 mesh.forEach(([m,vs,map])=>{let n=rot(m);if(n[2]<.21)return;let bright=.76+.32*Math.max(0,n[0]*-.40+n[1]*.61+n[2]*.65);poly(vs.map(w=>xy(rot(w))),col(map,bright))})
 if(state.weather!=='rain'){oval(83,104,25,5,'#fffbe899');oval(76,101,11,6,'#fffbe899');oval(402,156,20,4,'#fffbe890');oval(408,153,10,6,'#fffbe890')}
 if(state.weather==='rain'){c.strokeStyle='#e9f3ff99';c.lineWidth=1.2;for(let n=0;n<31;n++){let x=(n*129+13)%W,y=(n*83+31)%H;c.beginPath();c.moveTo(x,y);c.lineTo(x-9,y+21);c.stroke()}}if(state.weather==='cloud'){oval(106,98,22,5,'#fafff295');oval(355,115,33,6,'#fafff295')}
 const os=[[.46,-.28,'house'],[-.04,.56,'rabbit'],[.67,-.79,'tree'],[-.19,.73,'blossom'],[.34,1.82,'tree'],[-.37,2.45,'tree'],[.54,3.01,'blossom'],[.12,-2.45,'tree'],[-.32,-1.37,'blossom'],[-.45,-.63,'tree'],[.30,.36,'blossom'],[.72,.53,'tree']]
 if(state.prop==='radio')os.push([.15,-.48,'radio','prop'])
 else os.push([.15,-.48,'lamp','prop'])
 if(state.choices.some(x=>x.kind==='light'))os.push([.29,.66,'lamp','light'])
 if(state.choices.some(x=>x.kind==='path'))os.push([-.36,-.08,'path','path'])
 for(const o of [...objects.slice(0,22),...objects.slice(22).filter(x=>x.id===flash)])os.push([...position(o.id),o.kind==='score'&&o.stage?'scoreOpen':o.kind,o.id,o.stage]); for(const x of state.choices.filter(x=>x.kind==='record'||x.kind==='carry'&&!x.finished).slice(0,6)){const [a,b]=position(x.object+'-choice');os.push([a,b,x.kind==='record'?'vinyl':'note',x.proof+'-choice'])} os.sort((a,b)=>rot(v(a[0],a[1]))[2]-rot(v(b[0],b[1]))[2]).forEach(object)
}
dots=[];picture()
return dots
}
module.exports={frame,position,W,H}
