import {terrainRig} from "./trail.js";
import {rover} from "./rover.js";
import {journal} from "./journal.js";
import {shops,bazaar,counter} from "./bazaar.js";
import {cities,festival} from "./voyage.js";
import {promenade} from "./promenade.js";
import {transit} from "./transit.js";
import * as T from "three";
import {terrainData,worlds} from "./atlas.js";
import {SECTORS} from "./planets-data.js";
import {lessons,curriculum} from "./guide.js";
import {AudioEngine} from "./audio.js";
import {readInvite,production} from "./settlement.js";
import {surface} from "./surface.js";
import {hasSiteSignal,HATTY_NETWORK_ROUTE,websiteHunt} from "./website-beacons.js";
import {surfaceSignalBriefings,SIGNAL_SCAN_RANGE} from "./hidden-signals.js";
import {elevation,SURFACE_LIMIT} from "./field-guide.js";
import {nexusConcourse,nexusResidents} from "./nexus-concourse.js";
import {makeShip} from "./spacecraft.js";

const $=id=>document.getElementById(id);
const describeDirection=angle=>Math.cos(angle)>.97?"Ahead":Math.cos(angle)<-.97?"Behind":Math.sin(angle)>0?"← Left":"Right →";
const routes=[[0,0],[-9,-10],[5,-22],[16,-10],[12,7],[0,13]];
const zones={
  hub:["Nexus",0x4ddaff,0x080f29],home:["Observatory",0x59f7da,0x05132a],
  cardano:["Cardano · Meridian",0x83cbff,0x0f1e51],
  "ai-hub":["AI Hub · Lattice",0xc89dff,0x221044],
  "privacy-gadgets":["Privacy · Vault",0x44f4be,0x03252d],
  race:["Prism Run",0xffb850,0x261632],echo:["The Echo · Twin suns",0xff819e,0x32113f]
};

for(const [id,shop] of Object.entries(shops))zones[id]=[shop.name,cities[shop.city].color,0x101a30];
zones.zenith=["Zenith · Orbital station",0x80ecff,0x080f29];
for(const [id,c] of Object.entries(cities))zones[id]=[c.name+" · "+c.planet,c.color,c.sky];
for(const {id,label} of worlds)zones[id]??=[label,terrainData[id].glow,terrainData[id].sky];

export function nexus({districtUI,state,tell,orbit,book,multiplayer,renderer,design,visit,open}){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.1,400);
  const concourse=nexusConcourse(scene),crowd=nexusResidents(scene);
  const canvas=$("outpost"),ctx=canvas.getContext("2d"),menu=$("destination"),panel=$("terminal");
  const stores=document.createElement("optgroup");stores.label="City shops";
  for(const [key,shop] of Object.entries(shops))stores.append(new Option(shop.name+" · "+cities[shop.city].name,key));
  menu.append(stores);
  for(const [key,sector] of Object.entries(SECTORS)){
    const list=document.createElement("optgroup");list.label=sector.shortName;
    for(const w of worlds.filter(w=>w.sector===key&&!lessons[w.id]).sort((a,b)=>a.label.localeCompare(b.label))){
      list.append(new Option("Land · "+w.label,w.id));
    }
    if(list.children.length)menu.append(list);
  }
  const accent=new T.MeshBasicMaterial(), glow=new T.MeshBasicMaterial({transparent:true,opacity:.18,depthWrite:false});
  const stone=new T.MeshStandardMaterial({color:0x283352,roughness:.68,metalness:.38});
  const ambient=new T.HemisphereLight(0x97c8ff,0x792a82,1.65);
  const light=new T.DirectionalLight(0xffe9cc,2.2);light.position.set(8,16,10);scene.add(ambient,light);
  const group=new T.Group(),beacon=new T.Group(),guests=new Map();scene.add(group,beacon);
  const hunt=websiteHunt({enter,orbit,restoreFocus:()=>{
    if(!active())return;
    if(!$("scan").hidden)$("scan").focus({preventScroll:true});
    else {canvas.tabIndex=0;canvas.focus({preventScroll:true});}
  }});
  let returnToSignal=null;
  const whispers=surfaceSignalBriefings({restoreFocus:()=>{
    if(!active())return;
    if(returnToSignal?.isConnected)returnToSignal.focus({preventScroll:true});
    else if(!$("scan").hidden)$("scan").focus({preventScroll:true});
    else {canvas.tabIndex=0;canvas.focus({preventScroll:true});}
    returnToSignal=null;
  }});
  function showHidden(id,site,trigger=null){
    vehicle?.brake();keys.clear();drag=null;
    returnToSignal=trigger;whispers.show(id,site);
  }
  let zone="hub",index=0,start=0,heading=0,drag=null,updateAt=0,decoding=[],canScan=false;
  let codeReady=false;
  const keys=new Set();
  function mesh(g,m,x,y,z,parent=group){
    const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const disc=new T.TorusGeometry(2.35,.092,8,64);
  const ring=mesh(disc,accent,0,2.36,0,beacon);
  const glyph=mesh(new T.OctahedronGeometry(.9),new T.MeshStandardMaterial({emissive:0x164577,color:0xc2ffff,flatShading:true}),0,2.2,0,beacon);
  const inner=mesh(new T.TorusGeometry(1.8,.04,6,36,4.8),accent,0,2.36,0,beacon);
  const stars=new T.BufferGeometry(),coords=[];
  for(let i=0;i<1600;i++)coords.push(Math.random()*310-155,Math.random()*115,Math.random()*300-150);
  stars.setAttribute("position",new T.Float32BufferAttribute(coords,3));
  const sky=new T.Points(stars,new T.PointsMaterial({color:0xcdeeff,size:.34,fog:false}));scene.add(sky);
  const beaconWorld=new T.Vector3();
  const cube=new T.BoxGeometry(1,1,1),spire=new T.CylinderGeometry(.14,1,1,5);
  const chunks=new T.InstancedMesh(cube,stone,104);
  const windows=new T.InstancedMesh(cube,accent,104);
  scene.add(chunks,windows);
  function skyline(){
    const dummy=new T.Object3D();
    chunks.geometry=zone==="echo"||zone==="privacy-gadgets"?spire:cube;
    for(let i=0;i<104;i++){
      const a=i*2.399,r=44+(i%17)*1.9,h=3+Math.abs(Math.sin(i*5.77))*24;
      dummy.position.set(Math.sin(a)*r,h*.5-1,Math.cos(a)*r);
      dummy.scale.set(3.5,h,3.5);dummy.rotation.set(0,a,0);
      dummy.updateMatrix();chunks.setMatrixAt(i,dummy.matrix);
      dummy.position.y=h*.79;dummy.scale.y=.27;
      dummy.scale.x=dummy.scale.z=chunks.geometry===spire?1.95:3.55;
      dummy.updateMatrix();windows.setMatrixAt(i,dummy.matrix);
    }
    chunks.instanceMatrix.needsUpdate=windows.instanceMatrix.needsUpdate=true;
  }
  function clear(){
    for(const child of [...group.children]){
      child.traverse(obj=>{
        if(obj.isInstancedMesh)obj.dispose();
        if(obj.geometry&&obj.geometry!==cube)obj.geometry.dispose();
        if(obj.material&&![stone,accent,glow].includes(obj.material))obj.material.dispose();
      });
      group.remove(child);
    }
  }
  let chassis=null,vehicle=null,door=false;
  const steeringLabels=[
    [$("ground-pad").querySelector('[data-key="KeyA"]'),"left"],
    [$("ground-pad").querySelector('[data-key="KeyD"]'),"right"],
  ];
  function labelSteering(){
    const action=vehicle?.active?"Steer":"Strafe";
    for(const [button,direction] of steeringLabels) button?.setAttribute("aria-label",`${action} ${direction}`);
  }
  const album=journal(state,canvas,()=>zones[zone][0]+(terrain?" · "+$("forecast").textContent:""),()=>zone,id=>{menu.value=id;menu.onchange();});
  const line=transit(state,enter,say);
  let animateCity=null,linked=0,exhibit=0;
  let sculpture,terrain,landing=false,pitch=0,guest=null;
  function directory(){
    const list=$("base-list");list.replaceChildren();
    const owned=worlds.filter(w=>state.bases[w.id]);
    if(!owned.length)list.textContent="Land on any world, collect a sample and select Build base.";
    for(const w of owned){
      const b=state.bases[w.id],btn=document.createElement("button");
      btn.textContent=b.name+" · "+w.label+(b.mill?" · "+production(b)+"/6":"");
      btn.onclick=()=>{enter(w.id);terrain.focusBase();};list.append(btn);
    }
    $("visit-error").textContent="";
  }
  $("base-visit").onsubmit=e=>{
    e.preventDefault();
    const data=readInvite($("visit-code").value);
    if(!data){$("visit-error").textContent="Check the complete HU1 visit code.";return;}
    enter(data.zone,data.base);terrain.focusBase();
  };
  function landmark(){
    door=false;chassis=null;vehicle=null;labelSteering();$("drive-bar").hidden=true;
    terrain?.clear();terrain=null;landing=false;
    clear();
    animateCity?.clear?.();animateCity=null;linked=0;exhibit=0;
    const outdoors=!!curriculum[zone];
    concourse(zone==="hub");
    crowd(zone==="hub",performance.now()*.001);
    $("field").hidden=chunks.visible=windows.visible=sky.visible=!outdoors;
    if(zone==="hub"){chunks.visible=windows.visible=false;}
    else if(!outdoors&&!cities[zone]&&zone!=="zenith")skyline();
    const color=zone==="home"?[0x59f7da,0xffab63,0xbe9cff][book.light]:zones[zone][1];
    accent.color.setHex(color);glow.color.setHex(color);
    scene.background=new T.Color(zones[zone][2]);scene.fog=new T.FogExp2(zones[zone][2],.016);
    if(outdoors){
      scene.fog=new T.FogExp2(0xa9bade,.012);
      vehicle=rover(state.market.owned.includes("motor"),zone);chassis=terrainRig(group,state.garage,zone);
      terrain=surface({group,zone,open,guest,onExit:()=>enter("hub"),design,cam,state,tell,orbit,light,ambient,showHidden,face:(yaw,keep=false)=>{heading=yaw;pitch=0;if(!keep)keys.clear();updateAt=0;}});
      if (!guest && terrain) window.hattyMission?.rememberWorld(zone);
      return;
    }
    if(shops[zone]){
      chunks.visible=windows.visible=sky.visible=false;
      animateCity=bazaar(shops[zone],group,mesh);
      return;
    }
    if(cities[zone]||zone==="zenith"){
      chunks.visible=windows.visible=false;
      sky.visible=zone==="zenith";
      animateCity=promenade(group,zone,mesh,cam,light,ambient,line.rank);
      return;
    }
    sculpture=new T.Group();group.add(sculpture);
    sculpture.position.set(0,11,-21);
    if(zone==="hub"){
      for(let i=0;i<5;i++)mesh(new T.TorusGeometry(6,.11,6,64),accent,0,0,0,sculpture).rotation.y=i*Math.PI/5;
      sculpture.visible=false;
      return;
    }
    mesh(new T.CylinderGeometry(37,39,.8,64),stone,0,-.41,0);
    group.add(new T.GridHelper(51,34,color,0x435475));
    for(const radius of [7,14,21,28,35])mesh(new T.TorusGeometry(radius,.05,6,128),accent,0,.04,0).rotation.x=Math.PI/2;
    const world=mesh(new T.SphereGeometry(17,48,32),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.12,fog:false}),-38,38,-74);
    mesh(new T.TorusGeometry(24,.36,8,90),accent,world.position.x,38,-74).rotation.set(1.25,0,-.45,"ZXY");
    if(zone==="echo")mesh(new T.SphereGeometry(7,32,22),new T.MeshBasicMaterial({color:0xffce7e,fog:false}),34,23,-65);
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,x=Math.cos(a)*30,z=Math.sin(a)*30;
      mesh(new T.CylinderGeometry(1.4,1.8,1,8),stone,x,.5,z);
      mesh(new T.CylinderGeometry(.55,.55,6,8),glow,x,4,z);
      mesh(new T.OctahedronGeometry(1.3),accent,x,7.4,z);
    }
    if(zone==="home"){
      const personal=makeShip(design()); personal.position.set(0,2.1,1);personal.rotation.y=2.5;personal.scale.setScalar(1.9);group.add(personal);
      if(book.display)book.fragments.forEach((id,i)=>{
        const x=(i-1)*6;
        mesh(new T.CylinderGeometry(1,1.4,1.4,8),stone,x,.7,6);
        mesh(new T.IcosahedronGeometry(.86),new T.MeshBasicMaterial({color:zones[id][1]}),x,2.2,6);
      });
    }
    if(zone==="echo" || (zone==="home"&&book.ending)){
      for(let i=0;i<7;i++){
        const x=(i-3)*2.4;
        mesh(new T.OctahedronGeometry(.5),accent,x,7+Math.sin(i*2),-8);
        mesh(new T.ConeGeometry(.61,2.6,5),glow,x,5+Math.sin(i*2),-8);
      }
    }
  }
  function say(message,options=[]){
    const p=document.createElement("p");p.textContent=message;panel.replaceChildren(p);
    for(const [title,action] of options){
      const b=document.createElement("button");b.textContent=title;b.onclick=action;panel.append(b);
    }
  }
  function moveGate(){
    const [x,z]=zone==="race"?routes[index]:[0,0];
    beacon.position.set(x,0,z);beaconWorld.set(x,0,z);
    glyph.visible=zone!=="race";beacon.visible=zone!=="home"&&!animateCity;
  }
  let driveOnArrival=false;
  function enter(id,snapshot=null,drive=false){
    if(!Object.hasOwn(zones,id)||(id==="echo"&&!book.unlocked))return;
    hunt.close();whispers.close();guest=snapshot;driveOnArrival=drive===true;expandCab(false);swap.hidden=wide.hidden=true;
    $("base-board").hidden=id!=="hub";
    if(id==="hub")directory();
    canScan=false;$("scan").hidden=true;
    zone=id;menu.querySelector('[value="echo"]').disabled=!book.unlocked;
    menu.querySelector('[value="echo"]').textContent=book.unlocked?"Rift · The Echo":"Locked · The Echo";
    menu.value=id;index=0;start=0;heading=0;keys.clear();decoding=[];codeReady=false;
    pitch=0;drag=null;menu.parentElement.scrollTop=0;
    cam.position.set(0,2.4,13);cam.rotation.set(0,0,0);
    $("district").hidden=id!=="hub";
    if(id==="hub")districtUI.enter();
    $("port-radio").hidden=id!=="hub"||!$("port-call").textContent;
    $("resonance").hidden=id!=="hub";
    $("zone-name").textContent=zones[id][0];
    $("station-options").hidden=id!=="home";
    $("home-light").selectedIndex=book.light;$("home-display").checked=book.display;
    const site=worlds.find(w=>w.id===id);
    $("world-link").hidden=!site?.url&&id!=="ai-hub";
    $("world-link").textContent=id==="ai-hub"?"Browse AI tools":"Visit "+(site?.label||"website");
    $("world-link").onclick=()=>{
      if(id==="ai-hub"){$("deck").close();document.dispatchEvent(new Event("hatty:ai-directory"));}
      else if(site?.url)window.open(site.url,"_blank","noopener,noreferrer");
    };
    if(hasSiteSignal(id)) {
      if(!guest)visit(id);
      const progress=HATTY_NETWORK_ROUTE.includes(id)?" · "+hunt.count()+"/"+HATTY_NETWORK_ROUTE.length+" Hatty Network beacons":"";
      const title=hunt.found(id)?"Beacon found. Return to it to reopen the briefing.":"Beacon hunt: follow the direction and distance at the top. Press E or tap Scan beacon when in range.";
      say(title+progress);
    } else if(curriculum[id]) {
      if(!guest)visit(id);
      say(worlds.find(w=>w.id===id).desc+(book.completed.includes(id)?" Lesson complete. Scan to review.":" Walk to the ring and scan to learn more."));
    } else if(id==="home")say("Your ship and recovered relics are on display. Select a lighting scheme below.");
    else if(id==="race")say("Cross all six gates in order. The clock starts when you move. Follow the direction indicator.");
    else if(id==="echo")say("Seven Keepers are waiting. Scan the gate to answer their transmission.");
    else say("Meet other pilots here. Scan the ring after you collect the three words at the surface sites.",[["Visit my station",()=>enter("home")],["Start Prism Run",()=>enter("race")]]);
    line.show(zone);
    if(shops[id]){
      const shop=shops[id];
      say("Walk to the counter for the Freight exchange. Press E or tap Trade to meet "+shop.owner+".",[["Return to "+cities[shop.city].name,()=>enter(shop.city)]]);
    }
    if(guest)$("transit").hidden=true;
    landmark();moveGate();updateAt=0;
    if(!$("travel-journal").hidden)$("open-log").click();
    album();
  }
  function runLesson(id){
    vehicle?.brake();keys.clear();
    panel.scrollIntoView({block:"nearest"});
    const item=curriculum[id];
    const ask=()=>say(item.question,item.choices.map((answer,i)=>[answer,()=>{
      if(i!==item.answer){say("Try again. "+item.fact,[["Retry",ask]]);return;}
      const bonus=book.learn(id)?" +50 CR.":"";
      if(bonus)tell("lesson",id);
      if(!lessons[id]){
        const next=worlds.find(w=>w.sector===terrainData[id].sector&&!book.completed.includes(w.id));
        say(item.fact+bonus+" · "+book.completed.length+"/"+worlds.length+" lessons completed.",[
          [next?"Land · "+next.label:"Open Guide",()=>next?enter(next.id):open("guide")],
          ["Return to orbit",()=>orbit(id)]
        ]);return;
      }
      book.collect(id);say(item.fact+bonus+" Recovered "+item.artifact+" · "+item.rune+".",[
        ["Next destination",()=>enter(Object.keys(lessons).find(k=>!book.fragments.includes(k))||"hub")],
        ["View collection",()=>open("guide")]
      ]);
    }]));
    ask();
    panel.tabIndex=-1;panel.focus({preventScroll:true});
  }
  function scan(){
    if(!canScan||landing||guest||terrain?.managing)return;
    if(vehicle?.active)expandCab(false);
    const hidden=terrain?.nearHidden;
    if(hidden&&hidden.dist<SIGNAL_SCAN_RANGE){
      AudioEngine.discover();terrain.decodeHidden(hidden.site);return;
    }
    if(terrain){
      const {x,z}=terrain.target;
      if(Math.hypot(cam.position.x-x,cam.position.z-z)>=terrain.range)return;
    }
    if(terrain?.goal){vehicle.brake();terrain.collect();album();canScan=false;$("scan").hidden=true;AudioEngine.discover();return;}
    AudioEngine.ping();
    if(terrain&&hasSiteSignal(zone)){
      vehicle?.brake();keys.clear();drag=null;
      hunt.scan(zone,curriculum[zone]?()=>runLesson(zone):null);return;
    }
    if(door){enter("shop-"+zone);return;}
    if(shops[zone]){keys.clear();counter(shops[zone],state,say,enter);return;}
    if(animateCity){keys.clear();line.talk(zone,exhibit);return;}
    if(curriculum[zone])runLesson(zone);
    else if(zone==="hub"){
      if(book.unlocked){enter("echo");return;}
      if(book.fragments.length<3){
        say("Signal incomplete. Recover one word at each research site.",Object.keys(lessons).filter(id=>!book.fragments.includes(id)).map(id=>["Land · "+lessons[id].name,()=>enter(id)]));return;
      }
      function startDecode(){
        decoding=[];
        function push(word){
          if(word)decoding.push(word);
          if(decoding.length===3){
            if(book.decode(decoding.join(" ")))enter("echo");
            else say("Signal lost. Try sunrise, ocean, sunset.",[["Retry",startDecode]]);
            return;
          }
          say("Sunrise, ocean, sunset. "+decoding.join(" · "),["Tide","Dusk","Dawn"].filter(w=>!decoding.includes(w)).map(w=>[w,()=>push(w)]));
        }
        push();
      }
      startDecode();
    }else if(zone==="echo"){
      say("“We are the Keepers. We sent a map through the dark. Did anyone find their way home?”",[
        ["Return their signal",()=>{book.ending=true;book.save();say("Your answer lights the seven stars. The Keepers’ constellation now shines over your observatory.",[["Return home",()=>enter("home")]]);}]
      ]);
    }
  }
  function crew(now){
    const members=[{name:multiplayer.localCallsign+" (you)",best:book.best}];
    const present=new Set();
    for(const [id,p] of multiplayer.otherPlayers){
      const data=p.nexus;
      if(guest||terrain?.managing||terrain?.inside||!data||data.zone!==zone||zone==="home")continue;
      present.add(id);
      if(!guests.has(id)){
        const avatar=mesh(new T.CapsuleGeometry(.36,1.15,4,8),accent,0,1,0,scene);
        guests.set(id,avatar);
      }
      guests.get(id).position.set(data.x,1+(terrain?elevation(data.x,data.z,zone):0),data.z);
      members.push({name:p.name,best:data.best});
    }
    for(const [id,guest] of guests)if(!present.has(id)){guest.removeFromParent();guest.geometry.dispose();guests.delete(id);}
    const nearRelay=canScan&&!exhibit&&!door;
    const count=Number(nearRelay)+Array.from(guests.values()).filter(g=>Math.hypot(g.position.x,g.position.z)<4.5).length;
    linked=count>=2?count:0;
    if(!$("transit").hidden)line.update(zone,linked);
    if(zone==="hub"){
      sculpture.visible=linked>=2;
      $("resonance").textContent=sculpture.visible?"Star relay active · "+linked+" pilots in sync":"Star relay · Gather two pilots inside the ring to light the sky.";
    }
    const board=$("crew");board.replaceChildren();
    const title=document.createElement("small");
    title.textContent=zone==="home"?"PRIVATE STATION":(zone==="race"?"PRISM RUN":terrain?"LANDING PARTY":"PILOTS")+" · "+members.length+" PRESENT";board.append(title);
    for(const member of members.sort((a,b)=>(a.best||Infinity)-(b.best||Infinity)).slice(0,8)){
      const line=document.createElement("div");line.textContent=member.name+(zone==="race"&&member.best?"  "+(member.best/1000).toFixed(2)+" s":"");board.append(line);
    }
    updateAt=now+350;
  }
  function tick(dt){
    const now=performance.now(),w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    landing=terrain?.update(dt)??false;
    const available=vehicle&&!guest&&!landing&&!terrain.inside&&!terrain.managing;
    $("drive-bar").hidden=!available;
    if(!available&&vehicle?.active){vehicle.toggle(false);expandCab(false);}
    if(available&&driveOnArrival){
      driveOnArrival=false;
      $("drive-mode").click();
    }
    const driving=vehicle?.active;
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
    let forward=axis("KeyW","KeyS")+axis("ArrowUp","ArrowDown"),side=axis("KeyD","KeyA");
    if(landing)heading=0;
    else if(driving){
      const steer=T.MathUtils.clamp(axis("ArrowLeft","ArrowRight")-side,-1,1);
      heading+=steer*dt*1.85;side=0;forward=vehicle.step(forward,dt);
    }else heading+=axis("ArrowLeft","ArrowRight")*dt*1.85;
    const moving=forward||side;
    if(moving&&zone==="race"&&!start&&!codeReady)start=now;
    const step=landing?0:driving?dt:dt*(zone==="race"?14:7)/Math.max(1,Math.hypot(forward,side));
    const inPassage=terrain?.branching&&Math.abs(cam.position.x)>3;
    cam.position.x+=step*(side*Math.cos(heading)-forward*Math.sin(heading));
    cam.position.z-=step*(forward*Math.cos(heading)+side*Math.sin(heading));

    const dist=Math.hypot(cam.position.x,cam.position.z);
    const limit=terrain&&!terrain.inside?SURFACE_LIMIT:34;
    if(!landing&&dist>limit){cam.position.x*=limit/dist;cam.position.z*=limit/dist;vehicle?.brake();}
    if(!landing){
      cam.rotation.set(pitch,heading,0,"YXZ");
      if(terrain?.inside){
        if(inPassage)cam.position.z=T.MathUtils.clamp(cam.position.z,-2.4,2.4);
        const branch=terrain.branching&&Math.abs(cam.position.z)<=2.4;
        const width=branch?16:3;
        cam.position.x=T.MathUtils.clamp(cam.position.x,-width,width);
        cam.position.z=T.MathUtils.clamp(cam.position.z,-11,13);
        cam.position.y=2.1;
      }else if(terrain)cam.position.y=2.1+elevation(cam.position.x,cam.position.z,zone);
    }
    if(vehicle){
      const label=driving?"Exit rover":"Drive rover";
      if($("drive-mode").textContent!==label){
        $("drive-mode").textContent=label;$("drive-mode").setAttribute("aria-pressed",String(!!driving));
      }
      const speed=driving?vehicle.speed:"";
      if($("speed").textContent!==speed)$("speed").textContent=speed;
    }
    if(shops[zone]){
      const pos=cam.position;
      pos.x=T.MathUtils.clamp(pos.x,-5.6,5.6);pos.z=T.MathUtils.clamp(pos.z,1.55,15);
      animateCity(now/1000,pos);
    }else if(animateCity){
      const pos=cam.position;
      pos.x=T.MathUtils.clamp(pos.x,-8.1,8.1);
      pos.z=T.MathUtils.clamp(pos.z,-13.3,17.3);
      const distance=Math.hypot(pos.x,pos.z);
      if(distance<1.55){const angle=Math.atan2(pos.x,pos.z);pos.x=Math.sin(angle)*1.55;pos.z=Math.cos(angle)*1.55;}
      if(cities[zone]){
        if(Math.abs(pos.z-6)<2.3)pos.x=Math.min(pos.x,7.28);
        door=Math.hypot(pos.x-8,pos.z-6)<4.3;
        beaconWorld.set(door?8:0,0,door?6:0);
      }
      if(zone==="zenith"){
        exhibit=pos.z< -3&&Math.abs(pos.x)>2?Math.sign(pos.x):0;
        const offset=pos.x-exhibit*6,depth=pos.z+7,r=Math.hypot(offset,depth);
        if(exhibit&&r<2){
          const a=Math.atan2(offset,depth);
          pos.x=exhibit*6+2*Math.sin(a);pos.z=-7+2*Math.cos(a);
        }
        beaconWorld.set(exhibit*6,0,exhibit?-7:0);
      }
      animateCity(now/1000,pos,linked,state.voyage.last>=festival().epoch||linked);
    }else if(!terrain){
      sculpture.rotation.y=Math.sin(now*.00065)*.75;
      sculpture.rotation.z=now*.00015;
    }else {
      beaconWorld.copy(terrain.target);
      if(hasSiteSignal(zone)){
        beacon.position.copy(beaconWorld);
        beacon.visible=!terrain.inside&&!terrain.goal&&!landing&&!terrain.managing;
      }else beacon.visible=!terrain.inside;
    }
    glyph.rotation.y+=dt;inner.rotation.z+=dt*.6;
    beacon.rotation.y=Math.atan2(cam.position.x-beacon.position.x,cam.position.z-beacon.position.z);
    const dx=beaconWorld.x-cam.position.x,dz=beaconWorld.z-cam.position.z,d=Math.hypot(dx,dz);
    const relative=Math.atan2(-dx,-dz)-heading;
    const nearby=terrain?.nearHidden, bearing=terrain?.hiddenBearing;
    const scanHidden=!landing&&nearby&&nearby.dist<SIGNAL_SCAN_RANGE;
    const signal=terrain&&!terrain.inside&&!terrain.goal&&hasSiteSignal(zone);
    const direction=describeDirection(relative);
    const action=scanHidden?"Decode signal":door?"Enter shop":shops[zone]?"Trade · "+shops[zone].owner:exhibit?(exhibit<0?"Star atlas":"Travel log"):animateCity?"Talk · "+(cities[zone]?.guide??"Nova"):terrain?.action??"Scan beacon";
    if($("scan").textContent!==action)$("scan").textContent=action;
    canScan=!terrain?.junction&&!landing&&!guest&&!terrain?.managing&&(scanHidden||d<(terrain?.range??4.5))&&zone!=="race"&&zone!=="home";
    $("scan").hidden=!canScan;
    $("wayfinder").textContent=zone==="home"?"Observatory":codeReady?"Finish":(zone==="race"?(index+1)+"/6 · "+(start?((now-start)/1000).toFixed(1):"0")+"s · ":"")+(signal?"Beacon · ":"")+(canScan?"In range":direction+" "+Math.ceil(d)+" m");
    if(!landing&&scanHidden)$("wayfinder").textContent="Hidden signal · In range";
    else if(!landing&&bearing){
      const {x,z}=bearing.site;
      const angle=Math.atan2(cam.position.x-x,cam.position.z-z)-heading;
      const strength=bearing.dist<16?"Strong":bearing.dist<44?"Faint":"Weak";
      $("wayfinder").textContent=strength+" signal · "+describeDirection(angle);
    }else if(!landing&&nearby?.dist<17&&!canScan){
      $("wayfinder").textContent="Hidden signal nearby · "+describeDirection(Math.atan2(cam.position.x-nearby.site.x,cam.position.z-nearby.site.z)-heading);
    }
    if(exhibit)$("wayfinder").textContent=action+" · "+Math.ceil(d)+" m";
    if(terrain?.managing)$("wayfinder").textContent=guest?"Visiting":"Base camp";
    if(landing)$("wayfinder").textContent="Landing · "+Math.round(Math.max(0,cam.position.y-2))+" m";
    if(zone==="race"&&start&&d<2.25&&!codeReady){
      AudioEngine.ping();
      if(++index<routes.length)moveGate();
      else {
        codeReady=true;beacon.visible=false;
        const result=Math.round(now-start);book.best=Math.min(book.best||Infinity,result);book.save();
        say("Finished in "+(result/1000).toFixed(2)+" s. Best "+(book.best/1000).toFixed(2)+" s.",[["Race again",()=>enter("race")]]);
      }
    }
    multiplayer.nexus=guest||terrain?.managing||landing||terrain?.inside||zone==="home"?null:{zone,x:+cam.position.x.toFixed(2),z:+cam.position.z.toFixed(2),best:book.best};
    if(now>=updateAt)crew(now);
    concourse(zone==='hub',now*.001);
    crowd(zone==='hub',now*.001);
    cam.aspect=w/h;cam.updateProjectionMatrix();const view=chassis?.(cam,heading,vehicle.velocity,dt,driving)??cam;
    renderer.render(scene,view);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.drawImage(renderer.domElement,0,0,w,h);
    if(driving&&!state.garage.chase)vehicle.draw(ctx,w,h,heading,cam.position);
  }
  const stage=$("nexus-stage"),wide=document.createElement("button");
  wide.type="button";wide.hidden=true;$("drive-bar").append(wide);
  const swap=document.createElement("button");
  swap.type="button";swap.hidden=true;swap.id="rover-camera";$("drive-bar").append(swap);
  const labelCamera=()=>{swap.textContent=state.garage.chase?"Cockpit":"Chase";};
  labelCamera();
  swap.onclick=()=>{
    if(!vehicle?.active)return;
    state.garage.chase=!state.garage.chase;state.save();labelCamera();
  };
  for(const key of ["paint","tires","light"]){
    const el=$("rover-"+key);el.selectedIndex=state.garage[key];
    el.onchange=()=>{state.garage[key]=el.selectedIndex;state.save();canvas.focus({preventScroll:true});};
  }
  function expandCab(on){
    labelSteering();
    stage.classList.toggle("rover-wide",on);
    wide.textContent=on?"Show panel":"Full view";
    wide.setAttribute("aria-pressed",String(on));
    swap.hidden=wide.hidden=!vehicle?.active;
    if(on){canvas.tabIndex=0;canvas.focus({preventScroll:true});}
  }
  wide.onclick=()=>expandCab(!stage.classList.contains("rover-wide"));
  $("drive-mode").onclick=()=>{
    if(!vehicle||terrain.inside||terrain.managing||guest||landing)return;
    vehicle.toggle(!vehicle.active);expandCab(vehicle.active);keys.clear();pitch=0;
    $("field-note").textContent=vehicle.active?"W/S to drive or reverse. A/D to steer. Release to brake.":"On foot. Drag to look around.";
  };
  menu.onchange=()=>{enter(menu.value);canvas.tabIndex=0;canvas.focus({preventScroll:true});};
  $("home-light").onchange=e=>{book.light=e.target.selectedIndex;book.save();landmark();};
  $("home-display").onchange=e=>{book.display=e.target.checked;book.save();landmark();};
  $("scan").onclick=scan;$("dock-reset").onclick=()=>{enter(zone,guest);if(guest)terrain.focusBase();};
  $("dock-chat").onclick=()=>{$("deck").close();if($("chat-panel").classList.contains("hidden"))window.toggleChat();};
  const active=()=>$("deck").open&&!menu.closest("section").hidden;
  $("deck").addEventListener("keydown",e=>{
    if(!active()||$("website-beacon-dialog").open||$("hidden-signal-dialog").open||e.ctrlKey||e.metaKey||e.altKey||e.target.matches("input,select,textarea,[contenteditable]"))return;
    if(e.code==="KeyV"&&!e.repeat&&vehicle?.active)swap.click();
    if(e.code==="KeyR"&&!e.repeat&&!$("drive-bar").hidden)$("drive-mode").click();
    if(e.code==="KeyE"&&!e.repeat)scan();
    if(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)){e.preventDefault();keys.add(e.code);}
  });
  window.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",()=>{keys.clear();drag=null;vehicle?.brake();});
  for(const btn of document.querySelectorAll("#ground-pad button")){
    const drop=()=>keys.delete(btn.dataset.key);
    btn.onpointerdown=e=>{try{btn.setPointerCapture(e.pointerId);}catch{}keys.add(btn.dataset.key);};
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=drop;
  }
  canvas.onpointerdown=e=>{if(drag)return;try{canvas.setPointerCapture(e.pointerId);}catch{}drag=[e.clientX,e.clientY,e.pointerId];};
  canvas.onpointermove=e=>{if(drag&&e.pointerId===drag[2]&&!landing){heading-=(e.clientX-drag[0])*.008;if((terrain||animateCity)&&!vehicle?.active)pitch=T.MathUtils.clamp(pitch-(e.clientY-drag[1])*.005,-1,1);drag[0]=e.clientX;drag[1]=e.clientY;}};
  canvas.onpointerup=canvas.onpointercancel=e=>{if(drag&&e.pointerId===drag[2])drag=null;};
  canvas.onlostpointercapture=()=>drag=null;
  return {enter,tick,focusBase:()=>terrain?.focusBase(),leave(){
    hunt.close();whispers.close();
    animateCity?.clear?.();animateCity=null;
    terrain?.clear();terrain=null;clear();
    concourse(false);crowd(false,0);
    chassis=null;vehicle=null;expandCab(false);door=false;linked=0;exhibit=0;
    multiplayer.nexus=null;keys.clear();drag=null;
  }};
}

