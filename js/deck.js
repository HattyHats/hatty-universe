import * as T from "three";
import {colonies} from "./colonies.js";
import {exchange,stock} from "./market.js";
import {journal, guide, curriculum} from "./guide.js";
import {circuit} from "./circuit.js";
import {fleet} from "./fleet.js";
import {district} from "./district.js";
import {neighborhood} from "./aurora.js";
import {AudioEngine} from "./audio.js";
import {nexus} from "./nexus.js";
import {Expedition, badges} from "./expedition.js";
import {frames, paints, jets, finishes, fittings, design, makeShip, disposeShip} from "./spacecraft.js";
import {buildHangar} from "./hangar.js";
import {atmosphere, createAnomalies} from "./cosmos.js";
import {SECTORS} from "./planets-data.js";

export function flightDeck({scene,camera,renderer,planets,passport,multiplayer,warp,prepare,toast,free}) {
  const $=s=>document.querySelector(s);
  const dialog=$("#deck");
  const state=new Expedition();
  const {hole,gates,hidden,update}=createAnomalies(scene);
  const weather=atmosphere([...planets,...hidden]);
  const traffic=neighborhood(scene,planets);
  const squad=fleet({scene,camera,multiplayer,warp,free,toast,tell,open});
  const {port,lost}=traffic;
  const items=[port,lost,...gates,hole,...hidden,...planets];
  const known=p=>p===lost?state.rescue===1:!hidden.includes(p)||state.found.includes(p.userData.label);
  const isGate=p=>gates.includes(p);
  const store="hatty.ship.v1";
  const views=["first","chase","cockpit"];
  let config=design(),view="first",angle=0;
  try { const saved=JSON.parse(localStorage.getItem(store));config=design(saved);view=views.includes(saved?.view)?saved.view:saved?.chase?"chase":"first"; } catch {}
  for(const slot of ["frame","paint","jet"]){
    const item=stock.find(s=>s.slot===slot&&s.index===config[slot]);
    if(item&&!state.market.owned.includes(item.id))config[slot]=0;
  }
  const lens=new T.PerspectiveCamera(39,1,.1,120);
  let hangar,model,ship,draft,flyby=-1,saveFailed=false;
  function previewFit(){
    if(!hangar)hangar=buildHangar();
    if(model)disposeShip(model);
    model=makeShip(draft??config);hangar.add(model);
  }
  const keyLight=new T.PointLight(0xbfe6ff,2.2,2.9);
  keyLight.position.set(-.8,1,-1.3);camera.add(keyLight);
  const rim=new T.PointLight(0xffab62,1.8,2.8);
  rim.position.set(1,.25,-2.8);camera.add(rim);
  function fitShip(){
    if(ship)disposeShip(ship);
    if(hangar)previewFit();
    ship=makeShip(config);ship.position.set(0,-.81,-1.72);ship.scale.setScalar(.21);
    ship.rotation.x=.16;camera.add(ship);ship.visible=false;
    multiplayer.shipDesign={...config};
    multiplayer._publishPresenceNow();
    try { localStorage.setItem(store,JSON.stringify({...config,view})); saveFailed=false; } catch {saveFailed=true;}
  }
  fitShip();
  const renderMarket=exchange(state,open,item=>{config[item.slot]=item.index;draft=undefined;fitShip();});
  $("#port-market").onclick=()=>open("market");
  const queuedToasts=[];
  function tell(kind,id,sector) {
    const balance=state.market.credits;
    const awards=state.visit(kind,id,sector);
    if(state.market.credits>balance)awards.push("+"+(state.market.credits-balance)+" CR");
    if(awards.length) {
      const msg=awards.join(" · ");
      if(dialog.open) queuedToasts.push(msg);
      else setTimeout(()=>{if(dialog.open)queuedToasts.push(msg);else toast("Achievement unlocked",msg);},700);
    }
  }
  // Bring existing passport discoveries into lifetime awards without adding daily visits.
  for(const p of planets) {
    const u=p.userData;
    if(passport.hasDiscovered(u.id)) {
      if(!state.worlds.includes(u.id)) state.worlds.push(u.id);
      if(!state.sectors.includes(u.sectorKey)) state.sectors.push(u.sectorKey);
    }
  }
  state.save();
  for(const p of hidden) p.visible=known(p);

  let selected=state.rescue===1?lost:port, mode="map",zoom=1,panX=0,panY=0, points=[],drag,ready=true;
  const map=$("#star-chart"),ctx=map.getContext("2d");
  const pos=new T.Vector3();
  const preview=$("#ship-view"), previewCtx=preview.getContext("2d");
  const reduceHangar=matchMedia("(prefers-reduced-motion: reduce)");
  let turnShip=null,tilt=0,idle=0,spin=!reduceHangar.matches;
  $("#hangar-spin").setAttribute("aria-pressed",String(spin));
  $("#hangar-spin").onclick=()=>{spin=!spin;idle=0;$("#hangar-spin").setAttribute("aria-pressed",String(spin));};
  reduceHangar.addEventListener("change",e=>{if(e.matches){spin=false;$("#hangar-spin").setAttribute("aria-pressed","false");}});
  for(const [id,delta] of [["#hangar-left",-.42],["#hangar-right",.42]]){
    $(id).onclick=()=>{angle+=delta;idle=3;};
  }
  preview.onpointerdown=e=>{preview.setPointerCapture(e.pointerId);turnShip=[e.clientX,e.clientY];};
  preview.onpointermove=e=>{
    if(!turnShip)return;
    angle+=(e.clientX-turnShip[0])*.012;
    tilt=T.MathUtils.clamp(tilt+(e.clientY-turnShip[1])*.009,-1.2,1.2);
    turnShip=[e.clientX,e.clientY];
  };
  preview.onlostpointercapture=()=>{turnShip=null;idle=3;};
  const book=journal();
  const districtUI=district({scene,camera,state,travel,open,tell,toast,carrier:traffic.carrier});
  const station=nexus({districtUI,state,tell,orbit:id=>travel(planets.find(p=>p.userData.id===id)),book,multiplayer,renderer,design:()=>config,open,
    visit:id=>{const p=planets.find(p=>p.userData.id===id);if(p){passport.markDiscovered(id);tell("world",id,p.userData.sectorKey);}}});
  const council=colonies(state,open,id=>{open("nexus",id);station.focusBase();});
  $("#colony-link").onclick=()=>open("colonies");
  const refreshGuide=guide(planets,book,p=>{open("map");select(p);center();},open);
  const action=$("#port-action"),follow=$("#port-follow"),touch=matchMedia("(pointer: coarse)");
  let race,elapsedFlight=0,hailed=false;
  const near=p=>camera.position.distanceToSquared(p.position)<(p===port?49:34)**2;
  function radio(){
    $("#port-call").textContent=[
      "A garbled message is waiting at the docking bay.",
      "“Wayfarer calling. Our navigation array is dark. Can anyone send us a heading?” Signal located beyond the charted lanes.",
      "Wayfarer has your route. Dock at Port Aurora to confirm the rescue.",
      "“We made it through the storm. The crew of Wayfarer owes you one.” Safe passage earned."
    ][state.rescue];
    follow.textContent=["Approach port","Follow signal","Return to port","View missions"][state.rescue];
  }
  radio();
  follow.onclick=()=>state.rescue===3?open("log"):travel(state.rescue===1?lost:port);
  const chartShuttle=document.createElement("button");
  chartShuttle.type="button";chartShuttle.id="chart-shuttle";chartShuttle.hidden=true;
  $("#chart-go").after(chartShuttle);
  function followShuttle(approach=false){
    const tracking=!traffic.shuttleMarked(),ship=traffic.markShuttle(tracking);
    if(tracking){
      if(approach&&dialog.open){dialog.close();warp(ship);}
      toast("Aurora Shuttle",`Follow the cyan lights to ${traffic.shuttleDestination()}. You stay at the controls.`,4300);
    }
    chartShuttle.textContent=tracking?"Clear shuttle route":"Follow Aurora Shuttle";
  }
  chartShuttle.onclick=()=>followShuttle(true);
  function dock(){
    if(dialog.open)dialog.close();
    const berth=new T.Object3D();
    berth.position.copy(port.position);
    berth.userData={label:"Aurora · Bay 07",radius:1.55,kind:"berth"};
    warp(berth,()=>{
      if(dialog.open)return;
      tell("dock");radio();AudioEngine.discover();
      selected=state.rescue===1?lost:port;
      open("nexus","hub");
      // Set up the departure view behind the full-screen station.
      camera.position.copy(port.position).addScaledVector(departure,port.userData.radius*4.5);
    });
  }
  const departure=new T.Vector3(0,.15,1).normalize();
  function recover(){
    if(dialog.open)dialog.close();
    tell("recover");radio();selected=port;AudioEngine.discover();
    toast("Wayfarer · Signal restored","“We have the route. Meet you at Port Aurora.”",3600);
  }
  function nearbyAction(){
    const offer=districtUI.prompt();
    if(offer)return offer;
    const shuttle=traffic.shuttleAction(camera);
    if(shuttle)return shuttle;
    if(near(port))return "Dock at Port Aurora";
    if(near(lost)&&state.rescue===1)return "Send Wayfarer a route";
    if(near(lost)&&state.rescue===2)return "Return to Port Aurora";
    return "";
  }
  function activate(){
    if(districtUI.interact())return;
    if(traffic.shuttleAction(camera)){followShuttle();return;}
    if(near(port))dock();
    else if(near(lost)&&state.rescue===1)recover();
    else if(near(lost)&&state.rescue===2)travel(port);
  }
  action.onclick=()=>{if(free())activate();};
  window.addEventListener("keydown",e=>{
    if(e.code!=="KeyR"||e.repeat||e.ctrlKey||e.metaKey||e.altKey||action.hidden||!free()||
        e.target.closest?.("input,textarea,select,[contenteditable]"))return;
    e.preventDefault();activate();
  });
  function open(tab,destination="hub",driveOnArrival=false) {
    if(!dialog.open) {
      prepare();
      dialog.showModal();
    }
    if(mode==="orbit")race.leave();
    if(mode==="nexus")station.leave();
    if(mode==="guide") window.speechSynthesis?.cancel();
    mode=tab;
    for(const b of dialog.querySelectorAll("[data-page]")) b.setAttribute("aria-pressed",String(b.dataset.page===mode));
    for(const panel of dialog.querySelectorAll("[data-panel]")) panel.hidden=panel.dataset.panel!==mode;
    if(tab==="map"){$("#chart-search").value="";list();select(selected);draw();}
    if(tab==="orbit"){race??=circuit(renderer,multiplayer,()=>config);race.enter();}
    if(tab==="colonies")council.enter(destination);
    if(tab==="market")renderMarket();
    if(tab==="ship"){draft??={...config};previewFit();controls();}
    if(tab==="log") log();
    if(tab==="guide")refreshGuide();
    if(tab==="nexus"){
      station.enter(destination,null,driveOnArrival);
      $("#port-radio").parentElement.scrollTop=0;
    }
    dialog.querySelector('[data-page="'+tab+'"]').focus();
  }
  $("#deck-open").onclick=()=>open("map");
  $("#deck-close").onclick=()=>dialog.close();
  dialog.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>open(b.dataset.page));
  dialog.addEventListener("keydown",e=>e.stopPropagation());
  dialog.addEventListener("close",()=>{
    // A queued close must not clear a freshly reopened Nexus scene.
    if(dialog.open)return;
    draft=undefined;
    if(mode==="orbit")race.leave();
    station.leave();
    if(mode==="guide")window.speechSynthesis?.cancel();
    if(!document.getElementById("lab-modal")?.classList.contains("open")&&!document.body.classList.contains("in-film")&&!document.body.classList.contains("taking-photo"))$("#deck-open").focus();
    if(queuedToasts.length){
      const msg=queuedToasts.splice(0).join(" · ");
      setTimeout(()=>{if(!dialog.open)toast("Achievement unlocked",msg);},350);
    }
  });
  function travel(p) {
    if(dialog.open)dialog.close();
    if(p===port&&near(port)){dock();return;}
    if(p===lost&&near(lost)&&state.rescue===1){recover();return;}
    if(p===hole || isGate(p)) {
      ready=false;
      warp(p,()=>pass(p));
    } else warp(p);
  }
  function pass(p) {
    if(dialog.open)return;
    ready=false;
    if(p===hole) {
      tell("sling");
      toast("Umbra slingshot","Gravity assist to the far side of the galaxy.");
      const destination=planets.filter(w=>!w.userData.isMoon).sort((a,b)=>
        b.position.distanceToSquared(hole.position)-a.position.distanceToSquared(hole.position))[0];
      warp(destination);
    } else {
      const destination=hidden[gates.indexOf(p)];
      destination.visible=true;
      tell("gate",destination.userData.label);
      toast("Wormhole transit",destination.userData.label+" is now on your map.");
      warp(destination);
    }
  }
  function caption(p){
    if(p===port)return "Orbital station · "+(state.rescue===2?"Report to Bay 07":"Nexus docking bay");
    if(p===lost)return "Distress beacon · Route requested";
    if(isGate(p))return known(hidden[gates.indexOf(p)])?"Gate to "+hidden[gates.indexOf(p)].userData.label:"Uncharted wormhole";
    if(p===hole)return "Black hole · gravity assist";
    if(hidden.includes(p))return "Hidden world · discovered";
    return SECTORS[p.userData.sectorKey].shortName+" · "+(passport.hasDiscovered(p.userData.id)?"Explored":"Unexplored");
  }
  function select(p){
    selected=p;
    $("#chart-land").hidden=!curriculum[p.userData.id];
    chartShuttle.hidden=p!==port;
    chartShuttle.textContent=traffic.shuttleMarked()?"Clear shuttle route":"Follow Aurora Shuttle";
    $("#chart-go").disabled=false;
    $("#chart-name").textContent=p.userData.label;
    $("#chart-detail").textContent=caption(p);
    $("#chart-go").textContent=p===port?(near(port)?"Dock at Port Aurora":"Approach station"):
      p===lost&&state.rescue===1?(near(lost)?"Send route":"Follow signal"):p===hole?"Ride slingshot":isGate(p)?"Enter wormhole":"Warp here";
    for(const el of $("#chart-list").children) el.setAttribute("aria-pressed",String(el.dataset.index===String(items.indexOf(p))));
  }
  function list(){
    const q=$("#chart-search").value.toLowerCase().trim(),host=$("#chart-list");
    host.replaceChildren();
    items.forEach((p,i)=>{
      if(!known(p)||!(p.userData.label+" "+caption(p)).toLowerCase().includes(q))return;
      const b=document.createElement("button"); b.dataset.index=i;
      b.textContent=p.userData.label;b.style.setProperty("--hue",color(p));
      b.onclick=()=>{select(p);center();};
      host.append(b);
    });
    if(!host.children.length)host.textContent="No matching destinations";
  }
  function color(p){return p.userData.color||SECTORS[p.userData.sectorKey].color;}
  $("#chart-search").oninput=()=>{
    list();
    const first=$("#chart-list button");
    $("#chart-go").disabled=!first;
    if(first){ select(items[Number(first.dataset.index)]); center(); }
    else { chartShuttle.hidden=true; $("#chart-land").hidden=true; $("#chart-name").textContent="No matching destination"; $("#chart-detail").textContent="Clear the filter or pick a map marker."; }
  };
  $("#chart-go").onclick=()=>travel(selected);
  $("#chart-land").onclick=()=>open("nexus",selected.userData.id);
  function scale(){return Math.min(map.clientWidth,map.clientHeight)/1550*zoom;}
  function center(){
    const s=scale();
    selected.getWorldPosition(pos);panX=-pos.x*s;panY=-pos.z*s;
  }
  function magnify(amount){
    const prev=zoom;zoom=T.MathUtils.clamp(zoom*amount,.65,10);
    panX*=zoom/prev;panY*=zoom/prev;
  }
  $("#chart-plus").onclick=()=>magnify(1.4);
  $("#chart-minus").onclick=()=>magnify(1/1.4);
  $("#chart-home").onclick=()=>{zoom=1;panX=panY=0;};
  map.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.2:1/1.2);};
  map.onpointerdown=e=>{if(drag)return;try{map.setPointerCapture(e.pointerId);}catch{}drag=[e.clientX,e.clientY,panX,panY,e.pointerId];};
  map.onpointermove=e=>{if(drag&&e.pointerId===drag[4]){panX=drag[2]+e.clientX-drag[0];panY=drag[3]+e.clientY-drag[1];}};
  map.onpointercancel=e=>{if(drag&&e.pointerId===drag[4])drag=null;};
  map.onlostpointercapture=()=>drag=null;
  map.onpointerup=e=>{
    if(!drag||e.pointerId!==drag[4])return;
    if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
      const r=map.getBoundingClientRect();
      let distance=21,hit;
      for(const [p,x,y] of points) {
        const d=Math.hypot(e.clientX-r.left-x,e.clientY-r.top-y);
        if(d<distance){hit=p;distance=d;}
      }
      if(hit){$("#chart-search").value="";list();select(hit);}
    }
    drag=null;
  };
  function draw(){
    const w=map.clientWidth,h=map.clientHeight,d=Math.min(devicePixelRatio,2);
    if(!w||!h)return;
    if(map.width!==Math.round(w*d)||map.height!==Math.round(h*d)){map.width=Math.round(w*d);map.height=Math.round(h*d);}
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
    const x0=w/2+panX,y0=h/2+panY,s=scale();
    function circle(x,y,r,fill,stroke){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
      if(fill){ctx.fillStyle=fill;ctx.fill();}
      if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
    }
    for(let i=0;i<280;i++)circle((i*313.7)%w,(i*i*17.9)%h,i%4*.25,"#bbcfff80");
    for(let i=1;i<=8;i++)circle(x0,y0,i*100*s,null,"#78bfff24");
    const px=x0+camera.position.x*s,py=y0+camera.position.z*s;
    selected.getWorldPosition(pos);
    const tx=x0+pos.x*s,ty=y0+pos.z*s;
    ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(tx,ty);ctx.strokeStyle="#99f8ff";ctx.stroke();ctx.setLineDash([]);
    points=[];
    for(const p of items){
      if(!known(p))continue;
      p.getWorldPosition(pos);
      const x=x0+pos.x*s,y=y0+pos.z*s,c=color(p);
      points.push([p,x,y]);
      const r=p.userData.kind?6:p.userData.isMoon?2.3:4;
      circle(x,y,r+5,c+"23");
      circle(x,y,r,p.userData.kind?"#020517":c,c);
      if(p.userData.kind)circle(x,y,r+3,null,c);
    }
    circle(px,py,5,"white","#38bdf8");circle(px,py,10,null,"white");
    circle(tx,ty,14,null,"#75efff");
    ctx.font="bold 12px monospace";ctx.fillStyle="white";ctx.shadowColor="black";ctx.shadowBlur=4;
    ctx.fillText("YOU",px-10,py+25);
    ctx.fillText(selected.userData.label,Math.max(5,Math.min(w-ctx.measureText(selected.userData.label).width-6,tx+17)),Math.max(18,Math.min(h-20,ty-12)));
    ctx.shadowBlur=0;
    $("#chart-distance").textContent=Math.round(camera.position.distanceTo(selected.getWorldPosition(pos)))+" ly";
  }
  const partNames={
    paint:["Ion blue","Violet","Coral","Mint","Sunburst","Rose","Pearl"],
    jet:["Glacier","Ember","Orchid","Solar flare"]
  };
  const parts=[["frame",frames],["finish",finishes],["paint",paints],["jet",jets],["fitting",fittings]];
  function controls(){
    const pending=parts.some(([key])=>draft[key]!==config[key]);
    for(const [key,options] of parts){
      const box=$("#ship-"+key);box.replaceChildren();
      options.forEach((value,i)=>{
        const item=stock.find(s=>s.slot===key&&s.index===i);
        const locked=item&&!state.market.owned.includes(item.id);
        const name=partNames[key]?.[i]??value;
        const b=document.createElement("button");b.type="button";b.dataset.partIndex=String(i);
        b.setAttribute("aria-pressed",String(draft[key]===i));
        b.textContent=locked?name+" · "+item.price+" CR in Market":name;
        if(partNames[key]){b.classList.add("hangar-swatch");b.style.setProperty("--swatch",value);}
        if(locked)b.classList.add("hangar-locked");
        b.onclick=()=>{
          if(locked){open("market");return;}
          draft[key]=i;previewFit();controls();
          box.querySelector('[data-part-index="'+i+'"]').focus({preventScroll:true});
        };
        box.append(b);
      });
    }
    const name=frames[draft.frame]+" · "+finishes[draft.finish]+" · "+fittings[draft.fitting];
    $("#hangar-fit-status").textContent=(pending?"Previewing: ":"Equipped: ")+name+(saveFailed&&!pending?" · Saved for this visit only":"");
    $("#hangar-equip").disabled=$("#hangar-reset").disabled=!pending;
    for(const b of dialog.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed",String(view===b.dataset.view));
  }
  $("#hangar-equip").onclick=()=>{if(!draft)return;config=design(draft);fitShip();controls();$("#hangar-fit-status").tabIndex=-1;$("#hangar-fit-status").focus({preventScroll:true});};
  $("#hangar-reset").onclick=()=>{draft={...config};previewFit();controls();$("#hangar-fit-status").tabIndex=-1;$("#hangar-fit-status").focus({preventScroll:true});};
  function changeView(next) {
    view=next;
    try{localStorage.setItem(store,JSON.stringify({...config,view}));}catch{}
    for(const b of dialog.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed",String(view===b.dataset.view));
  }
  for(const b of dialog.querySelectorAll("[data-view]")) b.onclick=()=>changeView(b.dataset.view);
  function log(){
    state.roll();
    $("#deck-total").textContent=state.days+" daily sets  ·  "+state.found.length+"/2 hidden worlds";
    function rows(host,entries) {
      host.replaceChildren();
      for(const [name,n,max,desc] of entries){
        const card=document.createElement("article");
        const title=document.createElement("strong"),bar=document.createElement("progress"),detail=document.createElement("small");
        title.textContent=(n>=max?"✓  ":"")+name;bar.max=max;bar.value=n;
        bar.setAttribute("aria-label",name);
        detail.textContent=(desc?desc+"  ·  ":"")+Math.min(n,max)+" / "+max;
        card.append(title,bar,detail);host.append(card);
      }
    }
    rows($("#day-log"),state.missions());
    rows($("#badge-log"),badges.map(([name,desc,c,max])=>[name,c(state),max,desc]));
  }
  let elapsed=0;
  const _fwd=new T.Vector3(),_lastFwd=new T.Vector3(0,0,-1);
  function tick(dt,fast,boost=false,photo=false) {
    elapsed+=dt;
    weather(dt,camera,fast);update(dt,camera);
    const cruising=free()&&!dialog.open;
    traffic.tick(dt,camera,fast,window.hasEnteredUniverse,state.rescue);
    districtUI.tick(dt);
    squad.tick(dt);
    const prompt=cruising?nearbyAction():"";
    action.hidden=!prompt;
    const label=prompt+(touch.matches?"":"  ·  R");
    if(prompt&&action.textContent!==label)action.textContent=label;
    if(cruising&&!hailed&&$("#air-banner").hidden&&(elapsedFlight+=dt)>6){
      hailed=true;
      if(state.rescue!==3&&!prompt){
        AudioEngine.ping();
        toast("Incoming · Port Aurora",["A distress call is waiting at Bay 07. Open the galaxy map to approach.","Wayfarer is still transmitting. Follow its signal on the galaxy map.","Wayfarer is safe. Dock at Port Aurora to report back."][state.rescue],5400);
      }
    }
    const show=flyby>=0&&flyby<5.45;
    ship.visible=show||view==="chase" && window.hasEnteredUniverse && !dialog.open && !photo;
    keyLight.visible=rim.visible=ship.visible;
    for(const jet of ship.userData.plumes)jet.scale.z=(show?.36+T.MathUtils.smoothstep(flyby,2.8,5)*2:boost?2.4:.62)+Math.random()*.07;
    _fwd.set(0,0,-1).applyQuaternion(camera.quaternion);
    const turnRate=T.MathUtils.clamp(_lastFwd.x*_fwd.z-_lastFwd.z*_fwd.x,-.45,.45);
    _lastFwd.copy(_fwd);
    ship.rotation.z=T.MathUtils.lerp(ship.rotation.z,-turnRate*2,.2);
    ship.scale.setScalar(Math.min(.21,.205*camera.aspect));
    ship.position.set(0,camera.aspect<.82?-.55:-.68,-1.85);
    ship.rotation.x=.26;ship.rotation.y=0;
    if(show){
      const u=T.MathUtils.smoothstep(flyby,0,5.1),leave=T.MathUtils.smoothstep(flyby,4.35,5.45);
      ship.position.set((u-.5)*.17,.14,-2-leave*7);
      ship.rotation.set(.36+u*.09,-2.45*(1-u),.14*(1-u),"XYZ");
      ship.scale.setScalar(Math.min(.43,camera.aspect*.39)*(1-leave));
    }
    if(dialog.open){
      if(mode==="colonies"){council.tick();return true;}
      if(mode==="orbit"){race.tick();return true;}
      if(mode==="nexus"){station.tick(dt);return true;}
      if(mode==="map"&&elapsed>.055){draw();elapsed=0;}
      if(mode==="log"&&elapsed>1){if(state.roll())log();elapsed=0;}
      if(mode==="ship"){
        idle-=dt;
        if(spin&&!turnShip&&idle<=0)angle+=dt*.27;
        model.rotation.set(tilt,angle,0,"YXZ");
        const w=preview.clientWidth,h=preview.clientHeight;
        if(w&&h){
          lens.aspect=w/h;lens.position.set(4.55,3.02,-6.6).multiplyScalar(Math.max(1,1/lens.aspect));
          lens.lookAt(0,.05,0);lens.updateProjectionMatrix();
          renderer.render(hangar,lens);
          if(preview.width!==w||preview.height!==h){preview.width=w;preview.height=h;}
          previewCtx.drawImage(renderer.domElement,0,0,w,h);
        }
      }
      return true;
    }
    if(free() && !dialog.open) {
      const nearby=[hole,...gates].find(p=>camera.position.distanceTo(p.position)<p.userData.radius*1.18);
      if(nearby&&ready)pass(nearby);
      if(!nearby)ready=true;
    }
    return false;
  }
  return {tick,open,squad,rescue:()=>state.rescue,flyby:t=>{flyby=t;},hole,sun:planets.find(p=>p.userData.isSun),design:()=>config,view:()=>view,
    cycle(){changeView(views[(views.indexOf(view)+1)%views.length]);toast("Flight view",view==="first"?"Clear":view==="chase"?"Chase":"Cockpit",1200);},
    active:()=>dialog.open,visit:u=>tell("world",u.id,u.sectorKey),lab:id=>tell("lab",id)};
}
