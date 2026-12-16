'use strict'
// Far camera artwork from the approved late-wind harbor prototype. No DOM or network.
const W=480,H=331,SOURCE_W=664,SOURCE_H=458
const sphereP=(lat,lon,rad)=>[Math.cos(lat)*Math.sin(lon)*rad,Math.sin(lat)*rad,Math.cos(lat)*Math.cos(lon)]
function roundRect(c,x,y,w,h,r){
 c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
 c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
 c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
 c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()
}
function frame(gc,state,view,objects,flash,options){
 const yaw=(view&&Number.isFinite(view[0])?view[0]-.04:0)+.16
 const w=SOURCE_W,h=SOURCE_H,cx=w*.51,cy=h*.53,r=h*.36,dots=[]
 gc.save()
 // Keep every prototype vector stable when the device changes pixel ratio.
 gc.scale(W/SOURCE_W,H/SOURCE_H)
 if(!options||options.clear!==false)gc.clearRect(0,0,w,h);
 const sky=gc.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#263c46');sky.addColorStop(1,'#537469');gc.fillStyle=sky;gc.fillRect(0,0,w,h);
 for(let i=0;i<53;i++){let x=(i*173.839+21)%w,y=(i*79.563+15)%h;gc.beginPath();gc.fillStyle=i%7===0?'#f2e0a6':'rgba(220,235,212,.43)';gc.arc(x,y,i%7===0?2.1:.9,0,Math.PI*2);gc.fill()}
 const shadow=gc.createRadialGradient(cx,cy,r*.7,cx,cy,r*1.15);shadow.addColorStop(0,'rgba(127,190,166,.349)');shadow.addColorStop(1,'rgba(127,190,166,0)');gc.fillStyle=shadow;gc.fillRect(cx-r*1.2,cy-r*1.2,r*2.4,r*2.4);
 gc.save();gc.beginPath();gc.arc(cx,cy,r,0,Math.PI*2);gc.clip();
 const ocean=gc.createRadialGradient(cx-r*.47,cy-r*.51,r*.067,cx+r*.20,cy+r*.10,r*1.23);ocean.addColorStop(0,'#a9cdbb');ocean.addColorStop(.62,'#63a39c');ocean.addColorStop(1,'#346a6a');gc.fillStyle=ocean;gc.fillRect(cx-r,cy-r,2*r,2*r);
 const patches=[[-.24,.15,.61,.28,.6],[-.5,1.47,.33,.21,1.1],[.39,2.58,.49,.25,1.8],[-.04,-2.61,.38,.24,0],[.22,-1.47,.31,.17,2.5],[.58,-.71,.20,.112,1.4],[-.57,-1.02,.15,.095,3],[.18,.98,.115,.08,1],[-.03,2.98,.11,.08,1],[.71,.58,.16,.08,2]];
 for(const [lat,lon,rx,ry,phase] of patches){
  const front=sphereP(lat,lon+yaw,r);if(front[2]<.08)continue;
  for(const [scale,dy,color] of [[1.09,2,'#bbd4ad'],[.98,4,'#c6b681'],[.91,2,'#7a865e'],[.85,-4,'#a6b478']]){
   gc.fillStyle=color;gc.beginPath();
   for(let i=0;i<=44;i++){const a=2*Math.PI*i/44,rough=1+.15*Math.sin(a*3+phase)+.10*Math.cos(a*5.0+phase),p=sphereP(lat+Math.sin(a)*ry*scale*rough,lon+yaw+Math.cos(a)*rx*scale*rough,r);const px=cx+p[0],py=cy+p[1]+dy;(!i?gc.moveTo(px,py):gc.lineTo(px,py));if(p[2]<0&&i>0)gc.lineTo(cx+(p[0])*1.035,cy+(p[1])*1.035)}
   gc.closePath();gc.fill()
  }
 }
 for(let i=0;i<160;i++){const lat=(i%17-8)*.16,lon=i*1.019+yaw,p=sphereP(lat,lon,r);if(p[2]>.17 && !patches.some(([a,b,x,y])=>Math.hypot((lat-a)/x,Math.atan2(Math.sin(lon-yaw-b),Math.cos(lon-yaw-b))/y)<1.05)){gc.beginPath();gc.moveTo(cx+p[0]-5*p[2],cy+p[1]);gc.lineTo(cx+p[0]+6*p[2],cy+p[1]-1);gc.lineWidth=1;gc.strokeStyle='rgba(224,243,205,.34)';gc.stroke()}}
 const light=sphereP(-.28,.15+yaw,r);
 if(light[2]>.10){const x=cx+light[0],y=cy+light[1];gc.beginPath();gc.arc(x,y,10,0,Math.PI*2);gc.fillStyle='rgba(255,240,162,.271)';gc.fill();gc.beginPath();gc.arc(x,y,4,0,Math.PI*2);gc.fillStyle='#fff2ac';gc.fill();gc.strokeStyle='#85694b';gc.stroke();dots.push({id:'harbor',x:x*W/SOURCE_W,y:y*H/SOURCE_H,r:22})}
 gc.restore();gc.beginPath();gc.arc(cx,cy,r+.5,0,2*Math.PI);gc.lineWidth=1.4;gc.strokeStyle='rgba(200,222,187,.529)';gc.stroke();
 if(light[2]>.10){const x=cx+light[0],y=cy+light[1];gc.font='600 17px "Noto Sans CJK SC",sans-serif';gc.textAlign='center';gc.fillStyle='#2b534a';gc.beginPath();roundRect(gc,x-40,y-41,80,24,5);gc.fill();gc.fillStyle='#fff1c0';gc.fillText('晚风港',x,y-23)}
 gc.restore()
 return dots
}
module.exports={frame,W,H}
