// The near camera uses the exact original Late Wind Harbor art, with small
// transparent layers for the chosen event. It is not a magnified globe.
const Orbit=require('./orbit')
const Visits=require('./visits')
const Life=require('./island-life')
const Growth=require('./growth')
const W=480,H=331
const S=480/664
const layers={
  advance:{name:'sign',point:[386,365],color:'#fff1a6',primary:[618,672,95,86],chain:[655,658,144,55]},
  rest:{name:'lamp',point:[440,213],color:'#fff09d',primary:[678,294,212,180],chain:[779,451,152,162]},
  play:{name:'studio',point:[326,306],color:'#ffe0a8',primary:[520,546,88,60],chain:[431,541,246,86]}
}
const root='/assets/harbor/'
const files={base:'harbor-base.png',burst:'harbor-burst.png',pier:'/assets/districts/pier.png',orchard:'/assets/districts/orchard.png',studio:'/assets/districts/studio.png'}
const districts={pier:{title:'码头',xy:[.68,.71],ink:'#f9e5be'},orchard:{title:'果园',xy:[.45,.86],ink:'#355443'},studio:{title:'工作室',xy:[.70,.74],ink:'#f9e5be'}}
for(const [id,l] of Object.entries(layers)){
  files[id]='crop-harbor-'+l.name+'.png'
  files[id+'Chain']='crop-harbor-'+l.name+'-chain.png'
}
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
const coord=(x,y)=>[(x-48)*S,(y-22)*S]
function images(canvas,onChange){
  const result={}
  if(!canvas||typeof canvas.createImage!=='function')return result
  for(const [key,name] of Object.entries(files)){
    const im=canvas.createImage()
    im.onload=()=>{result[key]=im;onChange(result,key)}
    im.onerror=()=>{if(key==='base')onChange(result,'error')}
    im.src=name.startsWith('/')?name:root+name
  }
  return result
}
function disk(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
}
function zstep(z){const b=clamp((z-.22)/.72);return b*b*(3-2*b)}
function layer(c,img,bounds){
  if(img)c.drawImage(img,...bounds.map(n=>n*S*.5))
}
function title(c){
  c.fillStyle='#28433b'
  c.font='700 30px sans-serif'
  c.fillText('晚风港',22,51)
}
function lampOrRadio(c,prop){
  const [x,y]=coord(365,240)
  c.fillStyle='#93816a50';c.beginPath();c.ellipse(x,y+2,7,2.6,0,0,Math.PI*2);c.fill()
  if(prop==='radio'){
    c.fillStyle='#496b61';c.fillRect(x-7,y-7,14,9);c.fillStyle='#f1c084';c.fillRect(x+1,y-4,4,2)
    disk(c,x-3,y-3,2,'#e4d3a0');return
  }
  c.fillStyle='#7c6349';c.fillRect(x-1,y-8,2,10)
  c.beginPath();c.moveTo(x-3,y-12);c.lineTo(x+3,y-12);c.lineTo(x+5.5,y-7);c.lineTo(x-5.5,y-7);c.closePath();c.fillStyle='#e5ae66';c.fill()
}
function weather(c,kind){
  if(kind==='cloud'){c.fillStyle='#667e8930';c.fillRect(0,0,W,H)}
  if(kind!=='rain')return
  c.fillStyle='#54768248';c.fillRect(0,0,W,H);c.strokeStyle='#fffdfa92';c.lineWidth=.85
  for(let i=0;i<40;i++){
    const x=(i*71+13)%W,y=(i*83+21)%H
    c.beginPath();c.moveTo(x,y);c.lineTo(x-5,y+13);c.stroke()
  }
}
function finishMark(c,id,x,y){
  if(id==='advance'){
    for(let i=0;i<2;i++){const a=x+12+i*8,b=y+8-i*4;c.beginPath();c.ellipse(a,b,4.7,2,0,0,Math.PI*2);c.fillStyle='#ffe0a2';c.fill()}
  }else if(id==='rest'){
    for(let i=0;i<3;i++){const a=x+26+i*5,b=y+27-i*3;c.fillStyle='#607a58';c.fillRect(a,b,1,6);disk(c,a,b,2.4,'#ffe4a2')}
  }else{
    for(let i=0;i<2;i++){
      const a=x+9+i*7,b=y-11+i*4
      disk(c,a,b,1.9,'#bc713f');c.fillStyle='#bc713f';c.fillRect(a+1,b-7,1.2,7);c.fillRect(a+2,b-7,2.7,1.1)
    }
  }
}
function signal(c,assets,id,p){
  const l=layers[id],[ax,ay]=coord(...l.point),[px,py]=coord(380,445),[cx,cy]=coord(Math.max(300,l.point[0]-45),294)
  if(p<.48){
    const t=p/.48,r=1-t,x=r*r*px+2*r*t*cx+t*t*ax,y=r*r*py+2*r*t*cy+t*t*ay
    const glow=c.createRadialGradient(x,y,1,x,y,15);glow.addColorStop(0,'#fff7c9');glow.addColorStop(1,'#fff3a600');disk(c,x,y,15,glow);disk(c,x,y,3.8,l.color)
    for(let i=0;i<4;i++)disk(c,x+(i-1.5)*3,y+4+i*3,1.5,l.color)
    return
  }
  const t=clamp((p-.48)/.52)
  c.save();c.globalAlpha*=1-t
  c.strokeStyle=l.color;c.lineWidth=1.7;c.beginPath();c.ellipse(ax,ay,7+t*26,3+t*10,0,0,Math.PI*2);c.stroke()
  if(assets.burst)c.drawImage(assets.burst,ax-24,ay-28-t*6,48,38.67)
  c.restore()
}
const props=[coord(365,236),coord(468,301),coord(399,338),coord(267,324),coord(543,319),coord(354,285)]
function pins(c,objects){
  const dots=[]
  objects.slice(0,5).forEach((o,i)=>{
    const [x,y]=props[i+1]
    const colors={score:'#42697d',ticket:'#ac7850',lamp:'#b48546',radio:'#496d62',butterfly:'#ba736e',stone:'#83918b'}
    const color=colors[o.kind]||colors.stone
    c.beginPath();c.ellipse(x+1,y+3,6,2.5,0,0,Math.PI*2);c.fillStyle='#39594645';c.fill()
    disk(c,x,y,o.stage?5.4:4.5,'#fff0c2');disk(c,x,y,o.stage?3.7:3,color)
    dots.push({id:o.id,x,y,r:10})
  })
  return dots
}
const dailyAnchors={pier:coord(395,411),orchard:coord(522,245),studio:coord(290,293)}
const locations={pier:coord(352,399),orchard:coord(501,274),studio:coord(309,322)}
const placeIds={码头:'pier',果园:'orchard',工作室:'studio'}
function smallGifts(c,state,placeSpot){
  const known=new Set(),byId=new Map(Visits.cards.map(x=>[x.id,x]))
  for(const day of Object.values(state.visits?.dates||{}))if(day.claimed&&byId.has(day.card)){
    const place=placeIds[byId.get(day.card).location]
    if(place)known.add(place)
  }
  for(const id of known){
    const [x,y]=locations[id];const f=id==='orchard'?'#e9ad6a':id==='studio'?'#bb775d':'#f6e2a3'
    c.beginPath();c.ellipse(x+3,y+3,5,1.8,0,0,Math.PI*2);c.fillStyle='#53624a60';c.fill()
    disk(c,x,y,2.7,f);disk(c,x-1,y-.9,1,'#fff0bf')
  }
  if(locations[placeSpot]){
    const [x,y]=locations[placeSpot]
    c.lineWidth=1.6;c.strokeStyle='#fff1aa';c.beginPath();c.ellipse(x,y+3,11,5.5,0,0,Math.PI*2);c.stroke()
    disk(c,x,y-9,2.8,'#fff2ba')
  }
}
function frame(c,state,view,objects,flash,assets={},zoom=0,decorating=false,placeSpot='',district='',quiet=false,daily=null,growth=0){
  c.fillStyle='#efdcad';c.fillRect(0,0,W,H)
  const wide=clamp(zoom),blend=zstep(wide)
  const orbit=blend>0?Orbit.frame(c,state,view,objects,flash,{featured:daily?.locationId,phase:daily?.phase??1,growth}):[]
  if(blend>=.999)return orbit
  if(!assets.base)return []
  const scale=1-.25*wide,dx=(W-W*scale)*.5,dy=(H-H*scale)*.52,dots=[]
  c.save();c.globalAlpha=1-blend;c.translate(dx,dy);c.scale(scale,scale)
  if(districts[district]&&assets[district]){
    const place=districts[district],x=W*place.xy[0],y=H*place.xy[1]
    c.drawImage(assets[district],0,0,W,H)
    if(district==='orchard'&&quiet){
      const warm=c.createLinearGradient(0,0,W,H);warm.addColorStop(0,'#ffecaa54');warm.addColorStop(1,'#fff4b80b')
      c.fillStyle=warm;c.fillRect(0,0,W,H)
      for(let i=0;i<7;i++)disk(c,98+32*i,96+((i*27)%83),1.7,'#fff1bf')
    }
    if(district==='orchard')Growth.draw(c,growth,'orchard')
    if(daily?.locationId===district){
      const light=daily.effect==='sunlight'||daily.effect==='moonlight'
      const spot=light&&district==='studio'?[W*.30,H*.35]:[x,y-9]
      Life.draw(c,daily,spot,daily.phase,true)
    }
    const glow=c.createLinearGradient(0,0,0,72);glow.addColorStop(0,place.ink==='#355443'?'#f6efbdbb':'#234636be');glow.addColorStop(1,'#28453900')
    c.fillStyle=glow;c.fillRect(0,0,W,72);c.fillStyle=place.ink;c.font='700 30px sans-serif';c.fillText(place.title,22,51)
    c.lineWidth=1.5;c.strokeStyle='#fff1bd';c.beginPath();c.ellipse(x,y,8,4,0,0,Math.PI*2);c.stroke()
    disk(c,x,y-7,2.2,'#fff1bd')
    c.restore()
    return blend>.55?orbit:[{id:'district-action',x:dx+x*scale,y:dy+y*scale,r:17}]
  }
  c.drawImage(assets.base,0,0,W,H)
  const picks=new Set(),completed=new Set()
  for(const x of Object.values(state.eventDays||{})){if(!x.pick)continue;picks.add(x.pick);if(x.done)completed.add(x.pick)}
  const active=flash&&typeof flash==='object'&&layers[flash.id]?flash:null
  for(const id of picks){
    const l=layers[id], [x,y]=coord(...l.point),on=active?.id===id
    if(on&&active.progress<.45)continue
    if(on){c.save();c.globalAlpha*=clamp((active.progress-.45)/.12)}
    layer(c,assets[id],l.primary)
    if(!on||active.progress>.59){
      if(on){c.save();c.globalAlpha*=clamp((active.progress-.59)/.26)}
      layer(c,assets[id+'Chain'],l.chain)
      if(on)c.restore()
    }
    if(completed.has(id)&&(!on||active.progress>.73))finishMark(c,id,x,y)
    if(on)c.restore()
    dots.push({id:'event-'+id,x,y,r:12})
  }
  if(state.prop==='radio'||decorating){
    lampOrRadio(c,state.prop)
    dots.push({id:'prop',x:props[0][0],y:props[0][1],r:12})
  }
  if(objects.length)dots.push(...pins(c,objects))
  Growth.draw(c,growth,'harbor')
  smallGifts(c,state,placeSpot)
  weather(c,state.weather)
  if(daily)Life.draw(c,daily,dailyAnchors[daily.locationId],daily.phase)
  if(active)signal(c,assets,active.id,active.progress)
  if(typeof flash==='string'&&flash!=='prop'){
    const pin=dots.find(o=>o.id===flash)
    if(pin){c.strokeStyle='#fff1a8';c.lineWidth=2;c.beginPath();c.ellipse(pin.x,pin.y+3,10,5,0,0,Math.PI*2);c.stroke()}
  }
  title(c);c.restore()
  return blend>.55?orbit:dots.map(p=>({...p,x:dx+p.x*scale,y:dy+p.y*scale,r:p.r*scale}))
}
module.exports={W,H,files,images,frame,coord}
