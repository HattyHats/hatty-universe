import * as T from "three";
import {AudioEngine} from "./audio.js";

const tau=Math.PI*2;
const basic=color=>new T.MeshBasicMaterial({color});
const metal=color=>new T.MeshStandardMaterial({color,roughness:.42,metalness:.23,emissive:color,emissiveIntensity:.18});

// A small palette of instanced parts keeps the number of draw calls independent
// of how many cargo modules, cabin windows and light strips are fitted.
function kit(){
  const hull=new T.Group(),parts=new Map(),cube=new T.BoxGeometry(),dummy=new T.Object3D();
  function box(mat,x,y,z,w,h,d,angle=0){
    dummy.rotation.set(0,0,angle);dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
    if(!parts.has(mat))parts.set(mat,[]);
    parts.get(mat).push(dummy.matrix.clone());
  }
  function finish(){
    for(const [mat,instances] of parts){
      const batch=new T.InstancedMesh(cube,mat,instances.length);
      instances.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
      hull.add(batch);
    }
    return hull;
  }
  return {box,finish};
}
function ring(parent,r,t,z,mat){
  const mesh=new T.Mesh(new T.TorusGeometry(r,t,8,96),mat);
  mesh.position.z=z;parent.add(mesh);return mesh;
}

export function neighborhood(scene,planets){
  const ice=basic(0x92f8ff),gold=basic(0xffb457),red=basic(0xff5546),white=metal(0xb6cbda),slate=metal(0x445971),dark=metal(0x172538),rust=metal(0xc5642b);
  const port=new T.Group(),hub=new T.Group();
  port.userData={kind:"port",label:"Port Aurora",color:"#66ffe2",radius:9};
  port.position.set(-45,32,85);
  scene.add(port);port.add(hub);
  const wheel=kit();
  for(let i=0;i<24;i++){
    const a=i*tau/24,c=Math.cos(a),s=Math.sin(a);
    const block=(m,r,z,w,h,d)=>wheel.box(m,r*c,r*s,z,w,h,d,a);
    block(i%3===0?rust:white,12,0,2.14,2.92,2.52);
    block(slate,12,1.32,1.63,2.6,.23);
    block(ice,12,1.47,.12,2.27,.08);
    block(dark,12,-1.37,1.22,2.75,.32);
    block(gold,11,-1.1,.09,2.7,.12);
    for(let k=-2;k<=2;k++)wheel.box(k%3?ice:gold,12.52*c-k*.45*s,12.52*s+k*.45*c,1.51,.125,.24,.09,a);
    if(i%4===0){
      block(slate,6.8,0,8.6,.85,.84);
      block(white,8,.24,4.55,.49,.64);
      block(gold,5,.46,2.65,.11,.14);
      block(slate,13.9,0,1.55,1.62,1.9);block(red,14.72,0,.12,.41,.4);
    }
  }
  const rotor=wheel.finish();hub.add(rotor);
  ring(rotor,10.6,.28,0,slate);ring(rotor,10.38,.069,.14,ice);ring(rotor,8.8,.08,0,gold);
  const core=kit();
  for(let i=0;i<12;i++){
    const a=i*tau/12,c=Math.cos(a),s=Math.sin(a);
    core.box(i%3?white:rust,c*3.35,s*3.35,0,1.22,1.62,6.5,a);
    core.box(ice,c*3.32,s*3.32,3.31,.14,1.28,.12,a);
  }
  hub.add(core.finish());
  const throat=metal(0x101928);throat.side=T.DoubleSide;
  const dock=new T.Mesh(new T.CylinderGeometry(2.97,2.97,6.5,24,1,true).rotateX(Math.PI/2),throat);
  hub.add(dock);
  for(let i=0;i<4;i++)ring(hub,2.88,.044,2.9-i*1.72,i===3?gold:ice);
  const door=new T.Mesh(new T.CircleGeometry(2.94,32),basic(0x040a19));
  door.position.z=-3.25;hub.add(door);
  const sign=document.createElement("canvas");sign.width=256;sign.height=128;
  const ctx=sign.getContext("2d");
  ctx.fillStyle="#82ffed";ctx.textAlign="center";ctx.font="bold 32px monospace";ctx.fillText("A U R O R A",128,40);
  ctx.fillStyle="#d4eafa";ctx.font="bold 65px monospace";ctx.fillText("07",128,111);
  const display=new T.Mesh(new T.PlaneGeometry(4.45,2.23),new T.MeshBasicMaterial({map:new T.CanvasTexture(sign),transparent:true}));
  display.position.z=-3.16;hub.add(display);
  ring(hub,2.82,.16,3.28,ice);ring(hub,2.41,.065,3.3,gold);
  const guide=kit();
  for(let j=0;j<6;j++)for(const s of [-1,1]){
    guide.box(ice,s*(1.9+j*.39),-1.62-j*.37,4+j*2.1,.65,.09,.35);
  }
  hub.add(guide.finish());
  // Freight carrier, bridge, pressurized containers and engine bells. Nose is -Z.
  function carrier(){
    const {box,finish}=kit();
    box(dark,0,0,0,2.7,1.6,16);
    box(slate,0,.9,0,1.78,.64,14);
    box(white,0,.36,-7.2,3.6,2.4,3.7);
    box(slate,0,1.68,-6.5,3.34,.91,2.1);
    box(ice,0,1.8,-7.58,2.88,.37,.07);
    for(const side of [-1,1]){
      box(ice,side*1.69,1.8,-6.73,.06,.37,1.43);
      box(white,side*1.8,.02,6.92,2.01,2.5,3.8);
      box(dark,side*1.8,.02,8.96,1.64,1.97,.47);
      box(ice,side*1.8,.02,9.25,1.15,1.41,.12);
      for(let j=0;j<5;j++){
        const z=j*2.06-4.32;
        box(j%3?rust:slate,side*1.68,0,z,1.73,2.49,1.86);
        box(white,side*1.68,0,z-.65,1.81,2.58,.14);
        box(gold,side*2.58,.63,z,.05,.22,.97);
      }
      box(red,side*2.84,.3,6.5,.12,.17,.32);
    }
    // Ribbed cargo racks, recessed vents and running lamps on both flanks.
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const z=i*2.06-4.32;
        for(let k=0;k<5;k++)box(dark,s*2.56,-.31,z-.59+k*.3,.044,1.15,.059);
        box(dark,s*2.6,.68,z,.064,.41,1.37);
        box(gold,s*2.65,.68,z,.045,.14,.93);
        box(slate,s*1.65,-1.29,z,1.57,.17,1.54);
      }
      for(const y of [-1.22,1.24])box(slate,s*2.55,y,-.21,.16,.2,10.29);
      box(dark,s*2.81,-.18,6.91,.09,1.16,3.42);
      for(let j=0;j<8;j++)box(slate,s*2.86,-.21,5.5+j*.39,.16,.98,.15);
      box(slate,s*1.83,-.23,-7.03,.24,.97,3.18);
      box(dark,s*1.98,-.19,-7.03,.07,.52,3.14);
      for(let j=0;j<7;j++)box(ice,s*2.04,-.18,-8.24+j*.41,.08,.16,.24);
      box(rust,s*1.56,1.29,-5.68,.4,.85,1.52);
      box(slate,s*1.43,2.49,-5.62,.066,1.96,.085);
      box(red,s*1.43,3.48,-5.62,.12,.12,.14);
    }
    box(slate,0,-.88,-6.14,2.89,.66,4.33);
    box(dark,0,-1.27,-6.09,2.36,.18,2.73);
    for(let j=0;j<6;j++)box(ice,0,-1.38,-7+j*.36,1.55,.04,.095);
    const hull=finish();
    const nose=new T.Mesh(new T.CylinderGeometry(1.05,1.97,2.54,8).rotateX(-Math.PI/2),slate);
    nose.scale.y=.64;nose.position.set(0,.24,-9.01);hull.add(nose);
    for(const s of [-1,1]){
      const nozzle=new T.Mesh(new T.CylinderGeometry(1.26,1.12,1.94,12).rotateX(-Math.PI/2),dark);
      nozzle.position.set(s*1.8,0,8.98);hull.add(nozzle);
      for(const z of [8.32,8.74,9.21,9.75])ring(nozzle,1.21,.073,z-8.98,z===9.21?ice:slate);
      const jet=new T.Mesh(new T.CircleGeometry(.84,24),ice);jet.position.z=1;nozzle.add(jet);
      ring(nozzle,.97,.052,1,white);
    }
    return hull;
  }
  const hauler=carrier();scene.add(hauler);
  const lost=new T.Group(),wayfarer=carrier();lost.add(wayfarer);
  lost.position.set(264,108,-318);wayfarer.rotation.set(.21,-.93,.42);
  lost.userData={kind:"signal",label:"Wayfarer",color:"#ffb457",radius:5.4};
  scene.add(lost);
  const beacon=new T.MeshBasicMaterial({color:0xffb457,transparent:true,depthWrite:false});
  const pulse=ring(lost,1,.009,0,beacon);pulse.rotation.y=.68;
  const berth=port.position.clone().add(new T.Vector3(22,2,-9)).sub(lost.position);
  const aim=new T.Quaternion().setFromEuler(new T.Euler(.13,Math.atan2(-berth.x,-berth.z),0));
  let returnTime=0;
  const shuttle=kit();
  shuttle.box(white,0,0,0,.87,.57,3.05);
  shuttle.box(slate,0,.31,-.59,.73,.42,1.19);
  shuttle.box(ice,0,.41,-1.21,.65,.13,.06);
  for(const s of [-1,1]){
    shuttle.box(white,s*.87,0,.38,1.35,.148,1.12,s*.14);
    shuttle.box(rust,s*1.3,.15,.4,.36,.34,1.47);
    shuttle.box(ice,s*1.3,.15,1.18,.28,.26,.14);
  }
  const prototype=shuttle.finish();
  const fleet=Array.from({length:12},(_,i)=>{
    const vessel=prototype.clone();scene.add(vessel);
    vessel.scale.setScalar(i<4?.5:.81);return vessel;
  });
  const destinations=planets.filter(p=>!p.userData.isSun&&!p.userData.isMoon);
  const cities=settlements(destinations);
  const routes=destinations.slice(0,8);
  const start=new T.Vector3(),end=new T.Vector3(),forward=new T.Vector3(),dir=new T.Vector3();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let time=0,departure=0;
  // One of the existing shuttles has an authored, visible departure lane.
  // It is scenery until a pilot explicitly opts in to follow it.
  const shuttleWorld=planets.find(p=>p.userData.id==="learn-with-hatty"),courier=fleet[0];
  const route=new T.CubicBezierCurve3(new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3());
  const bay=port.position.clone().add(new T.Vector3(0,5,17));
  const courierPaint=new T.MeshBasicMaterial({color:0x89fbea,toneMapped:false});
  const courierHull=new T.Mesh(new T.BoxGeometry(1.68,.17,.14),courierPaint);
  courierHull.position.set(0,.14,.5);courier.add(courierHull);
  courier.scale.setScalar(1.38);
  courier.position.copy(bay);
  courier.userData={kind:"courier",label:"Aurora Shuttle",radius:2,fleetSlot:[0,4,13]};
  const halo=ring(courier,1.36,.043,.81,courierPaint);
  const routeDots=new T.BufferGeometry();
  const crumbs=36,positions=new T.Float32BufferAttribute(new Float32Array(crumbs*3),3);
  positions.setUsage(T.DynamicDrawUsage);routeDots.setAttribute("position",positions);
  const path=new T.Points(routeDots,new T.PointsMaterial({color:0x82fbe7,size:1.23,transparent:true,opacity:.62,depthWrite:false,fog:false}));
  path.frustumCulled=false;path.visible=false;scene.add(path);
  const destination=new T.Vector3(),lanes=new T.Vector3(),target=new T.Vector3(),facing=new T.Vector3(),shipRay=new T.Vector3();
  let routeClock=0,marked=false,returning=false;
  const adjust=()=>{
    shuttleWorld?.getWorldPosition(destination);route.v0.copy(bay);
    route.v1.copy(bay).add(lanes.set(27,20,4));
    route.v2.copy(destination).add(lanes.set(-31,31,27));
    route.v3.copy(destination).add(lanes.set(-4,12,15));
  };
  function flyCourier(dt,camera,entered){
    if(!shuttleWorld)return;
    adjust();
    if(entered)routeClock+=dt*(reduced.matches?.82:1);
    const phase=routeClock%38;
    let u=phase<5?0:phase<20?(phase-5)/15:phase<25?1:1-(phase-25)/13;
    u=T.MathUtils.smoothstep(u,0,1);
    returning=phase>=20&&phase<38;
    route.getPoint(u,courier.position);
    if(phase>=20&&phase<25){
      const a=(phase-20)/5*tau;
      courier.position.x+=Math.sin(a)*5.5;
      courier.position.z+=(1-Math.cos(a))*4.1;
    }
    route.getTangent(u,target);
    if(phase>=25)target.negate();
    if(phase>=20&&phase<25)target.set(Math.cos((phase-20)/5*tau),0,Math.sin((phase-20)/5*tau));
    courier.lookAt(target.add(courier.position));courier.rotateY(Math.PI);
    // When marked the beads show the route, not additional HUD controls or automatic flight.
    path.visible=marked;
    halo.visible=marked||courier.position.distanceToSquared(camera.position)<64**2;
    halo.scale.setScalar(marked?1:.75);
    if(path.visible){
      for(let i=0;i<crumbs;i++){
        route.getPoint((i+1)/(crumbs+1),lanes);
        positions.setXYZ(i,lanes.x,lanes.y,lanes.z);
      }
      positions.needsUpdate=true;
    }
  }
  function shuttleAction(camera){
    if(!shuttleWorld)return "";
    shipRay.subVectors(courier.position,camera.position);
    const d=shipRay.length();
    if(d>53||d<1)return "";
    camera.getWorldDirection(facing);
    if(facing.dot(shipRay.multiplyScalar(1/d))<.88)return "";
    return marked?"Stop following shuttle":"Follow Aurora Shuttle";
  }
  function markShuttle(on=true){marked=on;return courier;}
  const shuttleMarked=()=>marked;
  function shuttleDestination(){return returning?"Port Aurora":"Learn With Hatty";}
  function tick(dt,camera,fast,entered,progress){
    const step=dt*(reduced.matches?.23:1);
    time+=step;
    if(entered)departure+=step;
    cities(camera,time,fast);
    rotor.rotation.z=time*.072;
    const a=departure*.064-.26;
    // The near arc passes above the arrival corridor, leaving the sun in view.
    hauler.position.set(95*Math.sin(a),28+6*Math.sin(a*2),66+56*Math.cos(a));
    forward.set(95*Math.cos(a),12*Math.cos(2*a),-56*Math.sin(a)).add(hauler.position);
    hauler.lookAt(forward);hauler.rotateY(Math.PI);
    lost.visible=progress>0;
    pulse.visible=progress===1; pulse.scale.setScalar(5+time*3%9);
    beacon.opacity=.78*(14-pulse.scale.x)/9;
    if(progress>=2){
      returnTime=progress===3?14:Math.min(14,returnTime+dt);
      wayfarer.quaternion.slerp(aim,Math.min(1,dt*2.8));
      const t=T.MathUtils.smoothstep(returnTime,1.5,14);
      wayfarer.position.copy(berth).multiplyScalar(t);
      wayfarer.position.y+=Math.sin(t*Math.PI)*25;
    }
    flyCourier(dt,camera,entered);
    fleet.forEach((ship,i)=>{
      if(i===0)return;
      ship.visible=!fast||i<6;
      if(!ship.visible)return;
      if(i<4){
        // Shuttles enter one end of the transfer tube and depart the other.
        const u=(time/31+i/4)%1,angle=u*tau;
        ship.position.set(21*(1-Math.cos(angle)),Math.sin(2*angle)*2.1,25*Math.sin(angle)).add(port.position);
        ship.visible=ship.position.distanceToSquared(port.position)>14;
        forward.set(21*Math.sin(angle),4.2*Math.cos(2*angle),25*Math.cos(angle)).add(ship.position);
      }else{
        const world=routes[(i-4)%routes.length];
        start.copy(port.position);start.z-=6;
        world.getWorldPosition(end);
        dir.subVectors(start,end).normalize();
        end.addScaledVector(dir,world.userData.radius*1.6);
        const angle=time*(.072+i*.002)+i*1.33;
        ship.position.lerpVectors(start,end,.5-.5*Math.cos(angle));
        ship.position.y+=Math.sin(angle)*21;
        forward.subVectors(end,start).multiplyScalar(.5*Math.sin(angle));
        forward.y+=Math.cos(angle)*21;forward.add(ship.position);
      }
      ship.lookAt(forward);ship.rotateY(Math.PI);
    });
  }
  return {port,lost,tick,carrier,shuttleAction,markShuttle,shuttleDestination,shuttleMarked};
}

// Settlement clusters rotate with the surface. The sun is at the scene origin.
function settlements(worlds){
  let seed=407;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const points=[],tints=[];
  for(let i=0;i<55;i++){
    const lon=rnd()*tau,lat=(rnd()-.5)*2.2,angle=rnd()*tau;
    for(let j=0;j<30;j++){
      const along=(rnd()-.5)*.25,across=(rnd()-.5)*.07;
      const x=lon+along*Math.cos(angle)-across*Math.sin(angle);
      const y=lat+across*Math.cos(angle)+along*Math.sin(angle);
      points.push(Math.cos(y)*Math.cos(x),Math.sin(y),Math.cos(y)*Math.sin(x));
      tints.push(rnd());
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("tone",new T.Float32BufferAttribute(tints,1));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float tone;
      varying float strength,shade;
      void main(){
        vec3 center=modelMatrix[3].xyz;
        vec3 surface=mat3(modelMatrix)*position;
        vec3 n=normalize(surface);
        vec3 view=cameraPosition-center-surface;
        float night=smoothstep(-.1,.46,dot(n,normalize(center)));
        strength=night*smoothstep(.05,.38,dot(n,normalize(view)));
        shade=tone;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(length(surface)*10./max(.01,length(view)),1.,4.)*(.56+tone*.57);
      }`,
    fragmentShader:`
      varying float strength,shade;
      void main(){
        float falloff=1.-smoothstep(.06,.5,distance(gl_PointCoord,vec2(.5)));
        vec3 tint=mix(vec3(1.,.49,.13),vec3(.45,.84,1.),step(.86,shade));
        gl_FragColor=vec4(tint,falloff*strength*.96);
        #include <colorspace_fragment>
      }`
  });
  const sat=kit(),alloy=metal(0xe2ebff),panel=metal(0x336bb4),lamp=basic(0xffbc58);
  sat.box(alloy,0,0,0,.054,.054,.069);
  for(const s of [-1,1]){
    sat.box(panel,s*.079,0,0,.098,.046,.008);
    sat.box(lamp,s*.128,0,0,.006,.046,.009);
  }
  const satellite=sat.finish();
  const systems=worlds.map((world,i)=>{
    const lights=new T.Points(geometry,material);
    lights.scale.setScalar(world.userData.radius*1.006);
    lights.rotation.y=i*2.49;
    const orbit=new T.Group(),probe=satellite.clone();
    probe.position.x=1.42;
    orbit.add(probe);orbit.scale.setScalar(world.userData.radius);orbit.rotation.z=i*1.7;
    world.add(lights,orbit);
    return {world,lights,orbit};
  });
  const position=new T.Vector3();
  return (camera,time,fast)=>{
    for(const [i,{world,lights,orbit}] of systems.entries()){
      const d=world.getWorldPosition(position).distanceToSquared(camera.position);
      lights.visible=d<(world.userData.radius*(fast?12:24))**2;
      orbit.visible=d<(world.userData.radius*(fast?9:16))**2;
      if(orbit.visible)orbit.rotation.y=time*.37+i;
    }
  };
}
