import * as T from "three";
import {elevation} from "./field-guide.js";

export const paints=[0xff8032,0x25caba,0xf5f1dd,0x9052ff],lights=[0x8ceaff,0xffbf47,0x9fff69];
export function terrainRig(group,prefs,zone){
  const rig=new T.Group(),body=new T.Group(),camera=new T.PerspectiveCamera(57,1,.08,400);
  group.add(rig);rig.add(body);rig.visible=false;
  const metal=color=>new T.MeshStandardMaterial({color,metalness:.32,roughness:.48});
  const enamel=metal(paints[prefs.paint]),frame=metal(0x243447),black=metal(0x0b101a),silver=metal(0xb6d2da);
  const glass=new T.MeshStandardMaterial({color:0x13283e,metalness:.54,roughness:.14,emissive:0x082437});
  const lamp=new T.MeshBasicMaterial({color:lights[prefs.light]}),red=new T.MeshBasicMaterial({color:0xff4936});
  const cube=new T.BoxGeometry(),wheels=[];
  function part(parent,geo,mat,x,y,z){
    const obj=new T.Mesh(geo,mat);parent.add(obj);obj.position.set(x,y,z);return obj;
  }
  function box(mat,x,y,z,w,h,d,parent=body){
    const o=part(parent,cube,mat,x,y,z);o.scale.set(w,h,d);return o;
  }
  box(black,0,-.26,0,2.1,.49,3.8);
  box(enamel,0,.06,0,2.28,.54,3.72);
  box(glass,0,.63,-.27,1.95,.83,1.96);
  box(enamel,0,1.08,-.27,2.12,.16,2.12);
  box(frame,0,.52,1.25,1.66,.52,.91);
  box(silver,0,-.16,1.97,2.46,.15,.26);
  box(lamp,0,1.2,-1.23,1.54,.09,.12);
  box(lamp,0,.14,1.88,.75,.07,.05);
  for(let i=-2;i<=2;i++)box(black,0,.8,1.25+i*.145,1.47,.07,.06);
  for(const s of [-1,1]){
    box(silver,s*.96,.65,.67,.1,.9,.14).rotation.x=.18;
    box(black,s*.55,.55,1.27,.1,.62,.98);
    box(red,s*.88,.12,1.89,.45,.16,.08);
    box(lamp,s*.88,.12,-1.89,.45,.18,.1);
    box(frame,s*.72,1.22,-.2,.06,.15,1.65);
    box(black,s*1.19,.24,0,.26,.18,3.89);
    box(lamp,s*1.19,.24,1.96,.19,.08,.05);
    for(const z of [-1.32,0,1.32]){
      const wheel=new T.Group();rig.add(wheel);wheels.push({wheel,s,z});
      part(wheel,new T.CylinderGeometry(.51,.51,.54,20),black,0,0,0).rotation.z=Math.PI/2;
      for(const [r,m,x] of [[.36,silver,.28],[.28,frame,.31],[.15,enamel,.34]]){
        part(wheel,new T.CylinderGeometry(r,r,.06,12),m,x*s,0,0).rotation.z=Math.PI/2;
      }
      const tread=new T.InstancedMesh(cube,frame,16),key=new T.Object3D();
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;key.rotation.x=a;
        key.position.set(0,.51*Math.cos(a),.51*Math.sin(a));key.scale.set(.57,.085,.105);key.updateMatrix();tread.setMatrixAt(i,key.matrix);
      }
      wheel.add(tread);
    }
  }
  box(silver,-.93,1.06,1.41,.04,1.65,.04);
  box(lamp,-.93,1.92,1.41,.1,.13,.1);
  const tracks=new T.InstancedMesh(cube,metal(0x302930),120),stamp=new T.Object3D();
  group.add(tracks);tracks.count=0;tracks.frustumCulled=false;
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({transparent:true,opacity:.56,depthWrite:false}),36);
  group.add(spray);spray.frustumCulled=false;spray.count=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let cursor=0,spin=0,time=0,travel=0;
  return function view(cam,heading,velocity,dt,enabled){
    const chase=enabled&&prefs.chase;
    rig.visible=chase;spray.count=0;
    if(!enabled)return cam;
    const {x,z}=cam.position,sn=Math.sin(heading),cs=Math.cos(heading);
    const local=(u,v)=>[x+cs*u+sn*v,z-sn*u+cs*v];
    const ground=(u,v)=>elevation(...local(u,v),zone);
    const tread=prefs.tires?1.18:1,R=.55*tread;
    rig.position.set(x,0,z);rig.rotation.y=heading;
    time+=dt;travel+=Math.abs(velocity)*dt;spin-=velocity*dt/R;
    let height=0;
    for(const {wheel,s,z:offset} of wheels){
      const y=ground(s*1.28,offset)+R;
      height+=y/6;wheel.position.set(s*1.28,y,offset);wheel.rotation.x=spin;wheel.scale.setScalar(tread);
    }
    body.position.y=height+.5;
    body.rotation.set(Math.atan2(ground(0,-1.3)-ground(0,1.3),2.6),0,Math.atan2(ground(1.28,0)-ground(-1.28,0),2.56));
    enamel.color.setHex(paints[prefs.paint]);lamp.color.setHex(lights[prefs.light]);
    const wet=Math.hypot(x+17,z-14)<5;
    if(travel>.48){
      travel=0;
      for(const s of [-1,1]){
        const [a,b]=local(s*1.28,1.32);
        if(Math.hypot(a+17,b-14)<5)continue;
        stamp.position.set(a,elevation(a,b,zone)+.075,b);
        stamp.rotation.set(body.rotation.x,heading,body.rotation.z,"YXZ");
        stamp.scale.set(.5*tread,.045,.42);stamp.updateMatrix();tracks.setMatrixAt(cursor,stamp.matrix);
        cursor=(cursor+1)%120;tracks.count=Math.min(120,tracks.count+1);tracks.instanceMatrix.needsUpdate=true;
      }
    }
    if(chase&&Math.abs(velocity)>1&&!reduced.matches){
      spray.count=36;spray.material.color.setHex(wet?0x94efff:0xdeac78);
      for(let i=0;i<36;i++){
        const f=(time*1.7+i*.618)%1,side=i%2?1:-1;
        const [a,b]=local(side*(1.25+f*(i%5)*.16),Math.sign(velocity)*(1.4+f*Math.abs(velocity)*.26));
        stamp.position.set(a,elevation(a,b,zone)+.2+4*f*(1-f)*(wet?1.5:.55),b);
        stamp.scale.setScalar((1-f)*(wet?.13:.24));stamp.updateMatrix();spray.setMatrixAt(i,stamp.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    }
    if(!chase)return cam;
    const back=Math.min(14,7.9+Math.max(0,1/cam.aspect-1)*3),[cx,cz]=local(0,back);
    camera.aspect=cam.aspect;camera.updateProjectionMatrix();
    camera.position.set(cx,Math.max(height+3.6,ground(0,back)+3,ground(0,back*.5)+3.6),cz);
    camera.lookAt(x-sn*3,height+1.6,z-cs*3);
    return camera;

  };
}
