import * as T from "three";
import {drive} from "./exploration.js";
import {elevation} from "./field-guide.js";
export function rover(group,mesh,cam){
  const rig=new T.Group();group.add(rig);rig.visible=false;
  const steel=new T.MeshStandardMaterial({color:0x38516a,metalness:.48}),rubber=new T.MeshBasicMaterial({color:0x09121e}),
    amber=new T.MeshBasicMaterial({color:0xffae54}),blue=new T.MeshBasicMaterial({color:0x6aeaff});
  const block=new T.BoxGeometry();
  function box(m,x,y,z,w,h,d){
    const o=mesh(block,m,x,y,z,rig);o.scale.set(w,h,d);return o;
  }
  box(steel,0,-.68,-1,1.85,.25,.73);
  box(rubber,0,-.47,-.88,.86,.15,.2);
  const bars=Array.from({length:17},(_,i)=>box(i<12?blue:amber,(i-8)*.043,-.4,-.91,.028,.02,.05));
  for(const s of [-1,1]){
    box(amber,s*.69,-.52,-1.15,.18,.09,.58);
    box(rubber,s*.92,-.51,-1.32,.32,.22,.68);
    box(blue,s*.92,-.39,-1.43,.22,.02,.05);
    box(steel,s*.83,-.2,-.99,.064,1.3,.1).rotation.z=s*-.28;
    box(rubber,s*.85,-.2,-.98,.033,1.3,.113).rotation.z=s*-.28;
  }
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let velocity=0;
  return {
    get active(){return rig.visible;},
    toggle(on){rig.visible=on;velocity=0;},
    step(input,dt){velocity=drive(velocity,input,dt);return velocity;},
    brake(){velocity=0;},
    position(heading){
      bars.forEach((bar,i)=>{bar.visible=i<=Math.abs(velocity);});
      rig.position.copy(cam.position);rig.quaternion.copy(cam.quaternion);
      if(!reduced.matches){
        const {x,z}=cam.position;
        const slope=elevation(x-Math.sin(heading),z-Math.cos(heading))-elevation(x,z);
        rig.rotateX(T.MathUtils.clamp(.14*slope,-.35,.35));
      }
      return Math.round(Math.abs(velocity)*3.6)+" km/h"+(velocity<0?" · REV":"");
    }
  };
}
