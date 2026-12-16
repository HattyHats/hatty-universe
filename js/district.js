import * as T from "three";
import {dayKey} from "./expedition.js";
import {AudioEngine} from "./audio.js";

const $=id=>document.getElementById(id);
const tau=2*Math.PI;
const light=color=>new T.MeshBasicMaterial({color});
const metal=color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.28,metalness:.3});
function part(parent,geometry,material,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function site(scene,label,x,y,z){
  const group=new T.Group();
  group.position.set(x,y,z);group.userData={label,radius:7,fleetSlot:[0,3,32]};
  scene.add(group);return group;
}

// Broken pressure hull, exposed ribs and a slowly rotating debris field.
function derelict(scene){
  const root=site(scene,"Kestrel",-309,126,224);
  const hull=new T.Group();root.add(hull);
  const steel=metal(0x7685a2),charcoal=metal(0x28304a),orange=light(0xff904c);
  const box=new T.BoxGeometry();
  hull.rotation.set(.22,.38,-.32);
  for(const side of [-1,1]){
    const end=new T.Group();hull.add(end);
    end.position.x=side*6;end.rotation.z=side*.23;
    part(end,new T.CylinderGeometry(2.3,2.6,7,8),charcoal).rotation.z=Math.PI/2;
    for(let i=0;i<4;i++){
      part(end,new T.TorusGeometry(2.55,.21,6,12),steel,i*1.8-2.7).rotation.y=Math.PI/2;
      part(end,box,steel,i*1.6-2.5,2.4,0).scale.set(1.48,.42,2.1);
      part(end,box,orange,i*1.6-2.5,.6,2.36).scale.set(.75,.22,.18);
      part(end,box,steel,-side*4,Math.cos(i*1.57)*2,Math.sin(i*1.57)*2).scale.set(1.2+i*.38,.22,.3);
    }
    part(end,box,steel,0,-4,0).scale.set(.4,4,.5);
    part(end,box,metal(0x34699e),0,-6,0).scale.set(6,.17,3);
  }
  const debris=new T.InstancedMesh(new T.DodecahedronGeometry(1),steel,68);
  const d=new T.Object3D();
  for(let i=0;i<68;i++){
    d.position.set(Math.sin(i*31)*14,Math.cos(i*12)*7,Math.sin(i*43)*5);
    d.rotation.set(i,2*i,0);d.scale.set(.1+i%6*.11,.1,.24);d.updateMatrix();debris.setMatrixAt(i,d.matrix);
  }
  root.add(debris);
  return {root,animate(t){debris.rotation.z=t*.034;hull.rotation.x=.22+.12*Math.sin(t*.5);orange.color.setHSL(.06,1,.45+.25*Math.sin(t*3));}};
}

// The Vey communicate with ripples travelling down translucent fins.
function visitor(scene){
  const root=site(scene,"Vey nursery",234,-102,349);
  const body=new T.Group();root.add(body);
  const pearl=light(0xfff3b0),aqua=light(0x63fff4);
  const silk=new T.MeshBasicMaterial({color:0x579ffb,transparent:true,opacity:.36,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false});
  part(body,new T.SphereGeometry(1,32,20),metal(0x2659a5)).scale.set(2.3,1.55,4.2);
  part(body,new T.SphereGeometry(1,24,16),silk).scale.set(2.65,1.85,4.35);
  for(const s of [-1,1])part(body,new T.SphereGeometry(.45,16,12),pearl,s*1.27,.33,3.32);
  for(let i=0;i<5;i++)part(body,new T.TorusGeometry(1.2+i*.14,.055,6,32,2.8),aqua,0,0,2.8-i*.86).rotation.z=.17;
  const fins=[];
  for(const side of [-1,1]){
    const geo=new T.PlaneGeometry(1,1,32,12);
    const skin=part(body,geo,silk);
    const lines=new T.LineSegments(new T.BufferGeometry(),aqua);
    lines.geometry.setAttribute("position",geo.attributes.position);
    const indices=[];
    for(let j=0;j<=12;j+=3)for(let i=0;i<32;i++)indices.push(j*33+i,j*33+i+1);
    lines.geometry.setIndex(indices);body.add(lines);
    skin.frustumCulled=lines.frustumCulled=false;
    fins.push({side,pos:geo.attributes.position});
  }
  const tendrils=new T.BufferGeometry(),strands=new T.Float32BufferAttribute(new Float32Array(9*40*6),3);
  tendrils.setAttribute("position",strands);
  const tails=new T.LineSegments(tendrils,new T.LineBasicMaterial({color:0xffbb7e,transparent:true,opacity:.78}));
  tails.frustumCulled=false;body.add(tails);
  const young=[body.clone(),body.clone()];
  for(const child of young){child.scale.setScalar(.24);root.add(child);}
  const halo=part(root,new T.TorusGeometry(13,.028,6,96),aqua);
  halo.rotation.x=.44;
  return {root,animate(t){
    body.position.y=Math.sin(t)*.8+1;body.rotation.set(.69,.32*Math.sin(t*.54),-.14);
    young.forEach((child,i)=>{
      const s=i?1:-1;
      child.position.set(s*(7+Math.sin(t+i)),-5.4+Math.cos(t+i),-2);
      child.rotation.set(.5,s*.6,.22*s);
    });
    for(let j=0;j<9;j++){
      const spread=(j-4)/4;
      for(let n=0;n<80;n++){
        const u=Math.ceil(n/2)/40;
        strands.setXYZ(j*80+n,spread*(1+4*u)+u*Math.sin(u*8-t*2+j*.36),
          Math.sin(u*6-t*2+j*.6)*u*1.5,-2-u*(11-5*Math.abs(spread)));
      }
    }
    strands.needsUpdate=true;
    for(const {side,pos} of fins){
      for(let i=0;i<=32;i++){
        const u=i/32,wave=Math.sin(4*u-t*1.9)*u*3;
        for(let j=0;j<=12;j++){
          const v=j/12;
          pos.setXYZ(j*33+i,side*(1+11*u),wave+.7*Math.sin(v*Math.PI),3-u*u*8-v*(7-6.85*u));
        }
      }
      pos.needsUpdate=true;
    }
  }};
}

export function district({scene,camera,state,travel,open,tell,toast,carrier}){
  const wreck=derelict(scene),vey=visitor(scene);
  const convoy=site(scene,"Merchant convoy",0,0,0);
  for(const i of [-1,0,1]){
    const ship=carrier();
    ship.scale.setScalar(i?.42:.68);
    ship.position.set(i*9,i?-2:1,i?-5:0);ship.rotation.y=-1.1;
    convoy.add(ship);
  }
  const manifest=[
    ["Mara","Copper Finch","seed vaults","the colony’s first orchard"],
    ["Tavi","High Tide","water filters","the south dock’s kitchens"],
    ["Ivo","Blue Hour","prism lenses","a school observatory"]
  ];
  let loaded="",trade=false,time=0,routeDay="",job,channel=[],note="";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const nearby=obj=>camera.position.distanceToSquared(obj.position)<46*46;
  let rollover;
  function refresh(){
    rollover=new Date().setHours(24,0,0,0);
    routeDay=dayKey();
    const now=new Date();
    job=manifest[(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)%manifest.length];
    convoy.userData.label=job[1];
  }
  refresh();
  function render(){
    const host=$("dispatch");host.replaceChildren();
    $("trade-tab").setAttribute("aria-pressed",String(trade));
    $("story-tab").setAttribute("aria-pressed",String(!trade));
    function text(tag,value){
      const el=document.createElement(tag);el.textContent=value;host.append(el);return el;
    }
    const button=(label,fn)=>{const b=text("button",label);b.onclick=fn;return b;};
    function course(target,label){
      button(label,()=>{if(target===convoy)loaded=routeDay;travel(target);}).className="district-launch";
    }
    if(trade){
      const [name,ship,cargo,goal]=job;
      text("small","DAILY CONVOY   /   "+state.deliveries+" DELIVERED");
      text("strong",name+" · "+ship);
      if(state.delivered===routeDay){
        text("p","“The "+cargo+" arrived intact. Thank you, pilot.” A new ship calls at local midnight.");
      }else{
        text("p","“We’re carrying supplies for "+goal+". Can you bring the "+cargo+" out to our convoy?”");
        course(convoy,loaded===routeDay?"Rejoin convoy":"Load cargo & intercept");
      }
      return;
    }
    text("small",["01  /  SALVAGE","02  /  THE SONG","03  /  FIRST CONTACT","EPILOGUE"][state.contact]);
    if(!state.contact){
      text("strong","The missing chorus");
      text("p","Mara · Dockmaster");
      text("p","“We evacuated the Kestrel nine years ago. Last night its empty bridge started singing. Bring me the flight recorder.”");
      course(wreck.root,"Find the Kestrel");
    }else if(state.contact===1){
      text("strong","A voice in the static");
      text("p","“The recorder picked up a distress song. Match the three tones to locate its source.”");
      text("strong","LOW   ·   HIGH   ·   MID");
      if(channel.length<3){
        text("p",note||"Echo the pattern");
        for(const tone of ["Low","Mid","High"])button(tone,()=>{
          AudioEngine.ping({Low:330,Mid:440,High:660}[tone]);
          if(tone===["Low","High","Mid"][channel.length]){
            channel.push(tone);note=channel.join("  /  ");
          }else{channel=[];note="Signal lost. Start again with Low.";}
          render();
        });
      }else course(vey.root,"Follow the song");
    }else if(state.contact===2){
      text("strong","The Vey");
      text("p","“We followed your lights through the dark. Our young need somewhere quiet. Where shall we go?”");
      text("p","Choose their permanent home on this device.");
      button("Open Aurora’s harbor",()=>answer("harbor"));
      button("Protect the nursery",()=>answer("wild"));
    }else{
      const harbor=state.pact==="harbor";
      text("strong",harbor?"Harbor of lights":"A quiet sky");
      text("p",harbor?"A Vey now circles Port Aurora. Every evening the shuttles dim their lights to hear the young sing.":"The convoy has diverted around the nursery. The Vey keep singing beneath the stars.");
      course(vey.root,"Visit the Vey");
      course(wreck.root,"Revisit the wreck");
    }
  }
  function answer(choice){
    tell("answer",choice);AudioEngine.discover();positionVisitor();render();
  }
  function positionVisitor(){
    if(state.pact==="harbor"){
      vey.root.position.set(-45+32*Math.sin(time*.06),51,85+32*Math.cos(time*.06));
      vey.root.userData.label="Vey · Aurora harbor";
    }
  }
  $("story-tab").onclick=()=>{trade=false;render();};
  $("trade-tab").onclick=()=>{trade=true;render();};
  function target(){
    if(state.contact===0&&nearby(wreck.root))return "recorder";
    if(state.contact===1&&channel.length===3&&nearby(vey.root))return "listen";
    if(loaded===routeDay&&state.delivered!==routeDay&&nearby(convoy))return "freight";
  }
  return {
    enter(){refresh();render();},
    prompt(){return {recorder:"Recover flight recorder",listen:"Listen to the Vey",freight:"Transfer "+job[2]}[target()];},
    interact(){
      const kind=target();if(!kind)return false;
      trade=kind==="freight";
      tell(kind,routeDay);AudioEngine.discover();
      if(trade)toast("Delivery confirmed",job[1]+" received the "+job[2]+".");
      else open("nexus","hub");
      return true;
    },
    tick(dt){
      time+=dt*(reduced.matches?.18:1);
      const a=time*.025;
      convoy.position.set(321+(state.pact==="wild"?100:64)*Math.sin(a),82+8*Math.cos(a*2),199+42*Math.cos(a));
      convoy.rotation.y=.45*Math.sin(a);
      positionVisitor();
      for(const obj of [wreck,vey]){
        obj.root.visible=camera.position.distanceToSquared(obj.root.position)<180**2;
        if(obj.root.visible)obj.animate(time);
      }
      convoy.visible=camera.position.distanceToSquared(convoy.position)<180**2;
      if(Date.now()>=rollover){refresh();render();}
    }
  };
}
