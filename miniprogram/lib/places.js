const I=require('./island'),J=require('./journal'),L=require('./life')
const day=()=>J.dateKey(new Date())
const id=e=>e.currentTarget.dataset.id
const toast=title=>wx.showToast({title,icon:'none'})
const clockKey='sp.studio.timer.1'
const prompts=['今天有什么好吃的？','哪一刻，你松了口气？','今天看见了什么好看的颜色？','谁让你笑了一下？','今天听到了什么好听的声音？']
const fruits=[[22,42],[39,35],[55,30],[64,44],[80,39]].map(([x,y],i)=>({x,y,i}))
const initial={room:'',fruits,promptLine:'',sequenceHint:'摘苹果，记下好时刻',litFruit:-1,game:false,playingBack:false,round:0,
  minutes:15,durations:[5,15,25],timerText:'15:00',timerState:'idle',ambience:'rain',ambienceName:'细雨',soundLevel:30,sounds:[{id:'rain',name:'细雨'},{id:'fire',name:'篝火'},{id:'stream',name:'溪流'}],rain:false,
  drops:Array.from({length:26},(_,i)=>({i,x:(i*23)%97,y:(i*47)%97,delay:i*.13}))}
const timeText=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(x=>('0'+x).slice(-2)).join(':')
function methods(){
 return {
  enterRoom(key){
   if(!['studio','orchard','pier'].includes(key))return
   if(this.data.sheet)this.close()
   this.stopPlay();this.stopPattern()
   this.stopRain()
   this.setData({room:key,rain:false,roomTitle:{studio:'工作室',orchard:'果园',pier:'码头'}[key],litFruit:-1,game:false,
     sequenceHint:'摘苹果，记下好时刻',round:0,playingBack:false,focus:false})
   this.updateClock()
  },
  exitRoom(){
   this.stopPlay();this.stopPattern();this.stopRain()
   this.setData({room:'',rain:false,game:false});this.mountPlanet()
  },
  goHome(){
   this.exitRoom()
   this.changeScene(0)
  },
  openSongs(){this.show('songs',{title:'窗边唱机'})},
  openPlans(){this.studio()},
  soundPanel(){this.show('nature',{title:'窗边的声音'})},
  toggleRain(){this.chooseNature({currentTarget:{dataset:{id:this.data.rain?'off':'rain'}}})},
  chooseNature(e){
   const sound=this.data.sounds.find(x=>x.id===id(e))
   this.stopRain()
   this.setData({rain:!!sound,...(sound?{ambience:sound.id,ambienceName:sound.name}:{})})
   if(sound)this.playRain()
  },
  natureVolume(e){
   const soundLevel=Math.min(100,Math.max(0,Number(e.detail.value)||0))
   this.setData({soundLevel})
   if(this.ambientGain)this.ambientGain.gain.value=soundLevel/100
   try{wx.setStorageSync('sp.nature.volume',soundLevel)}catch(_){}
  },
  playRain(){
   if(this.rainContext||!this.data.rain||this.data.room!=='studio')return
   try{
    const ctx=this.rainContext=wx.createWebAudioContext(),rate=ctx.sampleRate
    const n=rate*9,b=ctx.createBuffer(1,n,rate),v=b.getChannelData(0),kind=this.data.ambience
    let low=0,deep=0,crackle=0
    for(let i=0;i<n;i++){
     const noise=Math.random()*2-1,phase=i*2*Math.PI/n
     low=.935*low+.065*noise
     deep=.988*deep+.012*noise
     if(kind==='fire'){
      if(Math.random()<7/rate)crackle=.05+Math.random()*.14
      crackle*=.986
      v[i]=deep*.46+noise*crackle
     }else if(kind==='stream'){
      v[i]=(low*.21+deep*.23)*(.83+.12*Math.sin(phase*5)+.09*Math.cos(phase*13))
     }else v[i]=(low*.33+(Math.random()-.5)*.028)*(.81+.13*Math.cos(phase))
    }
    if(kind==='stream')for(let k=0;k<125;k++){
     const start=Math.floor(Math.random()*n),freq=360+Math.random()*720
     for(let j=0;j<rate*.09;j++){
      const t=j/rate
      v[(start+j)%n]+=.021*Math.sin(6.283*freq*t*(1+2*t))*Math.sin(Math.PI*t/.09)*Math.exp(-32*t)
     }
    }
    for(let i=0;i<rate*.005;i++){const a=i/(rate*.005);v[i]*=a;v[n-i-1]*=a}
    const src=ctx.createBufferSource(),gain=this.ambientGain=ctx.createGain()
    gain.gain.value=this.data.soundLevel/100
    src.buffer=b;src.loop=true;src.connect(gain);gain.connect(ctx.destination);src.start()
   }catch(_){this.stopRain();this.setData({rain:false});toast('环境音暂时无法播放')}
  },
  stopRain(){try{this.rainContext?.close()}catch(_){}this.rainContext=null;this.ambientGain=null},
  rememberClock(){
   try{wx.setStorageSync(clockKey,this.timer)}catch(_){toast('计时只在本次打开时有效')}
  },
  restoreClock(){
   if(this.timer)return
   try{
    const c=wx.getStorageSync(clockKey)
    if(c&&initial.durations.includes(c.minutes)&&Number.isFinite(c.until)&&Number.isFinite(c.left)&&c.left>0&&c.left<=c.minutes*60000)this.timer=c
   }catch(_){}
  },
  chooseMinutes(e){
   if(this.timer)return
   const minutes=Number(id(e))
   this.setData({minutes,timerText:timeText(minutes*60000)})
  },
  toggleClock(){
   const now=Date.now(),minutes=this.data.minutes
   if(!this.timer)this.timer={minutes,left:minutes*60000,until:0}
   const c=this.timer
   if(c.until){
    if(now>=c.until)return this.updateClock()
    c.left=c.until-now;c.until=0
   }else c.until=now+c.left
   this.rememberClock();this.updateClock()
  },
  resetClock(){
   this.timer=null;this.rememberClock();this.updateClock()
  },
  stopClock(){
   wx.showModal({title:'结束这次专注？',content:'未计满的时间不会写入日历。',confirmText:'结束',cancelText:'继续',success:r=>{if(r.confirm&&this.timer)this.resetClock()}})
  },
  updateClock(){
   clearTimeout(this.tick)
   const c=this.timer
   if(!c){
    this.setData({timerState:'idle',timerText:timeText(this.data.minutes*60000)})
    return
   }
   const left=c.until?Math.max(0,c.until-Date.now()):c.left
   if(!left){
    const date=J.dateKey(new Date(c.until)),row=this.s.days[date]||{}
    if(row.focusEnd!==c.until&&!this.store(I.patch(this.s,date,{focusEnd:c.until,focusMinutes:(row.focusMinutes||0)+c.minutes}))){
     this.setData({timerState:'retry',timerText:'00:00'});return
    }
    this.timer=null;this.rememberClock()
    this.setData({minutes:c.minutes,timerState:'done',timerText:'00:00'})
    toast('专注了 '+c.minutes+' 分钟，已记到日历')
    return
   }
   const next={minutes:c.minutes,timerState:c.until?'running':'paused',timerText:timeText(Math.ceil(left/1000)*1000)}
   if(next.timerText!==this.data.timerText||next.timerState!==this.data.timerState)this.setData(next)
   if(c.until)this.tick=setTimeout(()=>this.updateClock(),this.data.room==='studio'?Math.min(left,1000):Math.min(left,30000))
  },
  fruitTap(e){
   const k=Number(id(e))
   if(this.data.playingBack||this.data.looking)return
   if(!this.data.game){
    const joy=this.s.days[day()]?.life?.joy||''
    this.show('moment',{title:'活着真好',promptLine:prompts[k],momentInput:joy,momentDate:day(),hadMoment:!!joy})
    return
   }
   const seq=this.seq
   if(!seq)return
   clearTimeout(this.glow)
   this.setData({litFruit:k})
   this.glow=setTimeout(()=>this.setData({litFruit:-1}),240)
   if(seq[this.pos]!==k){
    this.setData({sequenceHint:'再看一遍，慢慢来',playingBack:true})
    this.cue=setTimeout(()=>this.repeatPattern(),840)
    return
   }
   this.pos++
   if(this.pos===seq.length){
    const round=this.data.round+1
    this.setData({round,playingBack:true,sequenceHint:round===4?'四轮都记住了，苹果装满一篮！':'答对了，下一轮多一颗'})
    this.cue=setTimeout(()=>{
     if(round===4)this.endGame(true)
     else this.nextPattern()
    },1150)
   }else this.setData({sequenceHint:'轮到你了　'+this.pos+' / '+seq.length})
  },
  saveMoment(){
   const text=this.data.momentInput.trim(),date=this.data.momentDate
   if(!text)return toast('写一句今天的小事吧')
   const l=this.s.days[date]?.life||L.empty(),fresh=!Number.isInteger(this.s.days[date]?.drop)
   if(!this.store(I.saveLife(this.s,date,{...l,joy:text},day())))return
   this.close()
   this.celebrate(date,false,fresh&&date===day()?'收到「'+I.names[this.s.days[date].drop]+'」':'已存到「好时刻」')
  },
  stopPattern(){clearTimeout(this.cue);clearTimeout(this.glow);this.seq=null},
  endGame(won=false){
   this.stopPattern()
   this.setData({litFruit:-1,game:false,playingBack:false,sequenceHint:won===true?'一篮苹果，送给今天的你。':'摘苹果，记下好时刻'})
  },
  startGame(){
   this.stopPlay();this.stopPattern()
   this.setData({game:true,round:0})
   this.nextPattern()
  },
  nextPattern(){
   this.seq=[]
   while(this.seq.length<this.data.round+2){
    const k=Math.floor(Math.random()*fruits.length)
    if(this.seq[this.seq.length-1]!==k)this.seq.push(k)
   }
   this.repeatPattern()
  },
  repeatPattern(){
   clearTimeout(this.glow);clearTimeout(this.cue)
   this.pos=0
   let i=0
   this.setData({playingBack:true,litFruit:-1,sequenceHint:'记住亮起的顺序 · 第 '+(this.data.round+1)+' 轮'})
   const flash=()=>{
    if(!this.seq)return
    if(i===this.seq.length){
     this.setData({playingBack:false,sequenceHint:'按顺序点苹果　0 / '+this.seq.length})
     return
    }
    this.setData({litFruit:this.seq[i++]})
    this.cue=setTimeout(()=>{this.setData({litFruit:-1});this.cue=setTimeout(flash,240)},650)
   }
   this.cue=setTimeout(flash,460)
  }
 }
}
module.exports={initial,methods}

