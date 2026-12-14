// Original projected 3D terrain; no network, textures, or native plugins.
const W=480,H=420,R=132, PI=Math.PI, TA=2*PI
const v=(a,b,k=1)=>[k*Math.cos(a)*Math.sin(b),k*Math.sin(a),k*Math.cos(a)*Math.cos(b)]
const mesh=[];for(let a=0;a<20;a++)for(let b=0;b<38;b++){let p=-PI/2+a*PI/20,q=b*TA/38,h=PI/20,w=TA/38;mesh.push([v(p+h/2,q+w/2),[v(p,q),v(p+h,q),v(p+h,q+w),v(p,q+w)],Math.sin(q*4+Math.sin(p*5)*1.6)+Math.cos(p*7-q*2)*.8])}
function position(id){if(id==='light')return [.29,.66];if(id==='path')return [-.36,-.08];let h=0;for(const q of id)h=(Math.imul(h,31)+q.charCodeAt(0))>>>0;return [.65*Math.sin(h*.17),h*.0037%TA]}
function frame(c,state,view,objects,flash){
let dots=[];
function rot([x,y,z]){const [a,b]=view, X=x*Math.cos(a)+z*Math.sin(a), Z=z*Math.cos(a)-x*Math.sin(a);return [X,y*Math.cos(b)-Z*Math.sin(b),y*Math.sin(b)+Z*Math.cos(b)]}
function xy([x,y,z]){let k=4/(4-z);return [W/2+R*x*k,208-R*y*k,k]}
function col(hex,f){let a=hex.slice(1).match(/../g).map(x=>Math.min(255,Math.round(parseInt(x,16)*f)));return 'rgb('+a.join(',')+')'}
function poly(points,fill){c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=fill;c.lineWidth=.65;c.stroke()}
function orb(x,y,r,hi,lo){let g=c.createRadialGradient(x-r*.33,y-r*.43,r*.08,x,y,r);g.addColorStop(0,hi);g.addColorStop(1,lo);c.beginPath();c.arc(x,y,r,0,TA);c.fillStyle=g;c.fill()}
function oval(x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TA);c.fillStyle=fill;c.fill()}

function object(o){let [a,b,type,id,stage]=o, n=rot(v(a,b));if(n[2]<.12)return;let [x,y,k]=xy(n),s=k*(type==='house'?20:stage?15:11);c.save();c.translate(x,y);oval(0,2,s*1.14,s*.28,'#284d5740');
 if(type==='house'){
   poly([[s*.65,.025],[s*1.03,-s*.18],[s*1.03,-s*1.21],[s*.53,-s*1.41]],'#cbb180')
   poly([[-s*.83,0],[s*.82,0],[s*.81,-s],[0,-s*1.54],[-s*.82,-s]],'#f1deab')
   poly([[s*.01,-s*1.65],[s*.48,-s*1.78],[s*1.16,-s*1.11],[s*.94,-s*.95]],'#274571')
   poly([[-s*.96,-s*.95],[0,-s*1.65],[s*.94,-s*.95]],'#355b8b')
   c.fillStyle='#547791';c.fillRect(-s*.50,-s*.82,s*.69,s*.46)
   c.fillStyle=state.choices.some(x=>x.kind==='light')?'#ffd477':'#faffdc';c.fillRect(-s*.45,-s*.77,s*.57,s*.35)
   c.fillStyle='#68839b';c.fillRect(-s*.20,-s*.77,s*.04,s*.35);c.fillRect(-s*.45,-s*.63,s*.57,s*.03)
   c.fillStyle='#9c7444';c.fillRect(-s*.52,-s*.43,s*.75,s*.08)
   c.fillStyle='#745d52';c.fillRect(s*.32,-s*.60,s*.28,s*.60)
 }
 if(type==='path'){for(let j=0;j<6;j++)oval((j-2.5)*s*.36,-j*s*.085,s*.25,s*.18,'#edce91')}
 if(type==='vinyl'){orb(0,-s*.62,s*.69,'#547185','#1f394a');orb(0,-s*.62,s*.23,'#ffcc94','#dd825a')}
 if(type==='ticket'){poly([[-s*.74,-s*.1],[s*.66,0],[s*.75,-s*.83],[-s*.64,-s*.95]],'#f8c897');c.fillStyle='#98654e';c.fillRect(-s*.43,-s*.60,s*.76,s*.11)}
 if(type==='radio'){c.fillStyle='#435c74';c.fillRect(-s*.76,-s*1.0,s*1.52,s*.91);orb(-s*.38,-s*.59,s*.22,'#fde4ab','#91a59e');c.fillStyle='#eebb88';c.fillRect(s*.04,-s*.64,s*.51,s*.16)}
 if(type==='score'||type==='scoreOpen'){
   poly([[-s*.79,0],[s*.75,0],[s*.64,-s],[0,-s*.89],[-s*.69,-s]],type==='score'?'#446793':'#fff2c8')
   c.fillStyle=type==='score'?'#e3e9e1':'#9e7d58';c.fillRect(-s*.42,-s*.63,s*.84,s*.09);c.fillRect(-s*.21,-s*.42,s*.42,s*.06)
   if(type==='scoreOpen'){c.fillStyle='#8d624e';c.fillRect(s*.55,-s*.19,s*.62,s*.26)}
 }
 if(type==='tree'||type==='tree3'){c.fillStyle='#927b57';c.fillRect(-s*.13,-s*1.25,s*.25,s*1.3);orb(0,-s*1.48,s*.76,'#fbf6ab','#78a771');orb(-s*.46,-s*1.20,s*.43,'#f4f3b3','#9fbb75');if(type==='tree3')orb(s*.62,-s*1.33,s*.55,'#fff4b8','#78a771')}
 if(type==='stone'){orb(0,-s*.24,s*.45,'#ffffed','#a9aeb0')}
 if(type==='lamp'){c.fillStyle='#735d58';c.fillRect(-s*.11,-s*1.67,s*.22,s*1.67);orb(0,-s*1.6,s*.73,'#fffac6','#f2a35d')}
 if(type==='film'||type==='note'){poly([[-s*.65,0],[s*.55,0],[s*.64,-s*.95],[-s*.62,-s*1.13]],type==='film'?'#30717d':'#f4e5a6');c.fillStyle=type==='film'?'#fee8af':'#977054';for(let u=0;u<3;u++)c.fillRect(-s*.39,-s*(.29+.23*u),s*.73,s*.09)}
 if(type==='rabbit'){orb(-s*.34,-s*1.05,s*.24,'#fffef1','#c2d8ed');orb(s*.32,-s*1.10,s*.26,'#fffef1','#c2d8ed');orb(0,-s*.53,s*.64,'#fffef1','#c2d8ed');oval(-s*.23,-s*.59,s*.055,s*.06,'#0037b3');oval(s*.23,-s*.59,s*.055,s*.06,'#0037b3');oval(0,-s*.48,s*.047,s*.055,'#0037b3')}
 if(type==='butterfly'||type==='butterfly3'){oval(-s*.33,-s*.85,s*.42,s*.31,'#f6ac77');oval(s*.33,-s*.85,s*.42,s*.31,'#f7c17f');if(type==='butterfly3'){oval(-s*.30,-s*.56,s*.25,s*.2,'#f2a19b');oval(s*.30,-s*.56,s*.25,s*.2,'#f2a19b')}oval(0,-s*.75,s*.11,s*.24,'#6f4e56')}
 if(id!==undefined&&id===flash){c.strokeStyle='#fff3a0';c.lineWidth=2;c.beginPath();c.ellipse(0,0,s*1.12,s*.33,0,0,TA);c.stroke()}
 if(type==='bridge'){let cs=state.bridge?'#fae1b1':'#b87857';for(let j=0;j<7;j++){if(!state.bridge&&j>1&&j<5)continue;c.fillStyle=cs;c.fillRect(s*(j-3.5)*.29,-s*(.52-Math.abs(j-3)*.046),s*.27,s*.21)}}
 c.restore();if(id!==undefined)dots.push({x,y:y-s*.55,r:s*1.25,id})
}
function picture(){
 let p=['','','#e7efda','#cdddc3','#c4d995','#7ca88b'],g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,state.weather==='rain'?'#7d9ab9':state.weather==='cloud'?'#d6dfdf':state.weather==='sun'?'#fff0c6':p[2]);g.addColorStop(1,state.weather==='rain'?'#bac9de':p[3]);c.fillStyle=g;c.fillRect(0,0,W,H)
 for(let j=0;j<23;j++){let x=(j*131+35)%W,y=(j*89+16)%H;oval(x,y,2+(j%4===0),2,'#fff9dbb0')}
 oval(240,385,116,19,'#426f721e');oval(240,385,81,11,'#426f721b')
 orb(240,208,138,col(p[4],1.08),col(p[5],.76))
 mesh.forEach(([m,vs,map])=>{let n=rot(m);if(n[2]<.19)return;let bright=.70+.34*Math.max(0,n[0]*-.39+n[1]*.61+n[2]*.69);poly(vs.map(w=>xy(rot(w))),col(map>.30?p[5]:p[4],bright))})
 if(state.weather!=='rain'){oval(83,104,25,5,'#fffbe899');oval(76,101,11,6,'#fffbe899');oval(402,156,20,4,'#fffbe890');oval(408,153,10,6,'#fffbe890')}
 if(state.weather==='rain'){c.strokeStyle='#e9f3ff99';c.lineWidth=1.2;for(let n=0;n<31;n++){let x=(n*129+13)%W,y=(n*83+31)%H;c.beginPath();c.moveTo(x,y);c.lineTo(x-9,y+21);c.stroke()}}if(state.weather==='cloud'){oval(106,98,22,5,'#fafff295');oval(355,115,33,6,'#fafff295')}
 const os=[[.30,.21,'house'],[-.08,.35,'rabbit'],[.52,-.79,'tree'],[-.32,.72,'stone'],[.25,1.82,'tree'],[-.37,2.45,'tree'],[.54,3.01,'stone'],[.12,-2.45,'tree'],[.20,-1.37,'stone'],[-.38,-.75,'tree'],[.73,1.1,'tree']]
 if(state.prop==='radio')os.push([.05,-.19,'radio','prop'])
 else os.push([.05,-.19,'lamp','prop'])
 if(state.choices.some(x=>x.kind==='light'))os.push([.29,.66,'lamp','light'])
 if(state.choices.some(x=>x.kind==='path'))os.push([-.36,-.08,'path','path'])
 for(const o of [...objects.slice(0,22),...objects.slice(22).filter(x=>x.id===flash)])os.push([...position(o.id),o.kind==='score'&&o.stage?'scoreOpen':o.kind,o.id,o.stage]); for(const x of state.choices.filter(x=>x.kind==='record'||x.kind==='carry'&&!x.finished).slice(0,6)){const [a,b]=position(x.object+'-choice');os.push([a,b,x.kind==='record'?'vinyl':'note',x.proof+'-choice'])} os.sort((a,b)=>rot(v(a[0],a[1]))[2]-rot(v(b[0],b[1]))[2]).forEach(object)
}
dots=[];picture()
return dots
}
module.exports={frame,position,W,H}
