import {AudioEngine as audio} from "./audio.js";

// One wind bed and a pair of quiet resonators. Release and disconnect sources on every scene change.
let current;
export function silence(){
  if(!current)return;
  const {master,nodes,sources}=current;
  current=null;
  const now=audio.ctx?audio.ctx.currentTime:0;
  try{master.gain.setTargetAtTime(0,now,.03);}catch{}
  for(const src of sources){try{src.stop(now+.18);}catch{}}
  setTimeout(()=>{for(const n of nodes){try{n.disconnect();}catch{}}},240);
}
function start(ctx,index){
  const master=ctx.createGain(),filter=ctx.createBiquadFilter(),wind=ctx.createBufferSource();
  master.gain.value=0;master.connect(ctx.destination);
  wind.buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
  const data=wind.buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
  wind.loop=true;filter.type="lowpass";wind.connect(filter).connect(master);wind.start();
  const sources=[wind],tones=[],nodes=[wind,filter,master];
  for(const ratio of [1,1.5]){
    const tone=ctx.createOscillator(),level=ctx.createGain();
    tone.frequency.value=(68+index*11%83)*ratio;
    level.gain.value=0;tone.connect(level).connect(master);tone.start();
    tones.push(level.gain);sources.push(tone);nodes.push(tone,level);
  }
  return {index,master,filter,tones,sources,nodes,at:-1};
}
export function soundscape(index,kind,{t,storm,day},cave=false){
  if(audio.muted||!audio.volume||document.hidden){silence();return;}
  if(!audio.ctx)try{audio.init();}catch{}
  const ctx=audio.ctx;
  if(!ctx||ctx.state!=="running"){silence();return;}
  if(current&&current.index!==index)silence();
  current??=start(ctx,index);
  const now=ctx.currentTime;
  if(now-current.at<.1)return;
  current.at=now;
  const {master,filter,tones}=current;
  const high=kind==="Rain squall"?4400:kind==="Snowfall"?480:1250;
  filter.frequency.setTargetAtTime(cave?115:240+index*13%200+high*storm+55*Math.sin(t),now,.12);
  master.gain.setTargetAtTime(audio.volume*(cave?.055:.075+storm*.09),now,.12);
  tones[0].setTargetAtTime(.095+.04*Math.sin(t*.47),now,.16);
  tones[1].setTargetAtTime((.05+.08*(1-day))*(1+Math.sin(t*(.7+index%5*.1))),now,.16);
}
if(typeof document!=="undefined")document.addEventListener("visibilitychange",()=>{if(document.hidden)silence();});
