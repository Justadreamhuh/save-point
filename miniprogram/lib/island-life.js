// Atmospheric motion is not a journal achievement and never changes a record.
// All eight motions have a quiet final frame, including in reduced-motion mode.
const effects=['bird','apple','sunlight','moonlight','tide','fireflies','pollen','paper']
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const ease=x=>1-(1-clamp(x))**3
const ta=2*Math.PI
const palette={bird:'#415e52',apple:'#ce6e4d',sunlight:'#ffdda0',moonlight:'#d7e9ff',tide:'#d8f1df',fireflies:'#fff09c',pollen:'#fff1b1',paper:'#f7e5b7'}
function circle(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,ta);c.fill()}
function oval(c,x,y,rx,ry,color,angle=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,ta);c.fill()}
function poly(c,xy,color){c.fillStyle=color;c.beginPath();xy.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
function line(c,arr,color,w){c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();arr.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
function halo(c,x,y,r,hot,cold='#fff2b000'){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hot);g.addColorStop(1,cold);circle(c,x,y,r,g)
}
function idSeed(id){return Array.from(id||'').reduce((n,c)=>(n*33+c.charCodeAt(0))>>>0,131)}
function draw(c,event,anchor,phase=1,detail=false){
  if(!event||!anchor||!effects.includes(event.effect))return
  const [x,y]=anchor,t=clamp(phase),s=detail?1.28:.86,seed=idSeed(event.id),accent=palette[event.effect]
  c.save();c.translate(x,y);c.scale(s,s)
  if(event.effect==='bird'){
    const a=ease(t/.72),reach=1-a
    const bx=-164*reach,by=-98*reach-38*Math.sin(a*Math.PI),flap=Math.sin(t*17)*9
    c.save();c.translate(bx,by);c.rotate(-.2*reach)
    if(t<.72){
      c.fillStyle='#526d5e';c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(-10,-14+flap,-25,-11+flap);c.quadraticCurveTo(-17,4,-4,5);c.closePath();c.fill()
      c.fillStyle='#789481';c.beginPath();c.moveTo(-2,1);c.quadraticCurveTo(2,-16-flap,19,-14-flap);c.lineTo(7,3);c.closePath();c.fill()
    }else{
      oval(c,-2,5,9,2,'#42574a48');line(c,[[-2,3],[-3,9],[-7,9]],'#826148',1.1);line(c,[[3,4],[3,8],[0,8]],'#826148',1.1)
    }
    oval(c,-1,0,8,5,'#638171',-.20);oval(c,0,1,5,3.4,'#c1c798',-.2)
    circle(c,5,-4,4.1,accent);circle(c,6.2,-4.9,.95,'#fff1b0')
    poly(c,[[8.5,-4.5],[13,-2.9],[8.5,-2.1]],'#e6ae64')
    poly(c,[[-7,-1],[-16,-3],[-11,3],[-6,3]],'#486658');c.restore()
  }else if(event.effect==='apple'){
    const f=clamp(t/.63),bounce=t>.63&&t<.95?8*Math.sin((t-.63)/.32*Math.PI)*(1-(t-.63)/.32):0
    const ay=-87*(1-f*f)-bounce,ax=(t-1)*16
    oval(c,0,5,7,2,'#485c4e3c')
    if(f>.95&&t<.93)for(let i=0;i<4;i++)circle(c,Math.sin(i*1.4)*(9+t*8),-2-i%2*3,1.1,'#e6cc85')
    oval(c,ax,ay+1,6.3,5.7,accent,-.2);oval(c,ax-2,ay-1,2.8,3,'#f2a37a',-.3)
    line(c,[[ax,ay-4],[ax+1,ay-8]],'#826846',1.2)
    oval(c,ax+3,ay-6.5,3.5,1.6,'#829865',-.30)
  }else if(event.effect==='sunlight'||event.effect==='moonlight'){
    const nocturnal=event.effect==='moonlight',a=ease(t/.77)
    c.globalAlpha*=.6+.4*a
    halo(c,0,0,detail?84:62,nocturnal?'#cae9ffd0':'#ffdfa0cf',nocturnal?'#b8d6ff00':'#ffe7ab00')
    const g=c.createLinearGradient(0,-13,52,76);g.addColorStop(0,nocturnal?'#e7f3ff93':'#fff2c49d');g.addColorStop(1,nocturnal?'#daeaff10':'#fce1a21c')
    poly(c,[[-17,-16],[12,-19],[69,57],[30,70]],g)
    if(detail)poly(c,[[15,-16],[22,-15],[83,56],[75,53]],g)
    if(event.id==='studio-moon-grid'&&detail){
      c.globalAlpha*=.82*a
      for(let i=0;i<2;i++)for(let j=0;j<2;j++){
        const px=24+i*22+j*12,py=42+j*12
        poly(c,[[px,py],[px+19,py],[px+29,py+9],[px+10,py+9]],'#d6efff6c')
      }
    }
    for(let i=0;i<5;i++){const f=(.31+((i*13+seed)%57)/100),u=(.13+.76*f);circle(c,(-10+i*7)+16*u,9+i*9-Math.sin(t*4+i)*4,1+(i%2)*.6,accent)}
  }else if(event.effect==='tide'){
    for(let i=0;i<5;i++){
      const q=(i*.18+t*.65)%1,xx=(i-2)*14+Math.sin(t*5+i)*5, yy=(i-2)*4+6*q
      c.globalAlpha=(.31+.46*Math.sin(q*Math.PI))*.84
      c.strokeStyle=accent;c.lineWidth=i===2?1.8:1.05;c.beginPath();c.ellipse(xx,yy,10+11*q,2+2*q,.02,.1,Math.PI*1.68);c.stroke()
    }
  }else if(event.effect==='fireflies'||event.effect==='pollen'){
    const glow=event.effect==='fireflies'
    for(let i=0;i<(detail?11:8);i++){
      const angle=i*2.31+(seed%11)*.25
      const f=ease(t),angle2=angle+t*.9
      const xx=Math.cos(angle2)*(10+((i*5)%31))*f + (glow?0:11*t)
      const yy=-12+Math.sin(angle+t)*(6+i*2)*f-(i%3)*7
      c.globalAlpha=.51+Math.sin(i+4*t)**2*.44
      if(glow)halo(c,xx,yy,7.8,'#fff0ab9c')
      circle(c,xx,yy,glow?1.8:1.4,accent)
    }
  }else if(event.effect==='paper'){
    const a=ease(t), xx=-80*(1-a), yy=-25*(1-a)+Math.sin(t*9)*1.35
    c.save();c.translate(xx,yy);c.rotate(-.06+Math.sin(t*7)*.04)
    oval(c,-2,5,14,2,'#c2e5d983')
    poly(c,[[-14,1],[13,-2],[7,5],[-7,6]],'#d3a974')
    poly(c,[[-10,1],[0,-11],[8,-1]],accent)
    poly(c,[[1,-9],[8,-1],[2,-2]],'#b8b787')
    line(c,[[-10,1],[1,-1],[13,-2]],'#fff0c2',1.2);c.restore()
  }
  c.restore()
}
module.exports={draw,effects}
