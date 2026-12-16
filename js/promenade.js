import * as T from "three";
import {makeSky,atmosphere} from "./weather.js";
import {conditions,skyClock,waitForSky,traffic} from "./daylight.js";
import {terrainData,fauna} from "./atlas.js";
import {soundscape,silence} from "./soundscape.js";
import {cities,festival} from "./voyage.js";

// Each district uses the same walkable boulevard. Architecture stays beyond the rails.
export function promenade(group,zone,mesh,camObject,light,ambient,rank=()=>"Neutral"){
  const station=zone==="zenith",host=cities[zone]||cities[festival().host];
  const controls=document.getElementById("street-weather");
  controls.hidden=station;
  const b=terrainData[host.world],kind=fauna[host.world].storm;
  const weather=station?null:atmosphere({scene:group.parent,group,b,zone:host.world,cam:camObject,sky:makeSky(group,b),light,ambient});
  const phases=["Day",kind,"Sunset","Night","Dawn"];
  let stage=-1;
  controls.lastElementChild.onclick=()=>waitForSky(b.index);
  const solid=color=>new T.MeshStandardMaterial({color,roughness:.48,metalness:.22});
  const lit=color=>new T.MeshBasicMaterial({color});
  const neon=lit(host.color),gold=lit(0xffce85),white=lit(0xe3ffff),ink=solid(0x101934),alloy=solid(0x536684),floor=solid(0x283958);
  const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,20,14),gem=new T.OctahedronGeometry();
  const make=(g,m,x,y,z,w,h=w,d=w,parent=group)=>{
    const o=mesh(g,m,x,y,z,parent);o.scale.set(w,h,d);return o;
  };
  const box=(...a)=>make(cube,...a);
  const ring=(x,y,z,r,m=neon,t=.045)=>mesh(new T.TorusGeometry(r,t,6,64),m,x,y,z);
  const disk=(x,y,z,r,h,m,n=12)=>mesh(new T.CylinderGeometry(r,r,h,n),m,x,y,z);
  const altitude=station?11:24;
  const planet=make(orb,solid(0xa1b2df),7,altitude,-49,10);
  ring(7,altitude,-49,15,gold,.18).rotation.set(1.33,0,.38,"ZXY");
  for(let i=0;i<4;i++)ring(7,altitude,-49,12+i*.6,neon,.045).rotation.set(1.33,0,.38,"ZXY");
  box(floor,0,-.27,2,18,.5,34);
  for(let i=-7;i<=9;i++)box(ink,0,0,i*2,18,.02,.055);
  for(const s of [-1,1]){
    for(const x of [3.3,8.5])box(neon,s*x,.02,2,.055,.025,34);
    box(alloy,s*8.8,.48,2,.28,1,34);
    for(let z=-12;z<=16;z+=4){
      box(ink,s*8.8,1,z,.38,2,.38);
      box(gold,s*8.8,2,z,.42,.22,.42);
    }
  }
  for(const z of [-14,18]){
    box(ink,0,.46,z,18,.93,.4);box(neon,0,.96,z,18,.05,.42);
  }
  const windows=new T.InstancedMesh(cube,lit(0xffdb99),22*18*12);
  windows.count=0;group.add(windows);
  const panel=new T.Object3D();
  function illuminate(x,y,z,a){
    panel.position.set(x,y,z);panel.rotation.y=a;panel.scale.set(.4,.21,.09);
    panel.updateMatrix();windows.setMatrixAt(windows.count++,panel.matrix);
  }
  if(station){
    box(ink,0,10,2,20,.6,34);
    for(let z=-14;z<=18;z+=4){
      for(const s of [-1,1]){
        box(alloy,9*s,4,z,.75,8,.7);
        box(alloy,7.5*s,8.2,z,.76,4.6,.7).rotation.z=s*.82;
        box(neon,4*s,9.57,z,3,.16,.43);
      }
      box(floor,0,9.75,z,13,.6,.76);
    }
    for(const x of [-6,6]){
      disk(x,.38,-7,1.65,.76,ink);disk(x,.79,-7,1.55,.1,neon);
      make(orb,x<0?gold:neon,x,2.4,-7,.84);
      ring(x,2.4,-7,1.23,white).rotation.x=1.2;
    }
    ring(0,3.6,-13,3.5,alloy,.35);ring(0,3.6,-12.66,3.5);
  }else{
    // The exchange entrance faces the plaza. A gold diamond marks its threshold.
    box(ink,9.8,3,6,2.6,6,6);
    box(alloy,8.35,2.4,6,.4,4.8,4);
    for(const s of [-1,1]){
      box(ink,8.08,2.2,6+s*.85,.18,4.4,1.61);
      box(neon,7.94,2.2,6+s*1.78,.12,4.5,.12);
      box(gold,7.79,2.3,6+s*.28,.08,.82,.08);
    }
    box(neon,8,4.47,6,.24,.13,3.75);
    box(gold,6,.035,6,4,.035,.09);
    make(gem,gold,7.6,3.5,6,.31,.53,.31);
    for(let i=0;i<22;i++){
      const x=(i%2?1:-1)*(12+Math.floor(i/12)*8),z=16-(i%12>>1)*8-Math.floor(i/12)*4;
      const h=6+((i*7)%13);
      for(let row=1;row<h;row+=1.24){
        const radius=zone==="mirra"?4*(1-Math.abs(row/h-.48)):zone==="kora"?3.6-.5*Math.floor(3*row/h):2.6;
        const sides=zone==="mirra"?4:zone==="kora"?8:12;
        for(let j=0;j<sides;j++){
          if((j+i+Math.floor(row))%4===0)continue;
          const a=(j+.5)*Math.PI*2/sides,r=radius*Math.cos(Math.PI/sides)+.06;
          illuminate(x+r*Math.sin(a),row,z+r*Math.cos(a),a);
        }
      }
      if(zone==="cantus"){
        disk(x,h/2,z,2.6,h,ink);
        for(const y of [h*.5,h*.84,h]){
          disk(x,y,z,3,.36,alloy);disk(x,y+.22,z,3,.095,neon);
        }
        ring(x,h+2,z,1.8,gold,.12);
      }else if(zone==="mirra"){
        make(gem,alloy,x,h*.48,z,4,h,4);
        make(gem,neon,x,h*1.48,z,.32,1.2,.32);
        for(const y of [.38,.58,.78])disk(x,y*h,z,4-Math.abs(.48-y)*4,.14,neon,4);
      }else{
        for(let j=0;j<3;j++){
          disk(x,h*j/3+h/6,z,3.6-j*.5,h/3,ink,8);
          disk(x,h*(j+1)/3,z,3.85-j*.5,.34,gold,8);
        }
        make(orb,alloy,x,h,z,2.5,2,2.5);
        box(neon,x,h+2,z,.09,5,.09);
      }
    }
  }
  const shuttle=new T.Group();group.add(shuttle);
  make(orb,alloy,0,0,0,3,.72,.9,shuttle);
  box(neon,0,0,.76,3.8,.24,.15,shuttle);
  box(gold,-3,0,0,1,.23,.4,shuttle);
  // The landing field sits past the pedestrian rail, in view from the entry plaza.
  disk(0,.15,-21,5,.9,alloy);disk(0,.65,-21,4.8,.12,ink);
  for(const r of [3.1,4.5])ring(0,.75,-21,r,gold).rotation.x=Math.PI/2;
  for(const s of [-1,1]){
    box(ink,s*1.7,-.36,0,.26,.88,.34,shuttle);
    box(alloy,s*1.7,-.8,0,.85,.13,.47,shuttle);
    make(orb,ink,s*1.8,0,0,.6,.42,1.28,shuttle);
    make(orb,neon,s*1.8,0,1.22,.36,.26,.13,shuttle);
  }
  const exhaust=[-1,1].map(x=>make(orb,neon,x*1.8,-.66,0,.2,.5,.2,shuttle));
  function person(m,kind){
    const root=new T.Group();group.add(root);
    make(orb,ink,0,1,0,.49,.82,.42,root);
    make(orb,m,0,1.36,0,.57,.21,.51,root);
    make(orb,ink,0,1.98,0,.67,.62,.6,root);
    for(const s of [-1,1]){
      make(orb,white,.245*s,2,.55,.085,.14,.065,root);
      if(kind==="cantus"){
        make(orb,m,.64*s,2.1,0,.11,.45,.23,root).rotation.z=-s*.38;
        make(orb,white,.82*s,2.55,0,.095,.095,.095,root);
      }else if(kind==="kora"){
        make(orb,gold,.6*s,1.96,0,.19,.21,.22,root);
        make(orb,m,0,2.45,0,.76,.13,.74,root);
      }else make(gem,m,.46*s,2.42,0,.16,.44,.17,root).rotation.z=-s*.42;
      make(orb,m,s*.57,.93,0,.125,.36,.13,root);
    }
    make(gem,gold,0,1,.43,.11,.18,.1,root);
    return root;
  }
  const guide=person(neon,zone),walkers=Array.from({length:8},(_,i)=>person([gold,white,neon][i%3],["kora","mirra","cantus"][i%3]));
  disk(0,.08,0,1.2,.14,ink);disk(0,.16,0,1.1,.045,neon);
  const marker=make(gem,gold,0,3.36,0,.19,.32,.19);
  const halo=ring(0,2,0,2.28,neon,.065);
  const burst=Array.from({length:12},(_,i)=>make(gem,i%2?gold:white,0,0,0,.1,.45,.1));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function animate(time,cam,linked,active){
    const frame=conditions(skyClock(b.index));
    if(weather){
      weather.update(frame,reduced.matches?0:time);
      soundscape(b.index,kind,frame);
      windows.material.color.setHex(0xffc77e).multiplyScalar(.045+frame.shelter*1.65);
      if(stage!==frame.stage){
        stage=frame.stage;
        controls.firstElementChild.textContent=phases[stage];
        controls.lastElementChild.textContent="Wait for "+phases[(stage+1)%5].toLowerCase();
      }
    }
    const t=reduced.matches?0:time;
    if(station)neon.color.setHex(cities[festival().host].color);
    planet.rotation.y=t*.05;
    guide.rotation.y=Math.atan2(cam.x,cam.z);
    guide.position.y=.25+.08*Math.sin(t*2);
    marker.rotation.y=t;marker.position.y=3.4+.13*Math.sin(t*2);
    const flight=traffic(reduced.matches?10:frame.t);
    const lift=flight.height;
    shuttle.position.set((flight.depart?1:-1)*lift*lift*30,1.62+lift*13,-21-lift*9);
    shuttle.rotation.z=(flight.depart?-1:1)*lift*.29;
    for(const plume of exhaust){
      plume.visible=!flight.docked;plume.scale.y=Math.min(1.2,lift*7);
      plume.position.y=-.4-plume.scale.y;
    }
    walkers.forEach((o,i)=>{
      const a=t*.23+Math.floor(i/2)*Math.PI/2+i%2;
      const shelter=station||i<2?0:T.MathUtils.smoothstep(frame.shelter,.04*i,.64+.04*i);
      // Two attendants meet each inbound shuttle and return to their rounds.
      const meet=i<2&&!reduced.matches?(1-T.MathUtils.smoothstep(lift,0,.58)):0;
      o.visible=shelter<.995;
      o.scale.setScalar(.7);o.rotation.y=Math.cos(a)>0?0:Math.PI;
      o.position.set((i%2?1:-1)*(6.1+Math.cos(a)*1.38),.16+.09*Math.sin(7*a),2+(station?6:13)*Math.sin(a)+shelter*34);
      if(!station&&o.position.x>0&&Math.abs(o.position.z-6)<4)o.position.x=Math.min(o.position.x,5.3+.52*Math.abs(o.position.z-6));
      if(meet){
        o.position.x=T.MathUtils.lerp(o.position.x,i?2.4:-2.4,meet);
        o.position.z=T.MathUtils.lerp(o.position.z,-11.5,meet);
        o.rotation.y=T.MathUtils.lerp(o.rotation.y,Math.PI,meet);
      }
    });
    const trust=rank();
    halo.visible=station?!!active:trust==="Friendly"||trust==="Allied";
    burst.forEach((o,i)=>{
      o.visible=station?!!linked:trust==="Allied";
      const a=i*Math.PI/6+t*.6;
      o.position.set(Math.sin(a)*2.7,3+Math.cos(a)*2.7,0);o.rotation.z=-a;
    });
  }
  animate.clear=()=>{controls.lastElementChild.onclick=null;controls.hidden=true;weather?.reset();silence();};
  return animate;
}
