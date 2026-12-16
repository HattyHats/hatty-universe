import {AudioEngine as audio,MUSIC_TRACKS} from "./audio.js";
import {BroadcastClock,bulletin,events,stations} from "./broadcast.js";

const $=id=>document.getElementById(id);
const settingsKey="hatty.radio.v1";
export function radio(deck,reduced,place,goToSun){
  const clock=new BroadcastClock();
  let shared=null;
  const music=$("bg-music"),panel=$("receiver"),banner=$("air-banner");
  let prefs={};
  try{prefs=JSON.parse(localStorage.getItem(settingsKey))||{};}catch{}
  let channel=Number.isInteger(prefs.channel)&&stations[prefs.channel]?prefs.channel:0;
  let report=0,newsTime=0,displayTime=0,wasOpen=false,paintAt=0;
  const automatic=$("radio-auto"),spoken=$("radio-voice"),alerts=$("radio-alerts");
  automatic.checked=prefs.auto!==false;spoken.checked=prefs.voice===true;alerts.checked=prefs.alerts!==false;
  const synth=window.speechSynthesis;
  let voice=null,utterance=null,bus=null;
  function save(){
    try{localStorage.setItem(settingsKey,JSON.stringify({channel,auto:automatic.checked,voice:spoken.checked,alerts:alerts.checked}));}catch{}
  }
  function voices(){
    voice=synth?.getVoices().find(v=>v.localService&&/^en/i.test(v.lang));
    spoken.disabled=!voice;$("read-report").disabled=!voice||audio.muted||!audio.volume;
    automatic.disabled=reduced.matches;
    $("radio-hint").textContent=(reduced.matches?"Reduced motion is on. Launch events manually. ":"Press G in flight to open the radio. ")+
      (!voice?"No local English voice found. Text broadcasts are available.":audio.muted||!audio.volume?"Sound effects are muted.":"Voice uses your device’s English speech engine.");
  }
  function silence(){
    if(utterance){synth.cancel();utterance=null;}
  }
  function speak(text){
    if(!voice||audio.muted||!audio.volume)return;
    silence();
    const u=new SpeechSynthesisUtterance(text);utterance=u;u.voice=voice;u.volume=audio.volume;
    u.onend=()=>{if(utterance===u)utterance=null;};
    u.onerror=ev=>{if(utterance===u){utterance=null;if(ev?.error!=="canceled"&&ev?.error!=="interrupted")$("radio-hint").textContent="Speech unavailable. Broadcast text is still available.";}};
    synth.speak(u);
  }
  function chime(kind){
    if(audio.muted||!audio.volume)return;
    try{
      audio.init();const ctx=audio.ctx;if(!ctx)return;
      if(!bus){bus=ctx.createGain();bus.connect(ctx.destination);}
      bus.gain.value=audio.volume;
      const blast=kind==="nova";
      const tones=blast?[92,54,138]:kind==="warning"?[660,494,660]:[330,494,740];
      tones.forEach((freq,i)=>{
        const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.135;
        osc.type=blast?"triangle":"sine";
        osc.frequency.setValueAtTime(freq,t);
        if(blast)osc.frequency.exponentialRampToValueAtTime(31,t+2.8);
        gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(blast?.1:.062,t+.045);
        gain.gain.exponentialRampToValueAtTime(.0001,t+(blast?3:.48));
        osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+(blast?3.1:.5));
      });
    }catch{} // Text and visuals still work without audio hardware.
  }
  function log(title,text){
    const host=$("radio-log");
    const row=document.createElement("div"),name=document.createElement("small");
    name.textContent=title;row.append(name,document.createTextNode(text));host.prepend(row);
    while(host.children.length>8)host.lastElementChild.remove();
  }
  function message(){
    if(channel!==1)return bulletin(channel,report,deck.rescue());
    return (music.paused?"Ready to play · ":"Now playing · ")+(MUSIC_TRACKS.find(t=>t.id===audio.trackId)||MUSIC_TRACKS[0]).label;
  }
  function render(){
    const data=stations[channel];
    panel.style.setProperty("--signal",data.color);
    $("frequency").textContent=data.frequency+" MHz";
    $("station-title").textContent=data.name;
    $("bulletin").textContent=message();
    $("playlist").hidden=channel!==1;
    $("broadcast-controls").hidden=channel===1;
    $("next-report").hidden=channel!==0;
    $("radio-hub").hidden=channel!==2;
    $("radio-track").value=audio.trackId;
    $("radio-play").textContent=music.paused?"Play music":"Pause music";
    Array.from($("radio-presets").children).forEach((b,i)=>b.setAttribute("aria-pressed",String(i===channel)));
    $("cancel-event").hidden=!clock.current;
    $("radio-status").textContent=shared?"Fleet broadcast · "+clock.current.name:clock.current?clock.current.name+" · paused while in the deck":
      deck.squad.active()?"Fleet schedule · Scan with a partner":
      automatic.checked&&!reduced.matches?"Next · "+events[clock.cursor].name+" in "+Math.ceil(clock.next)+" s of free flight":"Manual events only";
  }
  function draw(t){
    const c=$("spectrum"),ctx=c.getContext("2d"),w=c.clientWidth,h=c.clientHeight;
    if(!w||!h)return;
    if(c.width!==2*w||c.height!==2*h){c.width=w*2;c.height=h*2;}
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h);
    const color=stations[channel].color;
    ctx.fillStyle="#7098ac55";
    for(let j=0;j<=60;j++)ctx.fillRect(j*w/60,0,1,j%5?5:12);
    ctx.fillStyle=color;ctx.fillRect(w*(stations[channel].frequency-88)/20,0,2,18);
    // Decorative carrier wave, independent of the music element.
    for(let i=0;i<3;i++){
      ctx.beginPath();
      for(let x=0;x<=w;x+=2){
        const u=x/w;
        const y=h*.59+Math.sin(u*Math.PI)*h*.19*(Math.sin(u*(35+channel*13)+t*3+i*.55)+Math.cos(u*19-t*2+i));
        ctx.lineTo(x,y);
      }
      ctx.lineWidth=i?1:1.8;ctx.strokeStyle=color+(i?"5c":"ee");ctx.stroke();
    }
  }
  stations.forEach((s,i)=>{
    const b=document.createElement("button"),title=document.createElement("small");
    title.textContent=s.frequency+" MHz";b.append(title,document.createTextNode(s.name));b.title=s.tag;
    b.onclick=()=>{
      channel=i;newsTime=0;save();silence();render();draw(0);audio.click();
      if(i!==1&&spoken.checked)speak(message());
    };
    $("radio-presets").append(b);
  });
  for(const track of MUSIC_TRACKS)$("radio-track").add(new Option(track.label,track.id));
  $("radio-track").onchange=e=>{audio.setTrack(e.target.value);render();};
  $("radio-play").onclick=()=>audio.toggleMusic();
  $("read-report").onclick=()=>speak(message());
  $("next-report").onclick=()=>{report++;render();if(spoken.checked)speak(message());};
  $("radio-hub").onclick=()=>deck.open("nexus");
  for(const box of [spoken,alerts,automatic])box.onchange=()=>{
    save();render();
    if(box===spoken){if(spoken.checked)speak(message());else silence();}
    if(box===alerts&&!alerts.checked)displayTime=0;
  };
  document.addEventListener("hatty-audio",()=>{
    if(bus)bus.gain.value=audio.muted?0:audio.volume;
    if(audio.muted||!audio.volume)silence();
    voices();render();
  });
  for(const event of ["playing","pause","error"])music.addEventListener(event,render);
  if(synth?.addEventListener)synth.addEventListener("voiceschanged",voices);
  else if(synth)synth.onvoiceschanged=voices;
  reduced.addEventListener?.("change",()=>{voices();render();});
  function announce(code,title,text,duration){
    $("air-code").textContent=code;$("air-title").textContent=title;$("air-text").textContent=text;
    displayTime=duration;log(title,text);
    if(spoken.checked)speak(title+". "+text);
  }
  function notify(stage){
    const event=clock.current;
    if(stage==="warning"){
      if(event.id==="nova")place(event.id,shared?.point);
      chime("warning");
      announce("PRIORITY",event.name,event.warning,6);
    }else if(stage==="live"){
      if(event.id!=="nova")place(event.id,shared?.point);
      chime(event.id);
      announce("OBSERVATORY",event.name,event.live,3.5);
    }else if(stage==="end"){
      displayTime=0;newsTime=0;
    }
  }
  function trigger(name){
    const e=events.find(item=>item.name===name);
    if(!e)return;
    newsTime=0;
    shared=null;
    if(e.id==="solar")goToSun();
    notify(clock.start(e.id));
  }
  for(const e of events){
    const b=document.createElement("button");
    b.dataset.sky=e.id;b.textContent=e.name;
    b.onclick=()=>{$("deck").close();trigger(e.name);};
    $("event-options").append(b);
  }
  function stop(){
    shared=null;
    if(clock.current)clock.stop();
    displayTime=0;banner.hidden=true;
    if(bus)bus.gain.value=0;
    silence();render();
  }
  deck.squad.bind(show=>{
    if(!show){if(shared)stop();return;}
    const event=events.find(e=>e.id===show.id);
    if(!event||!Array.isArray(show.point)||show.point.length<3||!show.point.slice(0,3).every(Number.isFinite)||!Number.isFinite(show.at))return;
    const age=(Date.now()-show.at)/1000;
    if(age>=event.seconds||age<-30)return;
    shared=show;clock.start(show.id);clock.age=age;
    if(age>=0&&event.id==="nova")place(event.id,show.point);
    notify(age<0?"warning":"live");render();
  });
  $("cancel-event").onclick=stop;
  log("Aurora control","Receiver online. Tune a station or launch a sky event.");
  voices();render();
  let previous=performance.now();
  document.addEventListener("visibilitychange",()=>{previous=performance.now();});
  function tick(time,free,photo){
    const now=performance.now();
    const dt=Math.min(.5,Math.max(0,(now-previous)/1000));
    previous=now;
    const open=$("deck").open&&!panel.closest("section").hidden;
    if(open&&!wasOpen){voices();render();draw(0);}
    if(open&&!reduced.matches&&time>=paintAt){draw(time);paintAt=time+.05;}
    wasOpen=open;
    if(shared){
      const before=clock.age;
      clock.age=(Date.now()-shared.at)/1000;
      if(clock.age>=clock.current.seconds){stop();return;}
      if(before<0&&clock.age>=0)notify("live");
    }
    if(!free||document.hidden){banner.hidden=true;return;}
    displayTime=Math.max(0,displayTime-dt);
    const stage=shared?null:clock.tick(dt,!deck.squad.active()&&automatic.checked&&!reduced.matches&&!photo);
    if(stage)notify(stage);
    if(!clock.current&&!photo&&alerts.checked&&channel!==1&&(newsTime+=dt)>46){
      newsTime=0;
      if(channel===0)report++;
      chime("news");announce("GALACTIC RADIO",stations[channel].name,message(),6);
    }
    if(shared)displayTime=clock.age<0?-clock.age:Math.max(0,3.5-clock.age);
    if(clock.current&&clock.age<0){
      const line="PRIORITY  /  T−"+Math.ceil(-clock.age)+" s";
      if($("air-code").textContent!==line)$("air-code").textContent=line;
    }
    banner.hidden=photo||displayTime<=0;
  }
  return {clock,tick,trigger,stop};
}
