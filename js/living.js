import {vaults} from "./vaults.js";
import * as T from "three";
import {fauna as habitats} from "./atlas.js";
import {atmosphere} from "./weather.js";
import {conditions,skyClock,waitForSky} from "./daylight.js";
import {silence,soundscape} from "./soundscape.js";
import {elevation} from "./field-guide.js";

const $=id=>document.getElementById(id);
const tau=Math.PI*2;
const shade=color=>new T.MeshStandardMaterial({color,flatShading:true});
const lit=color=>new T.MeshBasicMaterial({color});

// Individual joints share a single draw call for the entire herd.
function migration(group,b,zone,leader){
  const herd=new T.InstancedMesh(new T.SphereGeometry(1,10,7),shade(0xffffff),200);
  herd.frustumCulled=false;group.add(herd);
  const body=new T.Object3D(),joint=new T.Object3D(),m=new T.Matrix4(),tint=new T.Color();
  let count,paint=true;
  function oval(c,x,y,z,w,h,d,angle=0){
    joint.position.set(x,y,z);joint.scale.set(w,h,d);joint.rotation.z=angle;joint.updateMatrix();
    herd.setMatrixAt(count,m.multiplyMatrices(body.matrix,joint.matrix));
    if(paint)herd.setColorAt(count,tint.setHex(c));count++;
  }
  const hide=zone==="cardano"?0x326578:zone==="ai-hub"?0x71366e:0x36747c;
  return (time,rest)=>{
    count=0;
    for(let i=0;i<4;i++){
      const size=[1.55,.72,.92,.53][i],angle=time*.089-i*.44-.65;
      const x=(16-6*rest)*Math.sin(angle),z=-6+(10-5*rest)*Math.cos(angle)-i*.85;
      const stride=time*3.2+i*2,lift=Math.sin(stride*2)*.055;
      body.position.set(x,elevation(x,z)-rest*size*.85,z);
      if(!i)leader.copy(body.position);
      body.rotation.y=Math.atan2(10*Math.sin(angle),16*Math.cos(angle));
      body.scale.setScalar(size);body.updateMatrix();
      oval(hide,0,2.18+lift,0,1.86,.87,.78);
      oval(b.leaf,0,2.48+lift,0,1.66,.74,.8);
      for(const s of [-1,1]){
        for(const direction of [-1,1]){
          const phase=stride+(s===direction?0:Math.PI);
          const swing=Math.sin(phase)*.48*(1-.75*rest),step=Math.max(0,Math.cos(phase))*.31*(1-.75*rest);
          const hip=direction*1.05;
          oval(hide,hip+swing*.48,1.53+lift,s*.5,.34,.85,.29,swing*.65);
          oval(hide,hip+swing,.67+step*.6,s*.5,.21,.64,.2,swing*.32);
          oval(0x18263c,hip+swing*1.2,.16+step,s*.5,.32,.17,.24);
        }
        oval(b.glow,2.68,4.33+lift,s*.32,.115,.11,.09);
        oval(b.leaf,2.05,4.65+lift,s*.27,.13,.66,.14,.72);
        for(let j=0;j<5;j++)oval(b.glow,j*.55-1.15,2.6+lift,s*.765,.08,.17,.065,-.3);
      }
      oval(hide,1.65,3.21+lift,0,.48,1.38,.44,-.53);
      oval(hide,2.49,4.21+lift,0,.68,.41,.37);
      oval(b.leaf,2.94,4.08+lift,0,.39,.25,.33);
      for(let j=0;j<6;j++){
        const sail=zone==="ai-hub"?1.12*Math.sin((j+1)*.45):zone==="cardano"?(6-j)*.115:.24;
        oval(b.glow,1-j*.44,3.06+lift-j*.075,0,.15,sail,.11,.4);
      }
      if(zone==="privacy-gadgets")for(const s of [-1,1]){
        oval(b.glow,2.12,4.72+lift,s*.3,.066,.74,.07,-.28);
        oval(b.glow,2.04,5.08+lift,s*.3,.06,.36,.06,.81);
      }
      for(let j=0;j<6;j++)oval(j===5?b.glow:hide,-1.5-j*.34,2.3-j*.14+Math.sin(time*1.7-j*.43)*.08,.08*j*Math.sin(time),.34,.22-j*.017,.2,.37);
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

export function living({parent,group,b,zone,cam,sky,clouds,rnd,light,ambient,state,tell}){
  const scene=parent.parent,habitat=habitats[zone],leader=new T.Vector3(),walk=migration(group,b,zone,leader);
  const {cave,relic,exit}=cavern(parent,zone,b,rnd);
  const animateVaults=vaults(cave,b);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const entrance=new T.Vector3(0,elevation(0,-23),-23);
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
      weather.update(frame,time,landing);
    }
  };
}
