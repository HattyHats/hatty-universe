import * as T from "three";
import {legacy,recordFind,recoverRelay} from "./exploration.js";
import {outpost} from "./outpost.js";
import {makeSky} from "./weather.js";
import {living} from "./living.js";
import {makeShip} from "./spacecraft.js";
import {ecology} from "./ecology.js";
import {terrainData as biomes,resources,worlds} from "./atlas.js";
import {sites,elevation} from "./field-guide.js";

const $=id=>document.getElementById(id);
const tau=2*Math.PI;
const solid=color=>new T.MeshStandardMaterial({color,roughness:.85});
const lit=color=>new T.MeshBasicMaterial({color});
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);

export function surface({group:parent,zone,design,cam,state,tell,orbit,light,ambient,face,open,guest,onExit}){
  const group=new T.Group();parent.add(group);
  const b=biomes[zone];
  const style=zone==="ai-hub"?1:zone==="privacy-gadgets"?2:zone==="cardano"?0:b.index%6;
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
    const plane=mesh(new T.PlaneGeometry(330,330),cloudMaterial,0,y,0);
    plane.rotation.set(-Math.PI/2,0,y);clouds.push(plane);
  }

  const ground=new T.PlaneGeometry(240,240,164,164).rotateX(-Math.PI/2);
  const pos=ground.attributes.position,colors=[],soil=new T.Color(b.soil),ridge=new T.Color(b.ridge);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=elevation(x,z);
    const mountain=smooth(Math.hypot(x,z),65,91);
    const relief=style===1?Math.round(h/5)*5-h:style===2?Math.sin(x*.53+z*.19)*6:0;
    pos.setY(i,h+mountain*relief);
    const c=soil.clone().lerp(ridge,smooth(h,-1,10)).multiplyScalar(.66+rnd()*.42);
    if(h>21)c.lerp(new T.Color(0xe3efff),smooth(h,21,32));
    colors.push(c.r,c.g,c.b);
  }
  ground.setAttribute("color",new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
  mesh(ground,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));
  const stone=solid(0x37435c),trim=lit(b.glow),slab=new T.BoxGeometry();
  const pool=mesh(new T.CircleGeometry(5.25,56),new T.MeshStandardMaterial({color:0x238ba6,roughness:.12,transparent:true,opacity:.81}),-17,.025,14);
  pool.rotation.x=-Math.PI/2;
  const relays=[43,55].map((distance,i)=>{
    const a=b.index*2.4+i*1.24,x=Math.sin(a)*distance,z=-Math.cos(a)*distance;
    const y=elevation(x,z),tower=new T.Group();group.add(tower);tower.position.set(x,y,z);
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
  const rock=batch(new T.DodecahedronGeometry(1),solid(b.ridge),420);
  const trunk=batch(new T.CylinderGeometry(.56,1,1,6),stone,180);
  const leaf=batch(style===1?new T.OctahedronGeometry(1):new T.SphereGeometry(1,7,5),solid(b.leaf),1500);
  const bud=batch(new T.IcosahedronGeometry(1),trim,180);
  for(let i=0;i<420;i++){
    const a=rnd()*tau,r=5+57*rnd(),x=r*Math.sin(a),z=r*Math.cos(a),y=elevation(x,z);
    if(Math.hypot(x+17,z-14)<6||Math.hypot(x-15,z-14)<10||Math.abs(x)<4||Math.hypot(x+6,z-9)<6||sites.some(([u,v])=>Math.hypot(x-u,z-v)<2))continue;
    const size=.12+rnd()**3*1.2;
    rock(x,y,z,size,size*.71,size*1.4,a,.28);
    if(i>=180)continue;
    const h=.48+rnd()**2*4.6;
    trunk(x,y+h*.45,z,h*.065,h,h*.065);
    if(style===3){
      leaf(x,y+h,z,h*.53,h*.19,h*.53,a);
      leaf(x,y+h*.74,z,h*.31,h*.11,h*.31,a);
      bud(x,y+h*.92,z,h*.48,.07,h*.48);
      continue;
    }
    if(style===5){
      for(let j=0;j<4;j++)leaf(x,y+h*(.52+j*.2),z,h*(.46-j*.08),h*.22,h*(.46-j*.08),a);
      bud(x,y+h*1.37,z,h*.065,h*.2,h*.065);
      continue;
    }
    for(let j=0;j<8;j++){
      const angle=j*2.4,off=h*.23;
      leaf(x+off*Math.cos(angle),y+h*(.62+.05*j),z-off*Math.sin(angle),h*.31,h*(style===2?.23:.083),h*.12,angle,.24+j*.098);
    }
    bud(x,y+h*1.21,z,h*.076,h*.165,h*.076);
  }

  const ship=makeShip(design());group.add(ship);ship.scale.setScalar(2.05);
  const padY=elevation(-6,9)+.55;
  mesh(new T.CylinderGeometry(4.9,5.2,1.6,12),stone,-6,padY-.8,9);
  mesh(new T.TorusGeometry(4.55,.06,6,36),trim,-6,padY+.04,9).rotation.x=Math.PI/2;
  const crystal=new T.MeshStandardMaterial({color:b.glow,emissive:b.glow,emissiveIntensity:.36,flatShading:true,roughness:.18});
  const lumps=sites.map(([x,z],i)=>{
    const cluster=new T.Group();group.add(cluster);cluster.position.set(x,elevation(x,z),z);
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
  const marker=mesh(new T.TorusGeometry(.64,.055,6,24),lit(0xffffff));
  const animate=ecology(group,b,rnd);
  const base=outpost({group,zone,state,cam,face,open,guest,onExit});
  const life=living({parent,group,b,zone,cam,sky,clouds,rnd,light,ambient,state,tell});
  const wings=[new T.Vector3(-15,0,0),new T.Vector3(15,0,0)],junction=new T.Vector3();
  let wing=-1,bend=false;
  const destination=()=>life.inside?(bend?junction:wing>=0?wings[wing]:life.target):goal===5?relays[Math.min(1,stage())]:goal===4?life.entrance:lumps[goal].position;
  state.roll();
  let nextDay=new Date().setHours(24,0,0,0);
  const found=i=>state.market.picked.includes(zone+"/"+i);
  let goal=0,elapsed=guest||matchMedia("(prefers-reduced-motion: reduce)").matches?6:0;
  const buttons=$("field-targets"),note=$("field-note");
  function track(i){
    goal=i;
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
    ["Ancient ruins",...b.samples,(life.known()?"✓ ":"")+"Cave · "+life.habitat.cave].forEach((name,j)=>{
      const btn=document.createElement("button");
      btn.textContent=found(j)?"✓ "+name:name;btn.disabled=found(j);
      btn.setAttribute("aria-pressed",String(goal===j));btn.onclick=()=>track(j);
      buttons.append(btn);if(lumps[j])lumps[j].visible=!found(j);
    });
    const watch=document.createElement("button");
    watch.textContent="Spot "+life.habitat.herd;
    watch.onclick=()=>{
      face(Math.atan2(cam.position.x-life.leader.x,cam.position.z-life.leader.z));
      note.textContent=life.habitat.herd+" herd · Look for the glowing crest. Tap Spot again to turn toward the leader.";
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
    if(i===5){note.textContent=stage()?"Relay restored. Follow the bearing to the abandoned archive.":"Find the broken transmitter beyond the valley. Scan the white ring.";return;}
    note.textContent=i===4?"Follow the white ring beyond the ruins. Press E or tap Enter cave.":i?"Follow the white ring. Press E or tap Collect in range.":"Walk to the ruins to scan the beacon. Select a sample to track it.";
  }
  function report(){
    const stories=["sheltered its young beneath the signal dish","used the relay lights to navigate at night","followed a vanished river through the ruins","returned to the station every dawn","carried seeds from the greenhouse","nested beside the last warm generator"];
    return b.name+" / Field log "+(b.index+1)+". The "+life.habitat.herd+" herd "+stories[b.index%stories.length]+".";
  }
  track(0);
  $("lift-off").onclick=()=>orbit(zone);
  $("skip-entry").onclick=()=>{elapsed=6;cam.position.set(0,2.1,13);};
  const skip=$("skip-entry"),pad=$("ground-pad");
  function controls(landing){skip.hidden=!landing;pad.hidden=landing;}
  controls(elapsed<6);
  return {
    focusBase(){elapsed=6;base.focus();},
    get managing(){return base.active;},
    clear(){base.clear();$("terminal").hidden=false;life.clear();controls(false);skip.onclick=$("lift-off").onclick=null;buttons.replaceChildren();},
    get goal(){return goal;},
    get target(){return destination();},
    get inside(){return life.inside;},
    get junction(){return bend;},
    get branching(){return life.inside&&life.known();},
    get range(){return goal>0&&goal<4&&state.market.owned.includes("scanner")?7:goal?3.5:4.5;},
    get action(){return goal===5?(stage()?"Recover log":"Repair relay"):wing>=0?"Read seal":goal===4?(life.inside?(life.known()?"Leave cave":"Study relic"):"Enter cave"):goal?"Collect sample":"Scan beacon";},
    collect(){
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
      note.textContent=name+" added to Market cargo · "+state.samples.length+"/"+resources.length+" catalogued. "+(goal?"Tracking next sample.":"All local samples found.");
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
      if(elapsed<6&&elapsed+dt>=6)cam.position.set(0,2.1,13);
      elapsed=Math.min(6,elapsed+dt);
      const landing=elapsed<6;
      if(skip.hidden===landing)controls(landing);
      const fall=1-smooth(elapsed,0,4.85),exit=smooth(elapsed,4.45,6);
      ship.position.set(-6,padY+1.05+fall*76,9+fall*51);
      ship.rotation.set(.14*fall,.83*smooth(elapsed,2,4.9),Math.sin(elapsed*1.7)*fall*.22);
      for(const plume of ship.userData.plumes)plume.visible=fall>.015;
      if(landing){
        cam.position.set(-6+exit*6,ship.position.y+3+fall*4+exit*(elevation(0,13)+2.1-padY-4.05),ship.position.z+10-exit*6);
        cam.rotation.set(-(.32+.22*fall)*(1-exit),0,0);
      }
      life.update(dt,landing);
      base.tick(dt,landing,life.inside,life.frame);
      sky.position.copy(cam.position);
      moon.visible=belt.visible=cam.position.y<27;
      if(!life.inside)animate(dt,life.frame);
      marker.visible=!!goal&&!landing&&!base.active;
      marker.position.copy(destination());marker.position.y+=2.65;
      marker.quaternion.copy(cam.quaternion);
      return landing;
    }
  };
}
