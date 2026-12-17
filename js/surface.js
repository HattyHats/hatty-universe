import * as T from "three";
import {legacy,recordFind,recoverRelay} from "./exploration.js";
import {outpost} from "./outpost.js";
import {makeSky} from "./weather.js";
import {living} from "./living.js";
import {makeShip} from "./spacecraft.js";
import {ecology} from "./ecology.js";
import {terrainData as biomes,worlds} from "./atlas.js";
import {geography,fieldRegions} from "./biomes.js";
import {signalPoint, hasSiteSignal} from "./website-beacons.js";
import {hiddenSignalSites,hasReadSignal} from "./hidden-signals.js";
import {sites,elevation,SURFACE_LIMIT} from "./field-guide.js";

const $=id=>document.getElementById(id);
const surveyKey="hatty.surface-surveys.v1";
const surveys=new Set();
try{
  const saved=JSON.parse(localStorage.getItem(surveyKey)??"[]");
  if(Array.isArray(saved))for(const record of saved)if(typeof record==="string")surveys.add(record);
}catch{}
const tau=2*Math.PI;
const solid=color=>new T.MeshStandardMaterial({color,roughness:.85});
const lit=color=>new T.MeshBasicMaterial({color});
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);

export function surface({group:parent,zone,design,cam,state,tell,orbit,light,ambient,face,open,guest,onExit,showHidden}){
  const group=new T.Group();parent.add(group);
  const b=biomes[zone],regional=geography(zone);
  const height=(x,z)=>elevation(x,z,zone);
  const regions=fieldRegions(zone).map(entry=>({...entry,position:new T.Vector3(entry.x,height(entry.x,entry.z),entry.z)}));
  const surveyId=i=>zone+"/"+i;
  const surveyed=i=>surveys.has(surveyId(i));
  const signal=hasSiteSignal(zone)?signalPoint(zone):null;
  const signalTarget=signal&&new T.Vector3(signal.x,height(signal.x,signal.z),signal.z);
  const style=zone==="ai-hub"?1:zone==="privacy-gadgets"?2:zone==="cardano"?0:regional.terrain%6;
  let seed=b.leaf;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function mesh(geometry,material,x=0,y=0,z=0,parent=group){
    const obj=new T.Mesh(geometry,material);
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const sky=makeSky(group,b);
  const moon=mesh(new T.SphereGeometry(23,48,32),new T.MeshStandardMaterial({color:b.ridge,fog:false}),62,45,-112);
  const belt=mesh(new T.RingGeometry(29,37,80),new T.MeshBasicMaterial({color:b.haze,side:T.DoubleSide,fog:false,transparent:true,opacity:.62}),62,45,-112);
  belt.rotation.set(1.38,.1,-.34,"ZXY");
  const clouds=[];
  const cloudMaterial=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{cover:{value:1},mist:{value:new T.Color(b.haze)}},
    vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform vec3 mist;uniform float cover;
      float h(vec2 i){return fract(sin(dot(i,vec2(41.3,287.1)))*43758.5453);}
      float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec2 q=p*13.;float v=.53*n(q)+.27*n(q*2.2)+.14*n(q*5.)+.06*n(q*12.);
        gl_FragColor=vec4(mix(mist,vec3(1.),v),smoothstep(.27,.75,v)*cover);
        #include <colorspace_fragment>
      }`
  });
  for(const y of [27,45,59]){
    const plane=mesh(new T.PlaneGeometry(424,424),cloudMaterial,0,y,0);
    plane.rotation.set(-Math.PI/2,0,y);clouds.push(plane);
  }

  const ground=new T.PlaneGeometry(2*(SURFACE_LIMIT+28),2*(SURFACE_LIMIT+28),212,212).rotateX(-Math.PI/2);
  const pos=ground.attributes.position,colors=[],soil=new T.Color(b.soil),ridge=new T.Color(b.ridge),frost=new T.Color(0xe3efff);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=height(x,z);
    pos.setY(i,h);
    const band=regional.terrain===2?.24*Math.sin(.8*h):regional.terrain===4?.14*Math.sin(x*.35+z*.26):0;
    const c=soil.clone().lerp(ridge,Math.max(0,Math.min(1,smooth(h,-2,10)+band))).multiplyScalar(.74+rnd()*.32);
    if(regional.terrain===5)c.lerp(frost,.26+smooth(h,-1,9)*.49);
    else if(h>21)c.lerp(frost,smooth(h,21,32)*.76);
    colors.push(c.r,c.g,c.b);
  }
  ground.setAttribute("color",new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
  mesh(ground,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));
  const stone=solid(0x37435c),trim=lit(b.glow),slab=new T.BoxGeometry();
  const pool=mesh(new T.CircleGeometry(5.25,56),new T.MeshStandardMaterial({color:[0x238ba6,0x36aacc,0xab6249,0x9d82c7,0xb9667b,0xafdff1,0xd18b55][regional.terrain],roughness:regional.terrain===1?.12:.56,transparent:true,opacity:.81}),-17,.025,14);
  pool.rotation.x=-Math.PI/2;
  let antenna;
  if(signalTarget){
    const beaconGroup=new T.Group();group.add(beaconGroup);beaconGroup.position.copy(signalTarget);
    const signalLight=lit(0xa6fbff);
    mesh(new T.CylinderGeometry(.76,1.15,.42,8),stone,0,.16,0,beaconGroup);
    mesh(new T.CylinderGeometry(.15,.36,2,8),stone,0,1.13,0,beaconGroup);
    mesh(new T.OctahedronGeometry(.49),signalLight,0,2.31,0,beaconGroup).scale.y=1.45;
    antenna=mesh(new T.TorusGeometry(.74,.043,6,24),signalLight,0,2.31,0,beaconGroup);
    antenna.rotation.x=Math.PI/2;
    mesh(new T.TorusGeometry(1.24,.038,6,32),signalLight,0,.42,0,beaconGroup).rotation.x=-Math.PI/2;
  }
  const relays=[43,55].map((distance,i)=>{
    const a=b.index*2.4+i*1.24,x=Math.sin(a)*distance,z=-Math.cos(a)*distance;
    const y=height(x,z),tower=new T.Group();group.add(tower);tower.position.set(x,y,z);
    tower.rotation.y=-a;
    mesh(new T.CylinderGeometry(3.6,4,2,8),stone,0,-.92,0,tower);
    for(let j=-1;j<=1;j+=2){
      const p=mesh(slab,stone,j*2.35,2.35,0,tower);
      p.scale.set(.84,j>0?6.7:5,1.1);p.rotation.z=.13*j;
      mesh(slab,trim,j*2.3,3,.57,tower).scale.set(.19,2,.14);
    }
    if(i){
      mesh(slab,stone,.8,5.6,0,tower).scale.set(3.5,.55,1.5);
      mesh(new T.OctahedronGeometry(.8),trim,0,2.3,0,tower);
    }else{
      mesh(new T.TorusGeometry(1.45,.11,8,32),trim,0,3,0,tower);
      mesh(new T.CylinderGeometry(.14,.3,4.5),stone,0,1,0,tower);
    }
    return tower.position;
  });
  const stage=()=>state.relays[zone]||0;
  // Tiered arches surround the original research beacon.
  for(let row=0;row<3;row++){
    const z=-3-row*5,w=4+row*.55,h=7+row*1.8;
    if(style===3){
      // A grove of terraced disk towers with seed lights.
      for(const s of [-1,1]){
        for(let k=0;k<4;k++){
          const y=k*h/4;
          mesh(new T.CylinderGeometry(1.1,1.85,h/4,8),stone,s*(w+1),y+h/8,z);
          mesh(new T.CylinderGeometry(1.65,1.65,.12,8),trim,s*(w+1),y+h/4,z);
        }
        mesh(new T.IcosahedronGeometry(.85),trim,s*(w+1),h+1.1,z);
      }
      continue;
    }
    if(style===4){
      for(const s of [-1,1]){
        const pier=mesh(slab,stone,s*w,h*.47,z);pier.scale.set(.84,h*1.32,1.18);pier.rotation.z=s*.63;
        const seam=mesh(slab,trim,s*w,h*.47,z+.61);seam.scale.set(.1,h*1.32,.06);seam.rotation.z=s*.63;
      }
      mesh(new T.TorusGeometry(1,.08,6,3),trim,0,h-.6,z).rotation.z=Math.PI/2;
      continue;
    }
    if(style===5){
      for(let k=0;k<3;k++){
        const arc=mesh(new T.TorusGeometry(w+1+k*.43,k===1?.105:.24,6,28,Math.PI),k===1?trim:stone,0,0,z);
        arc.scale.y=1.34;arc.rotation.y=(row-1)*.24;
      }
      continue;
    }
    if(style===2){
      // Split stone vaults with illuminated seams.
      for(let j=0;j<12;j++){
        const theta=(j+.5)*Math.PI/12;
        if((row===1&&j===8)||(row===2&&j===4))continue;
        const r=w+1;
        const x=r*Math.cos(theta),y=r*Math.sin(theta);
        const block=mesh(slab,stone,x,y,z);
        block.rotation.z=theta;block.scale.set(1.35,r*.24,1.65);
        const seam=mesh(slab,trim,x,y,z+.85);
        seam.rotation.z=theta;seam.scale.set(.14,r*.22,.08);
      }
      continue;
    }
    if(style===1){
      for(const s of [-1,1]){
        const monolith=mesh(new T.CylinderGeometry(.14,1.2,h+2,5),stone,s*w,h*.5,z);
        monolith.rotation.z=s*.24;
        const spine=mesh(slab,trim,s*w,h*.5,z+.83);
        spine.scale.set(.09,h,.1);spine.rotation.z=s*.24;
      }
      const diamond=mesh(new T.OctahedronGeometry(1.24),trim,0,h-.6,z);
      diamond.scale.y=1.4;
      const orbit=mesh(new T.TorusGeometry(2.04,.16,6,4),stone,0,h-.6,z);
      orbit.scale.y=1.3;
      continue;
    }
    for(const s of [-1,1]){
      for(let j=0;j<5;j++)mesh(slab,stone,s*w,j*h/5+.48,z).scale.set(1.45-j*.1,h/5-.09,1.7);
      mesh(slab,trim,s*w,h*.48,z+.87).scale.set(.09,h*.82,.07);
      mesh(slab,stone,s*(w-.84),h-1.05,z).rotation.z=s*-.68;
    }
    mesh(slab,stone,0,h-.4,z).scale.set(w*2+2.5,1.12,2);
    mesh(slab,trim,0,h-.48,z+1.02).scale.set(w*1.85,.08,.05);
    mesh(new T.OctahedronGeometry(.73),trim,0,h+.7,z);
  }
  for(let j=0;j<8;j++)mesh(slab,solid(0x677488),0,.04,1.35*j).scale.set(3,.14,1.22);

  const dummy=new T.Object3D();
  function batch(geo,mat,count){
    const obj=new T.InstancedMesh(geo,mat,count);group.add(obj);obj.count=0;
    return (x,y,z,w,h,d,a=0,r=0)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,a,r);dummy.scale.set(w,h,d);dummy.updateMatrix();
      obj.setMatrixAt(obj.count++,dummy.matrix);
    };
  }
  const rock=batch(regional.terrain===2?new T.BoxGeometry(1.5,1,1.4):new T.DodecahedronGeometry(1),solid(b.ridge),850);
  const trunk=batch(new T.CylinderGeometry(.56,1,1,6),regional.terrain===0?solid(0x594331):stone,180);
  const leaf=batch(regional.terrain===0||regional.terrain===1?new T.SphereGeometry(1,7,5):new T.OctahedronGeometry(1),solid(b.leaf),1500);
  const bud=batch(new T.IcosahedronGeometry(1),trim,240);
  const density=[180,115,80,175,67,45,105][regional.terrain];
  if(regional.terrain===1){
    // Broad inlets follow the deeply recessed coastal channel.
    const bank=new T.PlaneGeometry(13,94,8,90).rotateX(-Math.PI/2);
    const pts=bank.attributes.position,angle=(regional.hash%6283)/1000,c=Math.cos(angle),sn=Math.sin(angle);
    for(let i=0;i<pts.count;i++){
      const v=pts.getZ(i),u=pts.getX(i)+8*Math.sin(v*.10);
      const x=u*c+v*sn,z=v*c-u*sn;
      // Keep water only where the actual channel lies below the surface.
      pts.setXYZ(i,x,height(x,z)<-1.12?-1.12:height(x,z)-.42,z);
    }
    bank.computeVertexNormals();
    mesh(bank,new T.MeshStandardMaterial({color:0x419eb9,roughness:.26,transparent:true,opacity:.83}));
  }
  for(let i=0;i<420;i++){
    const a=rnd()*tau,r=5+57*rnd(),x=r*Math.sin(a),z=r*Math.cos(a),y=height(x,z);
    if(Math.hypot(x+17,z-14)<6||Math.hypot(x-15,z-14)<10||Math.abs(x)<4||Math.hypot(x+6,z-9)<6||
      (signalTarget&&Math.hypot(x-signalTarget.x,z-signalTarget.z)<3.4)||sites.some(([u,v])=>Math.hypot(x-u,z-v)<2))continue;
    if(regional.terrain===1&&y<-1.25)continue;
    const size=.12+rnd()**3*1.2;
    rock(x,y,z,size,size*[.7,.5,.64,.62,.54,.38,1.3][regional.terrain],size*1.4,a,.28);
    if(i>=density)continue;
    const h=.45+rnd()**1.4*[7.2,4.3,8.4,5.1,3.3,4.1,6.2][regional.terrain];
    switch(regional.terrain){
      case 0: // Tall branching lantern trees.
        trunk(x,y+h*.45,z,h*.08,h,h*.08);
        for(let j=0;j<5;j++){const u=j*2.4;leaf(x+.27*h*Math.cos(u),y+h*(.74+j*.055),z+.27*h*Math.sin(u),h*.29,h*.25,h*.31,u);}
        bud(x,y+h*.52,z,h*.10,h*.17,h*.10);
        break;
      case 1: // Salt tufts, fronds and sea stacks.
        trunk(x,y+h*.49,z,h*.10,h,h*.105,a,.18);
        for(let j=0;j<4;j++){const u=j*1.57;leaf(x+Math.cos(u)*h*.3,y+h*(.76+j*.06),z+Math.sin(u)*h*.30,h*.43,h*.105,h*.13,-u,-.24);}
        bud(x,y+h*.87,z,h*.08,h*.14,h*.08);
        break;
      case 2: // Layered sandstone pillars and mesas.
        for(let j=0;j<4;j++)rock(x+j*h*.025,y+h*(.10+j*.19),z,h*(.28-j*.035),h*.13,h*(.27-j*.03),a);
        if(i%3===0)bud(x+h*.08,y+h*.81,z,.18,h*.15,.19);
        break;
      case 3: // Wide crystal blossoms on raised terraces.
        trunk(x,y+h*.35,z,h*.095,h*.79,h*.095);
        for(let j=0;j<5;j++){
          const u=j*tau/5;
          leaf(x+.24*h*Math.cos(u),y+h*.72,z+.24*h*Math.sin(u),h*.28,h*.14,h*.20,-u,.36);
        }
        bud(x,y+h*.88,z,h*.21,h*.21,h*.21);
        break;
      case 4: // Colourful coral fans and squat bulbs.
        for(let j=-2;j<=2;j++)leaf(x+j*.16*h,y+h*(.36-Math.abs(j)*.045),z,h*.12,h*.45,h*.12,a,j*.32);
        bud(x,y+h*.80,z,h*.12,h*.12,h*.12);
        break;
      case 5: // Sparse ice fans, no forest.
        for(let j=-1;j<=1;j++)leaf(x+j*.13*h,y+h*(j?.25:.42),z,h*.19,h*(j?.44:.68),h*.17,a,j*.36);
        break;
      default: // Dark basalt and gold vent crystals.
        rock(x,y+h*.41,z,h*.18,h*.55,h*.18,a,.17);
        bud(x,y+h*.86,z,h*.12,h*.27,h*.12);
        bud(x-h*.24,y+h*.31,z,h*.10,h*.18,h*.10);
    }
  }

  const whispers=hiddenSignalSites(zone).map(site=>{
    const {x,z}=site, beacon=new T.Group();
    group.add(beacon);beacon.position.set(x,height(x,z),z);beacon.visible=false;
    const violet=new T.MeshBasicMaterial({color:0xe6abff,fog:false});
    const core=mesh(new T.OctahedronGeometry(.36),violet,0,1.17,0,beacon);
    mesh(new T.DodecahedronGeometry(.64),stone,0,.3,0,beacon).scale.set(1,.68,1);
    const ring=mesh(new T.TorusGeometry(.58,.045,6,24),violet,0,1.17,0,beacon);
    ring.rotation.x=Math.PI/3;
    return {...site,beacon,core};
  });
  let listening=false,signalBox=null;
  function nearestWhisper(unread=false){
    let best=null,dist=Infinity;
    for(const site of whispers){
      if(unread&&hasReadSignal(zone,site.i))continue;
      const d=Math.hypot(cam.position.x-site.x,cam.position.z-site.z);
      if(d<dist){best=site;dist=d;}
    }
    return best?{site:best,dist}:null;
  }
  function drawSignalBox(){
    if(!signalBox)return;
    const expanded=signalBox.open;
    signalBox.replaceChildren();signalBox.open=expanded;
    const known=whispers.filter(site=>hasReadSignal(zone,site.i));
    const title=document.createElement("summary");
    title.textContent="Hidden signals · "+known.length+"/3";
    signalBox.append(title);
    const help=document.createElement("p");
    help.id="signal-help";help.textContent="Look for violet lights off the main route, or listen for a bearing.";
    signalBox.append(help);
    if(known.length<whispers.length){
      const listen=document.createElement("button");
      listen.type="button";listen.textContent=listening?"Stop listening":"Listen for signals";
      listen.setAttribute("aria-pressed",String(listening));
      listen.onclick=()=>{
        listening=!listening;
        if(listening){
          const p=nearestWhisper(true)?.site;
          if(p)face(Math.atan2(cam.position.x-p.x,cam.position.z-p.z));
        }
        drawSignalBox();
        signalBox.querySelector("button")?.focus({preventScroll:true});
      };
      signalBox.append(listen);
    }
    for(const site of known){
      const btn=document.createElement("button");btn.type="button";btn.textContent=site.title;
      btn.onclick=()=>showHidden(zone,site,btn);
      signalBox.append(btn);
    }
  }
  // Distant silhouettes and smaller growth around each waypoint, batched by material.
  const outerRock=batch(regional.terrain===2?slab:new T.DodecahedronGeometry(1),solid(b.ridge),200);
  const growth=batch(regional.terrain===0?new T.SphereGeometry(1,7,5):new T.OctahedronGeometry(1),solid(b.leaf),225);
  const sprouts=batch(new T.IcosahedronGeometry(1,0),trim,100);
  const beaconTint=new T.MeshBasicMaterial({color:0xffd687,fog:false});
  for(const [i,entry] of regions.entries()){
    const {x,z,position}=entry;
    const hub=mesh(new T.CylinderGeometry(.68,1.15,.7,6),stone,x,position.y+.35,z);
    hub.rotation.y=.65*i;
    mesh(new T.CylinderGeometry(.08,.16,2.1,5),stone,x,position.y+1.61,z);
    mesh(new T.OctahedronGeometry(.36),beaconTint,x,position.y+2.83,z);
    mesh(new T.TorusGeometry(.77,.038,6,24),beaconTint,x,position.y+2.32,z).rotation.x=Math.PI/2;
    for(let j=0;j<36;j++){
      const a=j*2.399963+i*.65,dist=j<10?6+2*rnd():9+rnd()*17,h=height(x+dist*Math.cos(a),z+dist*Math.sin(a));
      const u=x+dist*Math.cos(a),v=z+dist*Math.sin(a),size=.75+rnd()*2;
      const tall=j<10;
      if(regional.terrain===0){
        const trunkH=tall?size*3.1:size;
        outerRock(u,h+trunkH*.41,v,.18*size,trunkH*.6,.19*size,a);
        growth(u,h+trunkH*.86,v,size*1.3,size*.81,size*1.15,a);
        if(tall)sprouts(u,h+trunkH*.65,v,.25,.44,.25);
      }else if(regional.terrain===1){
        outerRock(u,h+size*.7,v,size*.62,tall?size*2.8:size*.8,size*.88,a,.17);
        growth(u,h+size*.44,v,size,.1,size*.38,-a,.14);
      }else if(regional.terrain===2){
        const bluff=tall?1.8+size*1.7:size*.64;
        outerRock(u,h+bluff*.53,v,size*1.52,bluff,size*1.4,a);
        if(tall)outerRock(u,h+bluff*1.49,v,size*1.23,bluff*.8,size*1.19,a);
      }else if(regional.terrain===3){
        growth(u,h+size*1.04,v,size*.9,size*.41,size*.97,a,.25);
        outerRock(u,h+size*.44,v,size*.25,size*.65,size*.25,a);
        if(tall)sprouts(u,h+size*1.54,v,size*.37,size*.48,size*.37);
      }else if(regional.terrain===4){
        for(const sign of [-1,1])growth(u+sign*size*.24,h+size*.42,v,size*.34,size*(tall?1.7:.76),size*.36,a,sign*.36);
      }else if(regional.terrain===5){
        growth(u,h+size*.7,v,size*.42,tall?size*2:size*.83,size*.35,a,.17);
        outerRock(u,h+size*.21,v,size*.63,size*.36,size*.79,a);
      }else{
        outerRock(u,h+size*.92,v,size*.57,tall?size*2.8:size*1.15,size*.38,a,.12);
        if(tall)sprouts(u,h+size*2.5,v,size*.32,size*.56,size*.32);
      }
    }
  }

  const ship=makeShip(design());group.add(ship);ship.scale.setScalar(2.05);
  const padY=height(-6,9)+.55;
  mesh(new T.CylinderGeometry(4.9,5.2,1.6,12),stone,-6,padY-.8,9);
  mesh(new T.TorusGeometry(4.55,.06,6,36),trim,-6,padY+.04,9).rotation.x=Math.PI/2;
  const crystal=new T.MeshStandardMaterial({color:b.glow,emissive:b.glow,emissiveIntensity:.36,flatShading:true,roughness:.18});
  const lumps=sites.map(([x,z],i)=>{
    const cluster=new T.Group();group.add(cluster);cluster.position.set(x,height(x,z),z);
    if(i===2){
      for(let j=0;j<9;j++){
        const a=j*tau/9;
        const petal=mesh(new T.OctahedronGeometry(.23),crystal,.38*Math.cos(a),.85,.38*Math.sin(a),cluster);
        petal.rotation.set(0,-a,-.95,"YXZ");petal.scale.y=3;
      }
      mesh(new T.IcosahedronGeometry(.34),trim,0,1.23,0,cluster);
    }else if(i)for(let j=-1;j<=1;j++){
      const gem=mesh(new T.OctahedronGeometry(.4),crystal,j*.39,.63,0,cluster);
      gem.scale.y=j?1.35:1.9;gem.rotation.z=-j*.38;
    }
    return cluster;
  });
  const marker=mesh(new T.TorusGeometry(.64,.055,6,24),new T.MeshBasicMaterial({color:0xffffff,fog:false}));
  const animate=ecology(group,b,rnd,zone,regional,regions);
  const base=outpost({group,zone,state,cam,face,open,guest,onExit});
  const life=living({parent,group,b,zone,cam,sky,clouds,rnd,light,ambient,state,tell,regions});
  const wings=[new T.Vector3(-15,0,0),new T.Vector3(15,0,0)],junction=new T.Vector3();
  let wing=-1,bend=false;
  const destination=()=>life.inside?(bend?junction:wing>=0?wings[wing]:life.target):goal>=6?regions[goal-6].position:goal===5?relays[Math.min(1,stage())]:goal===4?life.entrance:goal===0&&signalTarget?signalTarget:lumps[goal].position;
  state.roll();
  let nextDay=new Date().setHours(24,0,0,0);
  const found=i=>state.market.picked.includes(zone+"/"+i);
  const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
  let goal=0,elapsed=guest||reducedMotion.matches?6:0,pendingSampleAim=false;
  function aimAtSample(){
    const p=lumps[goal]?.position;
    if(p)face(Math.atan2(cam.position.x-p.x,cam.position.z-p.z));
  }
  function finishLanding(){
    elapsed=6;cam.position.set(0,2.1,13);
    if(pendingSampleAim&&goal>0&&goal<4)aimAtSample();
    pendingSampleAim=false;
  }
  const buttons=$("field-targets"),note=$("field-note");
  function track(i){
    goal=i;listening=false;signalBox=null;
    buttons.replaceChildren();
    $("terminal").hidden=life.inside;
    $("field-title").textContent=b.name+"  /  "+[1,2,3].filter(found).length+" of 3";
    if(life.inside){
      $("field-title").textContent=life.habitat.cave+" · "+state.relics.length+"/"+worlds.length+" relics";
      if(life.known()){
        for(const [n,label] of ["Amber passage","Jade passage"].entries()){
          const btn=document.createElement("button");
          btn.textContent=(state.finds.includes(zone+"/"+n)?"✓ ":"")+label;
          btn.setAttribute("aria-pressed",String(wing===n));
          btn.onclick=()=>{
            wing=n;bend=Math.abs(cam.position.z)>2;
            const p=destination();face(Math.atan2(cam.position.x-p.x,cam.position.z-p.z));
            track(4);
          };
          buttons.append(btn);
        }
      }
      const back=document.createElement("button");
      back.textContent="Leave cave";back.onclick=()=>{wing=-1;bend=false;life.leave();face(Math.PI);track(0);};
      buttons.append(back);
      note.textContent="Approach the floating relic and press E to study it.";
      if(life.known())note.textContent=wing<0?"Relic decoded. Pick a passage to track its hidden archive, or follow the blue exit.":"Move forward to the junction. Your view will turn toward the archive. Approach its seal and press E.";
      return;
    }
    [signalTarget?"Website beacon":"Ancient ruins",...b.samples,(life.known()?"✓ ":"")+"Cave · "+life.habitat.cave].forEach((name,j)=>{
      const btn=document.createElement("button");
      btn.textContent=found(j)?"✓ "+name:name;btn.disabled=found(j);
      if(j>0&&j<4)btn.dataset.sampleSlot=String(j);
      btn.setAttribute("aria-pressed",String(goal===j));btn.onclick=()=>{
        track(j);
        // Tracking rebuilds these buttons, so retain focus inside the Flight Deck.
        buttons.children[j]?.focus({preventScroll:true});
        if(j>0&&j<4){
          if(elapsed<6)pendingSampleAim=true;
          else aimAtSample();
        }
        if(j===0&&signalTarget)face(Math.atan2(cam.position.x-signalTarget.x,cam.position.z-signalTarget.z));
      };
      buttons.append(btn);if(lumps[j])lumps[j].visible=!found(j);
    });
    const watch=document.createElement("button");
    watch.textContent="Spot "+life.habitat.herd;
    watch.onclick=()=>{
      face(Math.atan2(cam.position.x-life.leader.x,cam.position.z-life.leader.z));
      note.textContent=life.habitat.herd+" · Look for the glowing markings. Tap Spot again to turn toward the leader.";
    };
    buttons.append(watch);
    const job=document.createElement("button");
    job.textContent=["Lost relay / 80 CR","Find the archive","Recovered / "+life.habitat.herd+" log"][stage()];
    job.setAttribute("aria-pressed",String(goal===5));
    job.onclick=()=>{
      if(stage()===2){note.textContent=report();return;}
      track(5);
      const p=destination();face(Math.atan2(cam.position.x-p.x,cam.position.z-p.z));
    };
    buttons.append(job);
    const routes=document.createElement("details");
    routes.className="habitat-routes";
    routes.open=i>=6;
    const summary=document.createElement("summary");
    summary.textContent="Explore farther · "+regions.filter((_,n)=>surveyed(n)).length+"/3 surveyed";
    routes.append(summary);
    for(const [n,region] of regions.entries()){
      const btn=document.createElement("button");
      btn.type="button";btn.textContent=(surveyed(n)?"✓ ":"")+region.name;
      btn.setAttribute("aria-pressed",String(i===n+6));
      btn.onclick=()=>{
        track(n+6);
        buttons.querySelectorAll("details button")[n]?.focus({preventScroll:true});
        face(Math.atan2(cam.position.x-region.x,cam.position.z-region.z));
      };
      routes.append(btn);
    }
    buttons.append(routes);
    if(!guest){
      signalBox=document.createElement("details");
      signalBox.className="habitat-routes hidden-signal-routes";
      drawSignalBox();
      buttons.append(signalBox);
    }
    if(i>=6){note.textContent="Tracking "+regions[i-6].name+". Follow the white ring on foot or in the rover. Press E or tap Survey area at the golden marker.";return;}
    if(i===5){note.textContent=stage()?"Relay restored. Follow the bearing to the abandoned archive.":"Find the broken transmitter beyond the valley. Scan the white ring.";return;}
    note.textContent=i===4?"Follow the white ring beyond the ruins. Press E or tap Enter cave.":i?"Follow the white ring. Press E or tap Collect in range.":signalTarget?"Follow the beacon distance and direction at the top. Press E or tap Scan beacon in range.":"Walk to the ruins to scan the beacon. Select a sample to track it.";
  }
  function report(){
    const stories=["sheltered its young beneath the signal dish","used the relay lights to navigate at night","followed a vanished river through the ruins","returned to the station every dawn","carried seeds from the greenhouse","nested beside the last warm generator"];
    return b.name+" / Field log "+(b.index+1)+". The "+life.habitat.herd+" herd "+stories[b.index%stories.length]+".";
  }
  track(0);
  $("lift-off").onclick=()=>orbit(zone);
  $("skip-entry").onclick=finishLanding;
  const skip=$("skip-entry"),pad=$("ground-pad");
  function controls(landing){skip.hidden=!landing;pad.hidden=landing;}
  controls(elapsed<6);
  return {
    focusBase(){elapsed=6;base.focus();},
    get managing(){return base.active;},
    clear(){base.clear();$("terminal").hidden=false;life.clear();controls(false);skip.onclick=$("lift-off").onclick=null;buttons.replaceChildren();},
    get goal(){return goal;},
    get signalListening(){return listening;},
    get nearHidden(){return !guest&&!life.inside&&!base.active?nearestWhisper():null;},
    get hiddenBearing(){return listening&&!guest&&!life.inside&&!base.active?nearestWhisper(true):null;},
    decodeHidden(site){
      showHidden(zone,site);
      if(!nearestWhisper(true))listening=false;
      drawSignalBox();
    },
    get target(){return destination();},
    get inside(){return life.inside;},
    get junction(){return bend;},
    get branching(){return life.inside&&life.known();},
    get range(){return goal>=6?7:goal>0&&goal<4&&state.market.owned.includes("scanner")?7:goal?3.5:4.5;},
    get action(){return goal>=6?(surveyed(goal-6)?"Read field note":"Survey area"):goal===5?(stage()?"Recover log":"Repair relay"):wing>=0?"Read seal":goal===4?(life.inside?(life.known()?"Leave cave":"Study relic"):"Enter cave"):goal?"Collect sample":"Scan beacon";},
    collect(){
      if(goal>=6){
        const idx=goal-6,region=regions[idx];
        surveys.add(surveyId(idx));
        let saved=true;
        try{localStorage.setItem(surveyKey,JSON.stringify([...surveys]));}catch{saved=false;}
        track(goal);
        note.textContent=region.name+" surveyed · "+region.note+(saved?"":" Saved for this visit only.");
        return;
      }
      if(goal===5){
        if(!recoverRelay(state,zone,stage()))return;
        if(stage()===2){track(0);note.textContent=report()+" +80 CR.";}
        else {track(5);const p=destination();face(Math.atan2(cam.position.x-p.x,cam.position.z-p.z));}
        return;
      }
      if(goal===4){
        if(wing>=0){
          const [name,lore]=legacy(zone,wing);
          const first=recordFind(state,zone,wing);
          track(4);
          note.textContent=name+" · "+lore+(first?" +35 CR. Saved in Journal.":" Already recorded.");
          note.scrollIntoView({block:"nearest"});return;
        }
        if(!life.inside){wing=-1;bend=false;life.enter();face(0);}
        else if(!life.known()){life.discover();face(Math.PI);}
        else {life.leave();face(Math.PI);track(0);return;}
        track(4);return;
      }
      const name=b.samples[goal-1];
      if(!name||found(goal))return;
      tell("sample",zone+"/"+goal);
      track([1,2,3].find(i=>!found(i))||0);
      if(goal)aimAtSample();
      note.textContent=name+" added to Market cargo. Keep it for your base or sell it for game credits. "+(goal?"Tracking the next sample.":"All local samples found.");
    },
    update(dt){
      if(bend&&(Math.abs(cam.position.z)<2.2||Math.abs(cam.position.x)>3.1)){
        bend=false;face(wing===0?Math.PI/2:-Math.PI/2,true);
        note.textContent="Turn complete. Move forward to the glowing seal.";
      }
      if(life.inside&&life.known()&&wing>=0&&!bend&&cam.position.z>8.5){
        wing=-1;track(4);
      }
      if(Date.now()>=nextDay){state.roll();nextDay=new Date().setHours(24,0,0,0);track(goal);}
      if(elapsed<6&&elapsed+dt>=6)finishLanding();
      elapsed=Math.min(6,elapsed+dt);
      const landing=elapsed<6;
      if(skip.hidden===landing)controls(landing);
      const fall=1-smooth(elapsed,0,4.85),exit=smooth(elapsed,4.45,6);
      ship.position.set(-6,padY+1.05+fall*76,9+fall*51);
      ship.rotation.set(.14*fall,.83*smooth(elapsed,2,4.9),Math.sin(elapsed*1.7)*fall*.22);
      for(const plume of ship.userData.plumes)plume.visible=fall>.015;
      if(landing){
        cam.position.set(-6+exit*6,ship.position.y+3+fall*4+exit*(height(0,13)+2.1-padY-4.05),ship.position.z+10-exit*6);
        cam.rotation.set(-(.32+.22*fall)*(1-exit),0,0);
      }
      life.update(dt,landing);
      base.tick(dt,landing,life.inside,life.frame);
      sky.position.copy(cam.position);
      moon.visible=belt.visible=cam.position.y<27;
      if(!life.inside)animate(dt,life.frame,cam);
      for(const whisper of whispers){
        const d=Math.hypot(cam.position.x-whisper.x,cam.position.z-whisper.z);
        whisper.beacon.visible=!guest&&!landing&&!life.inside&&d<26;
        if(whisper.beacon.visible&&!reducedMotion.matches)whisper.core.rotation.y+=dt*.7;
      }
      marker.visible=(!!goal||!!signalTarget)&&!landing&&!base.active;
      if(antenna&&!reducedMotion.matches)antenna.rotation.y+=dt*.28;
      marker.position.copy(destination());marker.position.y+=goal>=6?4.25:2.65;
      marker.scale.setScalar(goal>=6?1.65:1);
      marker.quaternion.copy(cam.quaternion);
      return landing;
    }
  };
}
