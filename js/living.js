import {vaults} from "./vaults.js";
import * as T from "three";
import {fauna as habitats} from "./atlas.js";
import {atmosphere} from "./weather.js";
import {conditions,skyClock,waitForSky} from "./daylight.js";
import {silence,soundscape} from "./soundscape.js";
import {geography} from "./biomes.js";
import {elevation} from "./field-guide.js";

const $=id=>document.getElementById(id);
const tau=Math.PI*2;
const shade=color=>new T.MeshStandardMaterial({color,flatShading:true});
const lit=color=>new T.MeshBasicMaterial({color});

// Individual joints share a single draw call for the entire herd.
function migration(group,b,zone,leader,origin={x:0,z:0,phase:0,count:4,scale:1}){
  const herd=new T.InstancedMesh(new T.SphereGeometry(1,8,6),shade(0xffffff),200);
  herd.frustumCulled=false;group.add(herd);
  const body=new T.Object3D(),joint=new T.Object3D(),m=new T.Matrix4(),tint=new T.Color();
  const {body:family,variant}=geography(zone);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let count,paint=true;
  function oval(c,x,y,z,w,h,d,angle=0,yaw=0){
    joint.position.set(x,y,z);joint.scale.set(w,h,d);joint.rotation.set(0,yaw,angle);joint.updateMatrix();
    herd.setMatrixAt(count,m.multiplyMatrices(body.matrix,joint.matrix));
    if(paint)herd.setColorAt(count,tint.setHex(c));count++;
  }
  const hide=b.ridge,crest=b.glow,bright=b.leaf,dark=0x18263c;
  const fliers=family===1||family===2||family===3;
  return (time,rest)=>{
    count=0;
    const rhythm=reduced.matches?.3:1;
    for(let i=0;i<origin.count;i++){
      const size=[1.5,.75,1,.59][i]*(.88+variant*.25)*origin.scale;
      const angle=time*.089*rhythm-i*.44-.75+origin.phase;
      const x=origin.x+(16-4*rest)*origin.scale*Math.sin(angle);
      const z=origin.z-6*origin.scale+(10-3*rest)*origin.scale*Math.cos(angle)-i*.85;
      const stride=time*(3.2+variant)*rhythm+i*2;
      const jump=family===4?Math.max(0,Math.sin(stride))**3*.9:0;
      const floating=fliers?(family===2?3.7:2.0)+Math.sin(stride*.5)*.33:0;
      body.position.set(x,elevation(x,z,zone)+jump+floating,z);
      if(!i&&leader)leader.copy(body.position);
      body.rotation.y=Math.atan2(10*Math.sin(angle),16*Math.cos(angle));
      body.scale.setScalar(size);body.updateMatrix();
      const flap=Math.sin(stride*(family===3?2.1:1))*.55;
      const bob=Math.sin(stride*2)*.07;
      if(family===1){
        // A broad, low ray that skims the coast.
        oval(hide,0,.26,0,1.25,.27,.64);
        oval(bright,.58,.4,0,.65,.17,.47);
        for(const side of [-1,1]){
          oval(bright,-.17,.34+flap*.42,side*.91,.94,.114,1.13,-.26,side*.38);
          oval(crest,.36,.43,side*.36,.15,.11,.12);
        }
        oval(hide,-1.37,.23,0,.89,.08,.12,.11);
        oval(crest,-2.07,.17,0,.29,.065,.095);
      }else if(family===2){
        // Long swept wings and a forked tail silhouette.
        oval(hide,0,.15,0,.84,.25,.35);
        oval(bright,.79,.29,0,.39,.23,.24);
        oval(crest,1.1,.17,0,.29,.11,.12);
        for(const side of [-1,1]){
          oval(bright,-.37,.25+flap*.24,side*1.04,.28,.105,1.45,.12,side*.35);
          oval(hide,-.94,.2+flap*.29,side*1.76,.2,.082,.69,.25,side*.5);
          oval(crest,-1.13,.18,side*.22,.45,.06,.13,0,side*.35);
        }
      }else if(family===3){
        // Four rounded stained-glass wings, a fuzzy body and two antennae.
        oval(hide,0,.22,0,.78,.31,.27);
        oval(crest,.65,.23,0,.32,.28,.28);
        for(const side of [-1,1]){
          const y=.26+flap*.46;
          oval(bright,.18,y,side*.88,.56,.11,.99,flap*.3,side*.28);
          oval(crest,-.59,y,side*.66,.46,.092,.74,0,-side*.31);
          oval(hide,.26,y+.05,side*1.24,.23,.11,.29);
          oval(crest,.97,.57,side*.19,.08,.36,.07,-.61,side*.4);
        }
      }else if(family===4){
        // Compact jumping animal with oversized ears and rear feet.
        oval(hide,-.2,.76,0,.75,.68,.54,-.25);
        oval(bright,.57,1.13,0,.49,.48,.42);
        oval(crest,-.89,.58,0,.34,.29,.31);
        for(const side of [-1,1]){
          oval(crest,.44,1.8,side*.24,.15,.53,.13,.28+bob);
          oval(dark,.75,1.25,side*.37,.115,.12,.082);
          oval(hide,-.2,.3,side*.36,.47,.24,.26,.32);
          oval(bright,.4,.19,side*.31,.41,.11,.18,-.1);
        }
      }else if(family===5){
        // Low, domed shell; feet sway in a short, deliberate gait.
        oval(hide,0,.55,0,1.27,.4,.81);
        oval(bright,-.12,.83,0,.99,.56,.73);
        oval(crest,-.15,1.15,0,.56,.22,.52);
        oval(hide,1.15,.42,0,.52,.23,.24);
        for(const side of [-1,1]){
          oval(dark,1.42,.54,side*.16,.11,.09,.076);
          for(const k of [-1,1]){
            const gait=Math.sin(stride+k*side)*.15;
            oval(hide,k*.73+gait,.21,side*.58,.25,.21,.195);
          }
        }
      }else if(family===6){
        // An insect-like crawler: six angular legs, carapace and antennae.
        for(let k=0;k<4;k++){
          oval(k%2?bright:hide,-.8+k*.52,.63+(k%2)*.09,0,.5,.35,.54-k*.06);
          oval(crest,-.8+k*.52,.93,0,.13,.13,.29);
        }
        for(const side of [-1,1]){
          oval(crest,1.1,1,side*.21,.09,.37,.08,-.65);
          for(let k=0;k<3;k++){
            const step=Math.sin(stride+k*1.8+side)*.23;
            const at=-.65+k*.61+step;
            oval(hide,at,.47,side*.56,.12,.47,.15,.55);
            oval(bright,at+.19,.19+Math.abs(step),side*.81,.31,.11,.13);
          }
        }
      }else{
        // Tall woodland grazer with seed-lights along its back.
        oval(hide,0,1.48+bob,0,1.27,.59,.55);
        oval(bright,.75,2.01+bob,0,.31,.83,.34,-.4);
        oval(hide,1.27,2.64+bob,0,.49,.34,.32);
        for(const side of [-1,1]){
          oval(crest,1.45,2.72+bob,side*.27,.10,.11,.072);
          oval(crest,1.12,2.98+bob,side*.20,.09,.35,.09,.54);
          for(const k of [-1,1]){
            const step=Math.sin(stride+k*side)*.26*(1-rest*.6);
            oval(hide,k*.78+step,.63,side*.34,.16,.63,.13,step);
            oval(dark,k*.78+step*2,.12,side*.35,.22,.12,.15);
          }
        }
        for(let k=0;k<5;k++)oval(crest,.63-k*.34,2.02+bob-k*.033,0,.11,.19+k*.03,.10,.36);
        oval(bright,-1.25,1.38,0,.51,.12,.11,.38);
      }
    }
    herd.count=count;herd.instanceMatrix.needsUpdate=true;
    if(paint)herd.instanceColor.needsUpdate=true;
    paint=false;
  };
}

function cavern(parent,zone,b,rnd){
  const cave=new T.Group();parent.add(cave);cave.visible=false;
  const rock=new T.SphereGeometry(1,52,28),pos=rock.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const r=1+.07*Math.sin(x*25+y*14)*Math.cos(z*16)+.05*Math.sin(y*21+z*32);
    pos.setXYZ(i,x*r*23,y*r*10+1,z*r*20);
  }
  rock.computeVertexNormals();
  const wall=shade(b.ridge);wall.side=T.BackSide;
  cave.add(new T.Mesh(rock,wall));
  const floor=new T.Mesh(new T.CircleGeometry(24,48),shade(b.soil));
  floor.rotation.x=-Math.PI/2;cave.add(floor);
  const facets=new T.InstancedMesh(new T.ConeGeometry(1,1,6),shade(b.ridge),160);
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),lit(b.glow),80);
  const obj=new T.Object3D();
  for(let i=0;i<80;i++){
    const a=tau*i/80,x=Math.cos(a)*(7+4*rnd()),z=Math.sin(a)*(13+4*rnd());
    const shift=Math.abs(z)<5?Math.sign(x)*13:0;
    for(const s of [-1,1]){
      const h=1+rnd()*6;
      obj.position.set(x+shift,s>0?h*.36:9-h*.34,z);obj.scale.set(1.25,h,1.2);
      obj.rotation.set(0,a,s<0?Math.PI:0);obj.updateMatrix();facets.setMatrixAt(i*2+(s<0?1:0),obj.matrix);
    }
    obj.position.set(x*.83+shift,.55,z*.85);obj.rotation.z=rnd()-.5;
    obj.scale.set(.22,.4+rnd()*1.8,.22);obj.updateMatrix();shards.setMatrixAt(i,obj.matrix);
  }
  cave.add(shards,facets);
  const shrine=new T.Group();cave.add(shrine);shrine.position.z=-9;
  shrine.add(new T.Mesh(new T.CylinderGeometry(1,1.7,2,8),shade(0x343058)));
  const relic=new T.Mesh(zone==="cardano"?new T.IcosahedronGeometry(.83):zone==="ai-hub"?new T.OctahedronGeometry(1):new T.SphereGeometry(.78,24,16),lit(b.glow));
  shrine.add(relic);
  for(let i=0;i<3;i++){
    const ring=new T.Mesh(new T.TorusGeometry(1.36+i*.22,.035,6,56),lit(i===1?0xffffff:b.glow));
    ring.rotation.y=i*1.05;relic.add(ring);
  }
  const lamp=new T.PointLight(b.glow,70,19);lamp.position.set(0,3,-7);cave.add(lamp);
  const exit=new T.Mesh(new T.TorusGeometry(2,.12,8,48),lit(0x8eefff));exit.position.set(0,2,12);cave.add(exit);
  return {cave,relic,exit};
}

export function living({parent,group,b,zone,cam,sky,clouds,rnd,light,ambient,state,tell,regions=[]}){
  const scene=parent.parent,habitat=habitats[zone],leader=new T.Vector3(),walk=migration(group,b,zone,leader,{x:0,z:-5,phase:.52,count:4,scale:1});
  // Small herds are updated only near their habitat; distant scenery stays cheap.
  const flocks=regions.map((entry,i)=>{
    const area=new T.Group();group.add(area);
    return {entry,area,move:migration(area,b,zone,null,{x:entry.x,z:entry.z,phase:1.72+i*2,count:3,scale:.61+i*.055})};
  });
  const {cave,relic,exit}=cavern(parent,zone,b,rnd);
  const animateVaults=vaults(cave,b);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const entrance=new T.Vector3(0,elevation(0,-23,zone),-23);
  const gate=new T.Group();gate.position.copy(entrance);group.add(gate);
  for(let i=0;i<11;i++){
    const a=i*Math.PI/10;
    const stone=new T.Mesh(new T.DodecahedronGeometry(1.7),shade(b.ridge));
    stone.position.set(4*Math.cos(a),4*Math.sin(a),0);gate.add(stone);
  }
  const hole=new T.Mesh(new T.CircleGeometry(3.45,24),lit(0x060620));hole.position.y=.6;gate.add(hole);
  const rim=new T.Mesh(new T.TorusGeometry(2.52,.063,6,48),lit(b.glow));rim.position.set(0,.6,.13);gate.add(rim);
  const weather=atmosphere({scene,group,b,zone,cam,sky,clouds,light,ambient,rnd});
  const wait=$("wait-sky"),forecast=$("forecast");
  let time=0,herdTime=0,prev=-1,frame=conditions(skyClock(b.index));
  const phases=["Day",habitat.storm,"Sunset","Night","Dawn"];
  wait.onclick=()=>waitForSky(b.index);
  const shrinePoint=new T.Vector3(0,0,-9);
  const known=()=>state.relics.includes(zone);
  function report(phase){
    forecast.textContent=cave.visible?(known()?habitat.relic:"Uncharted relic"):phases[phase];
    wait.hidden=cave.visible;
    wait.textContent="Wait for "+phases[(phase+1)%5].toLowerCase();
  }
  return {
    habitat,entrance,known,leader,
    get frame(){return frame;},
    get inside(){return cave.visible;},
    get target(){return known()?exit.position:shrinePoint;},
    enter(){
      cave.visible=true;group.visible=false;cam.position.set(0,2.1,8);
      prev=-1;
    },
    leave(){
      cave.visible=false;group.visible=true;cam.position.set(0,2.1,-19);
      prev=-1;
    },
    discover(){tell("relic",zone);prev=-1;},
    clear(){
      silence();weather.reset();wait.onclick=null;wait.hidden=false;
    },
    update(dt,landing){
      frame=conditions(skyClock(b.index));
      soundscape(b.index,habitat.storm,frame,cave.visible);
      time+=dt*(reduced.matches?.2:1);
      herdTime+=dt*(reduced.matches?.2:1)*(1-frame.shelter*.9);
      const phase=frame.stage;
      if(prev!==phase){report(phase);prev=phase;}
      if(cave.visible){
        ambient.intensity=.6;light.intensity=.16;
        scene.fog.color.setHex(0x0b112c);scene.fog.density=.045;
        animateVaults(known(),time);
        relic.visible=!known();relic.position.y=3+.23*Math.sin(time*1.6);
        relic.rotation.set(time*.25,time*.6,.6);
        return;
      }
      walk(herdTime,frame.shelter);
      for(const {entry,area,move} of flocks){
        area.visible=Math.hypot(cam.position.x-entry.x,cam.position.z-entry.z)<66;
        if(area.visible)move(herdTime,frame.shelter);
      }
      weather.update(frame,time,landing);
    }
  };
}
