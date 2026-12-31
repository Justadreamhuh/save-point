// A small orthographic renderer. All geometry lives in planet coordinates.
const pi=Math.PI,cos=Math.cos,sin=Math.sin
const add=(a,b)=>a.map((v,i)=>v+b[i])
const mul=(a,n)=>a.map(v=>v*n)
const sub=(a,b)=>add(a,mul(b,-1))
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0)
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const unit=a=>mul(a,1/(Math.hypot(...a)||1))
function model(){
 const faces=[],places=[]
 const rgb=h=>[h>>16,(h>>8)&255,h&255]
 const poly=(v,c,t=1)=>{
   const mid=mul(v.reduce(add),1/v.length)
   faces.push({v,mid,n:unit(cross(sub(v[1],v[0]),sub(v[2],v[0]))),c:mul(rgb(c),t)})
 }
 let seed=917
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function shell(p,scale,N,M,colors,irregular){
  let prev
  for(let j=0;j<=M;j++){
   const row=[]
   for(let i=0;i<N;i++){
    const a=(i+j*.45)*pi*2/N,b=(j/M-.5)*pi
    const v=b+((j&&j<M)?(rand()-.5)*.46*pi/M:0)
    const r=1+(rand()-.5)*irregular
    row.push(add(p,[scale[0]*cos(v)*sin(a)*r,scale[1]*sin(v)*r,scale[2]*cos(v)*cos(a)*r]))
   }
   if(prev)for(let i=0;i<N;i++){
    const k=(i+1)%N,c=colors[j-1]||colors[0]
    if(j>1)poly([prev[i],prev[k],row[i]],c,.94+.1*rand())
    if(j<M)poly([row[i],prev[k],row[k]],c,.94+.1*rand())
   }
   prev=row
  }
 }
 shell([0,0,0],[1,1,1],22,11,[0x245062,0x286578,0x2f7481,0x337886,0x367a82,0xdea365,0x93643e,0x77893e,0x8fa546,0x90a54b,0x9fa956],.023)
 const basis=(p,up=[0,1,0],axis=[1,0,0])=>{
  const z=unit(cross(axis,up)),x=unit(cross(up,z))
  return (a,b,c)=>add(p,add(mul(x,a),add(mul(up,b),mul(z,c))))
 }
 function box(f,x,y,z,w,h,d,color){
  const v=[]
  for(let i=0;i<8;i++)v.push(f(x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2))
  for(const ids of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]])poly(ids.map(i=>v[i]),color)
 }
 function tree(vec,s){
  const p=unit(vec),f=basis(p,p)
  box(f,0,.11*s,0,.082*s,.32*s,.08*s,0x805039)
  const crown=f(0,.385*s,0)
  shell(crown,[.275*s,.215*s,.245*s],9,5,[0x2b5948,0x366248,0x50754c,0x758745,0xa1a34e],.16)
  places.push({p:crown,key:'orchard',r:.26*s})
 }
 tree([.41,1,-.23],1.12);tree([-.1,1,.04],.64);tree([-.75,.87,.18],.78)
 tree([.86,.88,-.6],.77);tree([-.32,1,-.92],.95);tree([-.64,.72,-.7],.56)
 const h=basis([.265,.924,.1],[0,1,0],[1,0,-.35])
 box(h,0,.14,0,.31,.31,.27,0xffdfaa)
 for(const i of [-1,1]){
  poly([h(-.156,.29,.136*i),h(.156,.29,.136*i),h(0,.45,.136*i)],0xffe2a6)
  poly([h(-.203*i,.268,.174),h(-.203*i,.268,-.174),h(0,.468,-.174),h(0,.468,.174)],i>0?0x447674:0x2b5161)
 }
 box(h,.038,.137,.143,.095,.21,.014,0xe89558)
 box(h,-.083,.16,.145,.078,.088,.012,0xffca62)
 box(h,.04,.291,.15,.035,.045,.035,0xffc974)
 places.push({p:h(0,.19,0),r:.2,key:'studio'})
 const dock=basis([-.72,.58,.39],[0,1,0],[.85,0,-.53])
 for(let i=0;i<7;i++)box(dock,-i*.054,.008,0,.051,.034,.17,0xda9458)
 for(const x of [-.08,-.31])for(const z of [-.086,.086])box(dock,x,-.052,z,.026,.23,.026,0x98603c)
 places.push({p:dock(-.19,0,0),r:.18,key:'pier'})
 for(let i=0;i<25;i++){
   const a=2*pi*i/25,y=.23+rand()*.46,r=Math.sqrt(1-y*y),p=[r*sin(a),y,r*cos(a)]
   if(p[0]<-.68&&p[2]>.21)continue
   if(i%4===1){shell(p,[.08,.096,.07],6,3,[0xac825a],.2);continue}
   const f=basis(mul(p,1.022),p)
   for(let j=0;j<5;j++){
    const a=2*pi*j/5
    poly([f(0,0,0),f(.038*cos(a-.4),.008,.038*sin(a-.4)),f(.053*cos(a),.013,.053*sin(a)),f(.038*cos(a+.4),.008,.038*sin(a+.4))],0xffedbb)
   }
   box(f,0,.01,0,.027,.018,.027,0xffbc46)
 }
 return {faces,places}
}
let mesh
function draw(ctx,w,h,yaw,pitch,garden=[]){
 if(!mesh)mesh=model()
 const ca=cos(yaw),sa=sin(yaw),cb=cos(pitch),sb=sin(pitch)
 function rotate([x,y,z]){
  const q=z*ca-x*sa
  return [x*ca+z*sa,y*cb-q*sb,q*cb+y*sb]
 }
 const radius=w*.272,ox=w*.5,oy=h*.56
 const screen=v=>[ox+v[0]*radius,oy-v[1]*radius]
 const sky=ctx.createLinearGradient(w*.7,0,w*.29,h)
 sky.addColorStop(0,'#18244e');sky.addColorStop(.51,'#403971');sky.addColorStop(1,'#72446a')
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
 ctx.lineWidth=1
 ctx.strokeStyle='#eab582a1';ctx.beginPath()
 for(let i=0;i<=100;i++){
   const t=i*pi/50,x=1.76*cos(t),y=.91*sin(t)
   const X=ox+radius*(.82*x+.57*y),Y=oy+radius*(-.57*x+.82*y)
   if(i)ctx.lineTo(X,Y);else ctx.moveTo(X,Y)
 }
 ctx.stroke()
 for(const [x,y] of [[.19,.13],[.9,.22],[.82,.76],[.14,.845]]){
  ctx.beginPath();ctx.fillStyle='#ffd294'
  for(let i=0;i<8;i++){
   const d=(i%2?.009:.025)*w
   ctx.lineTo(x*w+d*cos(i*pi/4),y*h+d*sin(i*pi/4))
  }
  ctx.fill()
 }
 const bloom=ctx.createRadialGradient(ox-radius*.77,oy-radius*.51,0,ox-radius*.77,oy-radius*.51,radius*.97)
 bloom.addColorStop(0,'#efac7785');bloom.addColorStop(1,'#e9a67700')
 ctx.fillStyle=bloom;ctx.fillRect(0,0,w,h)
 const faces=[]
 for(const face of mesh.faces){
   const mid=rotate(face.mid),n=rotate(face.n)
   if(mid[2]<-.13&&Math.hypot(...mid)<1.01)continue
   if(n[2]<0){n[0]*=-1;n[1]*=-1;n[2]*=-1}
   const d=Math.max(0,dot(n,[-.76,.57,.29]))
   const warmth=Math.max(0,-mid[0]-.34)
   const ambient=.62+.074*mid[1]
   const rgb=face.c.map((x,i)=>Math.min(255,Math.round(x*(ambient+d*[.55,.44,.31][i])+[90,38,14][i]*warmth+[0,3,17][i])))
   faces.push({z:mid[2],color:'rgb('+rgb.join(',')+')',points:face.v.map(v=>screen(rotate(v)))})
 }
 faces.sort((a,b)=>a.z-b.z)
 ctx.lineWidth=.65;ctx.lineJoin='round'
 for(const f of faces){
   ctx.fillStyle=ctx.strokeStyle=f.color
   ctx.beginPath();ctx.moveTo(...f.points[0])
   for(let j=1;j<f.points.length;j++)ctx.lineTo(...f.points[j])
   ctx.closePath();ctx.stroke();ctx.fill()
 }
 const cottage=rotate(mesh.places.find(o=>o.key==='studio').p)
 if(cottage[2]>0){
   const [a,b]=screen(cottage)
   const light=ctx.createRadialGradient(a,b,0,a,b,radius*.285)
   light.addColorStop(0,'#ffb85288');light.addColorStop(1,'#ff8c3a00');ctx.fillStyle=light;ctx.fillRect(a-radius*.32,b-radius*.32,radius*.64,radius*.64)
 }
 const blooms=[]
 for(const g of garden){
   const x=(g.x-50)/27.2,y=(56-g.y)/20.4,z=Math.sqrt(Math.max(.05,1-x*x-y*y))
   const v=rotate(unit([x,y*cos(.33)+z*sin(.33),z*cos(.33)-y*sin(.33)]))
   if(v[2]<.05)continue
   const [a,b]=screen(v),size=g.level*1.3+2.4
   ctx.fillStyle='#a4b055';ctx.fillRect(a-1,b-size*2,2,size*2)
   for(let k=0;k<5;k++){
    ctx.fillStyle=g.level===1?'#c6dd69':'#fff0b0'
    ctx.beginPath();ctx.arc(a+cos(k*pi*.4)*size,b-size*2+sin(k*pi*.4)*size,size*.68,0,pi*2);ctx.fill()
   }
   ctx.fillStyle='#ffb25b';ctx.beginPath();ctx.arc(a,b-size*2,size*.64,0,pi*2);ctx.fill()
   blooms.push({i:g.i,point:[a,b-size*2],r:16})
 }
 return blooms.concat(mesh.places.map(o=>({...o,p:rotate(o.p)})).filter(o=>o.p[2]>-.12).map(o=>({key:o.key,point:screen(o.p),r:o.r*radius})))
}
function methods(){
 return {
  mountPlanet(){
   if(this.data.scene!==2||this.data.room||this.data.sheet)return
   if(wx.orbitPreview){wx.orbitPreview();return}
   wx.nextTick(()=>wx.createSelectorQuery().in(this).select('#worldBall').fields({node:true,size:true}).exec(res=>{
     if(res?.[0]?.node)this.usePlanet(res[0].node)
   }))
  },
  usePlanet(node){
   const {artWidth:w,artHeight:h}=this.data
   if(this.globeNode!==node||this.orbitW!==w||this.orbitH!==h){
    this.orbitW=w;this.orbitH=h;this.globeNode=node
    node.width=Math.round(w*2);node.height=Math.round(h*2)
    this.globeCtx=node.getContext('2d');this.globeCtx.scale(2,2)
   }
   if(this.data.turned)this.renderOrbit()
  },
  renderOrbit(){
   if(!this.globeCtx)return
   this.targets=draw(this.globeCtx,this.orbitW,this.orbitH,this.yaw,this.pitch,this.data.garden)
  },
  beginOrbit(a){
   this.orbitStart={x:a.clientX,y:a.clientY,yaw:this.yaw||0,pitch:this.pitch??.33}
  },
  dragOrbit(a){
   const g=this.orbitStart
   if(!a||!g)return
   const dx=a.clientX-g.x,dy=a.clientY-g.y
   if(Math.abs(dx)+Math.abs(dy)<4&&!g.moved)return
   g.moved=true
   this.rotatingUntil=Date.now()+200
   this.yaw=g.yaw+dx*5/this.data.width
   this.pitch=Math.max(-1.42,Math.min(1.48,g.pitch+dy*4/this.data.width))
   if(!this.data.turned)this.setData({turned:true})
   if(!this.globeCtx)this.mountPlanet()
   if(this.frame)return
   this.frame=setTimeout(()=>{this.frame=null;this.renderOrbit()},16)
  },
  orbitEnd(a){
   const g=this.orbitStart;this.orbitStart=null
   if(!g)return
   if(g.moved){this.rotatingUntil=Date.now()+170;return}
   if(!this.data.turned||!a)return
   const {width,artWidth,artHeight,stage}=this.data
   const x=a.clientX+(artWidth-width)/2,y=a.clientY+artHeight-stage-22
   const hit=this.targets?.find(t=>Math.hypot(x-t.point[0],y-t.point[1])<Math.max(20,t.r))
   if(hit?.i!==undefined){this.rotatingUntil=Date.now()+150;this.chapter({currentTarget:{dataset:{id:hit.i}}});return}
   if(hit){this.rotatingUntil=Date.now()+150;this.enterRoom(hit.key)}
  },
  resetOrbit(){
   if(!this.data.turned){wx.showToast({title:'按住星球，向任意方向拖动',icon:'none'});return}
   this.yaw=0;this.pitch=.33;this.setData({turned:false})
  }
 }
}
module.exports={methods,draw}

