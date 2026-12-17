import * as T from "three";
import {fleetService,fleetCode,sites,inRange} from "./fleet-room.js";
import {AudioEngine} from "./audio.js";

const $=id=>document.getElementById(id);

// A file preview can host an expedition in tabs of the same browser.
// The host runs the same room rules as the WebSocket relay.
function localRoom(mp,code,host,receive){
  const channel=new BroadcastChannel("hatty.starfall."+code);
  const me=mp.localPlayerId,seen=new Map();
  let closed=false,lastReply=Date.now();
  function reply(to,payload){
    if(to===me)receive(payload);
    else channel.postMessage({to,payload});
  }
  const service=host?fleetService(reply):null;
  function send(command){
    if(host)service.handle(me,command);
    else channel.postMessage({from:me,command});
  }
  function publish(){
    if(closed)return;
    const pos=JSON.parse(mp._buildPresencePayload());
    channel.postMessage({from:me,pos,host});
    service?.presence(me,pos);
    const now=Date.now();
    if(host){
      for(const [id,stamp] of seen)if(now-stamp>18000){service.leave(id);seen.delete(id);}
    }else if(now-lastReply>18000)receive({disconnected:true});
  }
  channel.onmessage=({data:m})=>{
    if(m.to===me&&m.payload){lastReply=Date.now();receive(m.payload);return;}
    if(m.ended){receive({disconnected:true});return;}
    if(!m.from||m.from===me)return;
    if(m.command&&host){
      seen.set(m.from,Date.now());
      service.handle(m.from,{...m.command,id:m.from,code});
    }
    if(m.pos){
      if(m.host)lastReply=Date.now();
      if(host){seen.set(m.from,Date.now());service.presence(m.from,m.pos);}
      if(!mp.mqttClient?.connected)mp._handleIncomingPresence(m.pos);
    }
  };
  const interval=setInterval(publish,300);
  function close(){
    if(closed)return;
    closed=true;clearInterval(interval);
    if(host)channel.postMessage({ended:true});
    else send({action:"leave"});
    channel.close();window.removeEventListener("pagehide",close);
  }
  window.addEventListener("pagehide",close);
  return {send,publish,close};
}

export function fleet({scene,camera,multiplayer:mp,warp,free,toast,tell,open}){
  const me=mp.localPlayerId,dialog=$("deck"),action=$("fleet-action");
  let room=null,local=null,pending=null,lastShow=null,share=null,ready=false;
  const mine=()=>room?.members.find(m=>m.id===me);
  const captain=()=>room?.members[0]?.id===me;
  const status=text=>{$("fleet-msg").textContent=text;};
  const marker=new T.Group();scene.add(marker);marker.visible=false;
  const material=new T.MeshBasicMaterial({color:0x7af9ef});
  for(let i=0;i<3;i++){
    const ring=new T.Mesh(new T.TorusGeometry(5+i*.82,.07,6,72),material);
    ring.rotation.y=i*1.05;marker.add(ring);
  }
  marker.add(new T.Mesh(new T.OctahedronGeometry(2.3),new T.MeshBasicMaterial({color:0xebfeff,wireframe:true})));
  function send(action,fields={}){
    const command={type:"fleet",action,id:me,name:mp.localCallsign,...fields};
    if(local)local.send(command);
    else if(mp.fleetReady&&mp.wsRelay?.readyState===1)mp.wsRelay.send(JSON.stringify(command));
    else status("Waiting for a fleet connection.");
  }
  function clear(text){
    clearTimeout(pending);pending=null;
    local?.close();local=null;room=null;lastShow=null;ready=false;
    share?.(null);render();status(text);
  }
  function receive(data){
    if(data.disconnected||data.left){
      if(!room&&!pending&&data.disconnected){render();return;}
      clear(data.left?"You left the fleet.":"Fleet connection ended. Create or join another fleet.");return;
    }
    if(data.ready){render();return;}
    clearTimeout(pending);pending=null;
    if(data.error){if(!room)clear(data.error);else status(data.error);return;}
    if(!sites[data.index]||!Array.isArray(data.members)||!Array.isArray(data.completed)||
      !data.members.every(m=>m&&typeof m==="object"&&typeof m.id==="string")||!data.members.some(m=>m.id===me))return;
    const old=room;
    room={...data,completed:data.completed.filter(i=>Number.isInteger(i)&&sites[i])};
    if(!old||old.index!==room.index){
      status("");marker.position.fromArray(sites[room.index].point);material.color.set(sites[room.index].color);
      if(old&&!dialog.open)toast("Fleet course",sites[room.index].name+" selected. Open Fleet to warp.");
    }
    const previouslyCredited=old?.index===room.index&&old.members.find(m=>m.id===me)?.credited;
    if(mine().credited&&!previouslyCredited)tell("survey",room.index);
    const show=room.show;
    if(show?.at!==lastShow){
      lastShow=show?.at;
      const offset=local?0:mp.fleetOffset||0;
      if(show&&show.at>Date.now()+offset-22000){
        if(dialog.open&&!$("fleet-console").closest("section").hidden&&old&&mine().scan)dialog.close();
        share?.({...show,at:show.at-offset});
      }else if(!show)share?.(null);
    }
    render();
  }
  mp.onFleet=data=>{if(!local)receive(data);};
  function connect(host){
    if(room||pending)return;
    const code=host?fleetCode():$("fleet-code").value.trim().toUpperCase();
    if(!/^[A-Z2-9]{6}$/.test(code)){status("Enter the six-character code from your captain.");return;}
    if(!mp.fleetReady){
      if(mp.wsRelay||mp.customRelayUrl){status("Not connected to a fleet relay yet. Check the shared address under Settings → Pilot & Comms Relay.");return;}
      try{local=localRoom(mp,code,host,receive);}
      catch{status("Tab sharing unavailable. Open the multiplayer launcher instead.");return;}
    }
    status("Connecting…");
    pending=setTimeout(()=>clear("No response. Check that both pilots are using the same relay or browser."),4500);
    send(host?"create":"join",{code});
    if(!local)mp._publishPresenceNow();
  }
  $("fleet-create").onclick=()=>connect(true);
  $("fleet-join").onsubmit=e=>{e.preventDefault();connect(false);};
  $("fleet-leave").onclick=()=>{if(local)clear("Fleet closed on this tab.");else send("leave");};
  $("fleet-copy").onclick=async()=>{
    try{await navigator.clipboard.writeText(room.code);status("Fleet code copied.");}
    catch{status("Share the code shown above.");}
  };
  $("fleet-replay").onclick=()=>{send("replay");};
  $("fleet-fly").onclick=()=>{
    if(!room)return;
    const target=new T.Object3D(),slot=mine().slot;
    target.position.fromArray(sites[room.index].point);
    const rank=Math.ceil(slot/2);
    target.userData={label:sites[room.index].name,radius:12,fleetSlot:[(slot%2?1:-1)*rank*8,4+rank*1.8,52+rank*4]};
    dialog.close();warp(target,()=>{local?.publish();mp._publishPresenceNow();});
  };
  function scan(){
    if(!room||!mine()?.here||mine().scan)return;
    if(dialog.open)dialog.close();
    AudioEngine.ping();send("scan",{index:room.index});
  }
  $("fleet-scan").onclick=scan;
  action.onclick=()=>ready?scan():open("fleet");
  for(const [index,site] of sites.entries()){
    const button=document.createElement("button");
    button.style.setProperty("--site",site.color);
    const tag=document.createElement("small"),title=document.createTextNode(site.name),label=document.createElement("span");
    label.textContent=site.label;
    button.append(tag,document.createElement("i"),title,label);
    button.onclick=()=>send("route",{index});
    $("fleet-sites").append(button);
  }
  function render(){
    const relay=mp.fleetReady&&!local;
    $("fleet-mode").textContent=relay?"Multiplayer relay · Share the code with pilots on this relay.":mp.customRelayUrl&&!local?"Shared relay · Connecting or unavailable. Check Settings → Pilot & Comms Relay.":"Same-browser tabs only. To play on separate devices, connect both to the same shared relay in Settings.";
    $("fleet-lobby").hidden=!!room;
    $("fleet-room").hidden=$("fleet-commands").hidden=!room;
    $("fleet-invite").textContent=room?.code||"";
    $("fleet-total").textContent=room?room.members.length+" / 6 pilots":"Awaiting pilots";
    const host=captain(),completed=room?.completed||[];
    Array.from($("fleet-sites").children).forEach((b,i)=>{
      b.disabled=!host||room?.index===i;
      b.setAttribute("aria-pressed",String(room?.index===i));
      b.firstChild.textContent=completed.includes(i)?"✓ Surveyed":room?.index===i?"Active":"Site 0"+(i+1);
    });
    $("fleet-pilots").replaceChildren();
    if(!room)return;
    for(const [index,m] of room.members.entries()){
      const line=document.createElement("div"),info=document.createElement("small");
      info.textContent=(index===0?"Captain":"Wing "+m.slot)+" · "+(m.scan?"Scanned":m.here?"In range":"En route");
      line.append(document.createTextNode(m.name+(m.id===me?" (you)":"")),info);
      $("fleet-pilots").append(line);
    }
    const done=completed.includes(room.index);
    ready=mine().here&&!mine().scan;
    $("fleet-scan").disabled=!ready;
    $("fleet-scan").textContent=mine().scan?(mine().credited?"Survey complete":"Waiting for scan"):"Scan beacon";
    $("fleet-replay").hidden=!done||!host;
    $("fleet-instructions").textContent=done&&!mine().credited?"Scan with a partner here for personal credit, even after the event.":completed.length===3?"All sites surveyed. Revisit a site to replay its event.":done?
      (host?"Choose the next site above, then warp to formation.":"Waiting for the captain to select another site."):
      "Warp to "+sites[room.index].name+" and scan from two ships. Stay within 72 ly until the second scan.";
  }
  render();
  return {
    bind(fn){share=fn;},
    active:()=>!!room,
    tick(dt){
      marker.visible=!!room&&!room.completed.includes(room.index);
      if(marker.visible){marker.rotation.y+=dt*.37;marker.rotation.x+=dt*.18;}
      if(!room||!free()||!inRange(camera.position,room.index)){action.hidden=true;return;}
      const done=room.completed.includes(room.index);
      const label=ready?"Scan · "+sites[room.index].name:done&&mine().credited?"Fleet · "+room.completed.length+"/3 surveyed":mine().scan?"Fleet · Waiting for partner":"Fleet · Linking";
      if(action.textContent!==label)action.textContent=label;
      action.hidden=false;
    }
  };
}
