// Local-only piano. Native files are written from bundled bytes so audio
// does not depend on a server or on package-relative playback support.
const KEY='sp.music.v1'
const tracks=[
  {id:'bach-1',title:'C 大调前奏曲',artist:'巴赫 · BWV 846'},
  {id:'satie-1',title:'第一号裸体舞曲',artist:'萨蒂 · Gymnopédie No. 1'},
  {id:'bach-2',title:'D 小调小前奏曲',artist:'巴赫 · BWV 926'}
]
const valid=id=>tracks.some(t=>t.id===id)
function controller(api,notify,bytes){
  let pref={enabled:true,track:'bach-1'},audio,token=0,block=false,playing=false,awake=false
  try{const o=api.getStorageSync(KEY);if(o&&valid(o.track))pref={enabled:o.enabled!==false,track:o.track}}catch(_){}
  const state=()=>({...pref,playing,blocked:block,current:tracks.find(t=>t.id===pref.track)})
  const report=()=>notify(state())
  const persist=()=>{try{api.setStorageSync(KEY,pref)}catch(_){}}
  function halt(){
    token++;playing=false
    if(audio){try{audio.stop?.();audio.destroy?.()}catch(_){}audio=null}
  }
  function fail(seq){if(seq!==token)return;playing=false;block=true;report()}
  function local(track,done,failLocal){
    if(api.musicPreviewSource){done(api.musicPreviewSource(track));return}
    const raw=bytes()[track]
    if(!raw){failLocal();return}
    const fs=api.getFileSystemManager?.(), base=api.env?.USER_DATA_PATH
    if(!fs||!base){failLocal();return}
    const name=base+'/sp-piano-230-'+track+'.mp3'
    try{
      fs.access({path:name,success:()=>done(name),fail:()=>fs.writeFile({filePath:name,data:raw,encoding:'base64',success:()=>done(name),fail:failLocal})})
    }catch(_){failLocal()}
  }
  function start(){
    halt();block=false
    if(!pref.enabled||!awake||typeof api.createInnerAudioContext!=='function'){report();return}
    const seq=token
    const play=src=>{
      if(seq!==token||!src)return
      try{
        audio=api.createInnerAudioContext()
        audio.obeyMuteSwitch=true
        audio.volume=.22
        audio.loop=true
        audio.onPlay?.(()=>{if(seq===token){playing=true;block=false;report()}})
        audio.onError?.(()=>fail(seq))
        audio.src=src
        const out=audio.play()
        if(out?.catch)out.catch(()=>fail(seq))
      }catch(_){fail(seq)}
    }
    try{local(pref.track,play,()=>fail(seq))}catch(_){fail(seq)}
    report()
  }
  function wake(){if(awake)return;awake=true;if(pref.enabled)start();else report()}
  function sleep(){awake=false;halt();report()}
  function toggle(){
    if(pref.enabled&&block){awake=true;start();return}
    pref={...pref,enabled:!pref.enabled};persist()
    if(pref.enabled){awake=true;start()}else{halt();block=false;report()}
  }
  function disable(){pref={...pref,enabled:false};persist();halt();block=false;report()}
  function select(id){
    if(!valid(id))return
    pref={enabled:true,track:id};persist();awake=true;start()
  }
  report()
  return {state,wake,sleep,toggle,disable,select}
}
module.exports={KEY,tracks,controller}
