import * as T from "three";
import {elevation} from "./field-guide.js";

// Populate the valley with a small number of batched meshes. Each site uses
// its own seeded stream so returning to a world restores the same landscape.
export function ecology(group,b,rnd,zone,regional,regions=[]){
  const tmp=new T.Object3D(),tau=Math.PI*2;
  const solid=color=>new T.MeshStandardMaterial({color,flatShading:true,roughness:.68});
  const lit=color=>new T.MeshBasicMaterial({color});
  function instances(geo,mat,n){
    const obj=new T.InstancedMesh(geo,mat,n);obj.count=0;group.add(obj);
    return (x,y,z,w,h,d,a=0,r=0)=>{
      tmp.position.set(x,y,z);tmp.rotation.set(0,a,r);tmp.scale.set(w,h,d);tmp.updateMatrix();
      obj.setMatrixAt(obj.count++,tmp.matrix);
    };
  }
  const blades=solid(b.leaf),wind={value:0},clock={value:0};
  blades.onBeforeCompile=shader=>{
    shader.uniforms.breeze=wind;shader.uniforms.elapsed=clock;
    shader.vertexShader="uniform float breeze,elapsed;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float wave=sin(instanceMatrix[3].x*.6+instanceMatrix[3].z*.35+elapsed*2.);
      transformed.x+=(position.y+.5)*breeze*(.6+wave);
    `);
  };
  const grass=instances(new T.ConeGeometry(1,1,4),blades,4500);
  const pods=instances(new T.IcosahedronGeometry(1),lit(b.glow),900);
  const stones=instances(new T.DodecahedronGeometry(1),solid(b.ridge),900);
  for(let i=0;i<900;i++){
    const x=rnd()*56-28,z=rnd()*56-28;
    if(Math.hypot(x-15,z-14)<10||Math.abs(x)<2||Math.hypot(x+6,z-9)<5.3)continue;
    const y=elevation(x,z,zone),a=tau*rnd(),h=.18+rnd()*.46;
    stones(x,y-.04,z,h*.57,h*.32,h*.75,a);
    if(i%4===0)continue;
    for(let j=0;j<5;j++){
      const u=a+1.257*j;
      grass(x+.18*Math.cos(u),y+h*.37,z-.18*Math.sin(u),.075,h,.042,u,-.52);
    }
    if(i%3===0)pods(x,y+h*.83,z,.075,.12,.075);
  }
  const spires=instances(new T.CylinderGeometry(.72,1,1,6),solid(b.soil),160);
  const trim=instances(new T.CylinderGeometry(1,1,1,8),lit(b.glow),160);
  for(let i=0;i<[22,10,38,14,15,7,36][regional.terrain];i++){
    const a=i*2.4,r=34+rnd()*13,x=r*Math.cos(a),z=r*Math.sin(a);
    const h=3+13*rnd(),w=.5+1.25*rnd(),y=elevation(x,z,zone);
    spires(x,y+h*.4,z,w,h,w,a);
    for(let j=0;j<3;j++)trim(x,y+h*(.72+j*.06),z,w*.83,.09,w*.83,a);
  }
  // Drifting shelves with hanging roots and mineral veins above the skyline.
  const islands=new T.Group();group.add(islands);
  const basalt=solid(b.ridge),canopy=solid(b.leaf),vein=lit(b.glow);
  const shelf=new T.CylinderGeometry(3.4,.32,5,7),crown=new T.CylinderGeometry(3.1,3.48,.56,7);
  const tendril=new T.CylinderGeometry(.07,.025,1,5);
  for(let j=0;j<[2,1,0,4,1,0,0][regional.terrain];j++){
    const island=new T.Group(),s=.57+rnd()*.75;
    island.scale.setScalar(s);
    island.position.set((j%2?1:-1)*(11+j*3),10+j*2,-16-j*4);
    island.add(new T.Mesh(shelf,basalt));
    const top=new T.Mesh(crown,canopy);top.position.y=2.73;island.add(top);
    for(let k=0;k<5;k++){
      const strand=new T.Mesh(tendril,vein);strand.scale.y=2+rnd()*6;
      strand.position.set(Math.cos(k*1.26)*2.95,1-strand.scale.y/2,Math.sin(k*1.26)*2.95);
      island.add(strand);
    }
    islands.add(island);
  }
  const sculpture=new T.Group();sculpture.position.set(0,13,-22);group.add(sculpture);
  function add(geometry,x,y,z){
    const piece=new T.Mesh(geometry,lit(b.glow));piece.position.set(x,y,z);sculpture.add(piece);return piece;
  }
  const ring=new T.TorusGeometry(2.1,.104,6,44),orb=new T.IcosahedronGeometry(.33);
  switch(b.sector){
    case "SOCIAL_MEDIA":
      for(let i=-8;i<=8;i++)add(new T.BoxGeometry(.27,1,.28),i*.43,0,0);
      break;
    case "BLOCKCHAIN":
      for(let i=-1;i<=1;i++)add(ring,i*2.85,0,0).rotation.y=i?.7:-.7;
      break;
    case "AI":
      for(let j=0;j<3;j++)add(ring,0,0,0).rotation.set(.71,j*Math.PI/3,.45);
      add(orb,0,0,0).scale.setScalar(2);
      break;
    case "GAMING":
      for(let i=0;i<9;i++)for(let j=0;j<5;j++)if([68,254,341,511,170][j]&(1<<i))add(new T.BoxGeometry(.61,.61,.61),(i-4)*.72,(2-j)*.72,0);
      break;
    case "PRIVACY":
      for(let i=0;i<3;i++)add(new T.TorusGeometry(1+i,.09,6,6),0,0,0);
      break;
    case "EDUCATION":
      for(let i=0;i<5;i++)for(const s of [-1,1])add(new T.BoxGeometry(2.6,.09,2.8),s*1.28,i*.35,0).rotation.z=s*.23;
      break;
    case "REWARDS":
      for(let i=0;i<5;i++)add(ring,0,i*.46,0).rotation.x=1.24;
      break;
    case "CREATOR":add(new T.TorusKnotGeometry(2,.16,72,6,2,3),0,0,0);break;
    default:for(let i=0;i<30;i++)add(orb,3*Math.cos(i),i*.17-2.5,3*Math.sin(i));
  }

  const wings=new T.InstancedMesh(new T.ConeGeometry(.4,1,3),solid(b.leaf),36);
  wings.frustumCulled=false;group.add(wings);
  const pollen=new T.BufferGeometry(),coords=[];
  for(let i=0;i<340;i++)coords.push(rnd()*62-31,rnd()*9,rnd()*62-31);
  pollen.setAttribute("position",new T.Float32BufferAttribute(coords,3));
  const motes=new T.Points(pollen,new T.PointsMaterial({color:b.glow,size:.074,transparent:true,opacity:.82}));
  group.add(motes);
  // Ground-level life is visible as soon as the player steps out. Additional
  // pockets use the same batched meshes beside the outer habitat landmarks.
  const pockets=[{x:3,z:5},{x:-8,z:1},...regions];
  const flecks=new T.InstancedMesh(new T.OctahedronGeometry(.145,0),lit(b.glow),pockets.length*11);
  flecks.frustumCulled=false;group.add(flecks);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const visitMicrohabitats=microhabitats(group,b,zone,regional,pockets,reduced);
  let t=b.index;
  return (dt,{storm,shelter,day},cam)=>{
    clock.value=t;wind.value=reduced.matches?0:.7+storm*1.65;
    motes.material.opacity=.18+.72*(1-day);
    wings.count=2*Math.round([8,16,8,15,4,4,2][regional.terrain]*(1-shelter));
    t+=dt*(reduced.matches?.15:1);
    islands.position.y=1.4*Math.sin(t*.32);
    islands.rotation.y=.17*Math.sin(t*.09);
    sculpture.position.y=13+Math.sin(t*.67);
    sculpture.rotation.y=.46*Math.sin(t*.45);
    if(b.sector==="SOCIAL_MEDIA")sculpture.children.forEach((bar,i)=>bar.scale.y=1+4*Math.abs(Math.sin(t*2+i*.6)));
    motes.position.y=Math.sin(t)*.68;motes.rotation.y=t*.027;
    for(let i=0;i<18;i++){
      const a=t*.19+i*.115+Math.floor(i/6)*2,r=18+i%4*2;
      for(let j=0;j<2;j++){
        const s=j?1:-1,flap=Math.sin(t*6+i)*.55;
        tmp.position.set(r*Math.cos(a)+s*.42*Math.cos(a),8+i%5+Math.sin(2*a),r*Math.sin(a)+s*.42*Math.sin(a));
        tmp.rotation.set(0,-a,s*(Math.PI/2+flap));tmp.scale.set(.4,1,.86);tmp.updateMatrix();
        wings.setMatrixAt(i*2+j,tmp.matrix);
      }
    }
    wings.instanceMatrix.needsUpdate=true;
    let count=0;
    for(const [k,p] of pockets.entries()){
      if(Math.hypot(cam.position.x-p.x,cam.position.z-p.z)>42)continue;
      for(let i=0;i<11;i++){
        if(shelter>.7&&i%2)continue;
        const a=t*(.56+.026*i)+i*2.399+k*.71,r=(k<2?1.7:3.6)+(i%5)*.51;
        const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*(r*.79);
        const lift=.72+.16*i+.29*Math.sin(t*1.93+i);
        tmp.position.set(x,elevation(x,z,zone)+lift,z);
        tmp.rotation.set(0,a,-.36);
        tmp.scale.set(.76,.56+.32*Math.sin(t*5.4+i)**2,1.35);
        tmp.updateMatrix();flecks.setMatrixAt(count++,tmp.matrix);
      }
    }
    flecks.count=count;flecks.instanceMatrix.needsUpdate=true;
    visitMicrohabitats(t,shelter,day,cam);
  };
}

// Small, distinct scenes tucked off the main flight/survey paths: layered
// mushrooms, tide reeds, sandstone fossils, crystal flowers, bloom fans,
// snow glass, and warm vent chimneys. All static detail shares three draw calls.
function microhabitats(group,b,zone,regional,pockets,reduced){
  const family=regional.terrain;
  const morph=[
    {shell:0xac6139,mark:0xffda85,speed:.58,span:.35,lift:.03}, // lantern beetle
    {shell:0x59b7c7,mark:0xc9fcf5,speed:.62,span:.89,lift:.82}, // tide ray
    {shell:0xc97b44,mark:0xffdcab,speed:.72,span:.18,lift:.02}, // dune lizard
    {shell:0xec9ddd,mark:0xc4f1fc,speed:.68,span:.76,lift:1.03}, // garden butterfly
    {shell:0xed7ca4,mark:0xffd18e,speed:.50,span:.34,lift:.09}, // bloom hopper
    {shell:0x8cafdd,mark:0xf2fdff,speed:.41,span:.57,lift:.02}, // frost crab
    {shell:0xd89757,mark:0xffe09d,speed:.65,span:1.04,lift:1.08}, // vent glider
  ][family];
  const decor=new T.Group();decor.name="biome-microhabitats";group.add(decor);
  const tau=Math.PI*2,tmp=new T.Object3D();
  let seed=regional.hash^0x6e8aff13;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colors=(color,emissive=0)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:.19,roughness:.83,flatShading:true});
  function batch(geo,mat,max,name){
    const obj=new T.InstancedMesh(geo,mat,max);obj.count=0;obj.name=name;decor.add(obj);
    return obj;
  }
  function place(obj,x,y,z,w,h,d,yaw=0,tilt=0,pitch=0){
    tmp.position.set(x,y,z);tmp.rotation.set(pitch,yaw,tilt,"YXZ");tmp.scale.set(w,h,d);tmp.updateMatrix();
    obj.setMatrixAt(obj.count++,tmp.matrix);
  }
  const stalk=batch(new T.CylinderGeometry(.55,1,1,7),colors(b.ridge),252,"habitat-stalks");
  const cap=batch(new T.SphereGeometry(1,8,5),colors(b.leaf),420,"habitat-canopies");
  const seeds=batch(new T.OctahedronGeometry(1,0),colors(b.glow,b.glow),252,"habitat-accents");
  // Offset scenery from sight-lines at cave, website and habitat beacons.
  const beds=[{x:7.6,z:3.1},{x:-10.8,z:-2},...pockets.slice(2).map(({x,z},i)=>({x:x+[7,-8,8][i],z:z+[-7,8,8][i]}))];
  for(const [k,bed] of beds.entries()){
    for(let i=0;i<(k<2?13:18);i++){
      const a=i*2.39996+rand()*.4,r=.45+Math.sqrt(i)*.94+rand()*.52;
      const x=bed.x+Math.cos(a)*r,z=bed.z+Math.sin(a)*r*.77;
      const y=elevation(x,z,zone),s=.42+rand()*.78;
      switch(family){
        case 0: {
          const h=s*(i%4===0?2.2:1.22);
          place(stalk,x,y+h*.46,z,s*.13,h,s*.13,a,.13);
          place(cap,x+.045*s,y+h,z,s*.64,s*.24,s*.68,a,.13);
          place(seeds,x,y+h-.17*s,z,s*.45,s*.10,s*.48,a);
          break;
        }
        case 1:
          place(cap,x,y+.12*s,z,s*.73,s*.12,s*.44,a);
          for(let j=0;j<3;j++){
            const u=a+j*2.1,t=s*(1.2+j*.41),dx=Math.sin(u)*s*.25,dz=Math.cos(u)*s*.25;
            place(stalk,x+dx,y+t*.47,z+dz,s*.056,t,s*.056,u,.24);
            place(seeds,x+dx-Math.cos(u)*.11*t,y+t*.91,z+dz+Math.sin(u)*.11*t,.089*s,.21*s,.079*s,u,.27);
          }
          break;
        case 2:
          place(stalk,x,y+s*.38,z,s*.51,s*.98,s*.43,a,.18);
          place(cap,x,y+s*.69,z,s*.55,s*.15,s*.48,a);
          if(i%3===0)for(let j=0;j<4;j++)place(seeds,x+(j-1.5)*s*.19,y+s*.79,z,s*.093,s*.18,s*.077,a,.3+j*.12);
          break;
        case 3: {
          const h=s*(1.36+rand()*.7);
          place(stalk,x,y+h*.42,z,s*.089,h,s*.085,a,.14);
          for(let j=0;j<5;j++){
            const u=a+j*tau/5;
            place(cap,x+Math.cos(u)*s*.32,y+h*.85,z+Math.sin(u)*s*.32,s*.34,s*.11,s*.23,-u,.30);
          }
          place(seeds,x,y+h,z,s*.23,s*.18,s*.24,a);
          break;
        }
        case 4:
          place(cap,x,y+s*.16,z,s*.61,s*.24,s*.54,a);
          for(let j=-1;j<=1;j++){
            place(stalk,x+j*s*.19,y+s*.41,z,s*.10,s*.86,s*.10,a,j*.52);
            place(seeds,x+j*s*.38,y+s*(.70+.22*(1-Math.abs(j))),z,s*.19,s*.30,s*.17,a,j*.55);
          }
          break;
        case 5:
          place(cap,x,y+.12*s,z,s*.72,s*.15,s*.61,a);
          for(let j=-1;j<=1;j++)place(seeds,x+j*s*.19,y+s*(j?.35:.65),z,s*.19,s*(j?.53:.8),s*.16,a,j*.47);
          break;
        default: {
          const h=s*(1.65+rand());
          place(stalk,x,y+h*.47,z,s*.34,h,s*.35,a,.18);
          place(cap,x,y+h*.92,z,s*.42,s*.13,s*.44,a,.1);
          place(seeds,x,y+h*.87,z,s*.30,s*.28,s*.29,a);
        }
      }
    }
  }

  const critterNodes=[
    batch(new T.SphereGeometry(1,8,5),colors(morph.shell),32,"small-wildlife-bodies"),
    batch(new T.SphereGeometry(1,6,4),colors(morph.mark,morph.mark),64,"small-wildlife-wings"),
    batch(new T.SphereGeometry(1,6,4),colors(b.ridge),100,"small-wildlife-feet"),
  ];
  for(const obj of critterNodes)obj.frustumCulled=false;
  const isFlight=family===1||family===3||family===6;
  return (time,shelter,day,cam)=>{
    for(const obj of critterNodes)obj.count=0;
    const [center,wings,ends]=critterNodes;
    for(const [k,{x:cx,z:cz}] of beds.entries()){
      if(Math.hypot(cam.position.x-cx,cam.position.z-cz)>34)continue;
      for(let i=0;i<4;i++){
        if(shelter>.7&&i>1)continue;
        const a=time*morph.speed+i*1.94+k*1.48,arc=1.6+i*.39;
        const sx=Math.sin(a),cz0=Math.cos(a);
        let x=cx+sx*arc,z=cz+cz0*arc*.73;
        const near=Math.hypot(x-cam.position.x,z-cam.position.z);
        if(near>0&&near<3.15&&!reduced.matches){
          const shy=1-near/3.15;
          x+=(x-cam.position.x)/near*shy*.8;z+=(z-cam.position.z)/near*shy*.8;
        }
        const gait=Math.sin(time*(family===4?4.8:6.7)+i*1.8);
        const skitter=family===4?Math.max(0,gait)**3*.49:0;
        const flap=isFlight?gait*(reduced.matches?.22:.57):0;
        const y=elevation(x,z,zone)+.2+morph.lift+skitter+(isFlight?.24*Math.sin(a*2)*(1-.45*day):0);
        const size=.43+i*.07,yaw=Math.atan2(sx*.73,cz0),turn=Math.cos(yaw),side=Math.sin(yaw);
        place(center,x,y,z,size*(family===5?.56:.37),size*(family===1?.17:.28),size*(family===2?.83:.57),yaw);
        for(const sign of [-1,1]){
          const offset=size*morph.span*.48*sign;
          place(wings,x+turn*offset,y+.09+Math.abs(offset)*flap,z-side*offset,
            size*morph.span,size*(isFlight?.075:.14),size*(family===3?.48:.36),yaw,sign*flap);
          if(!isFlight){
            const walk=gait*.14*sign;
            for(const j of [-1,1]){
              const dx=sign*size*.36,dz=j*size*.25+walk;
              place(ends,x+dx*turn+dz*side,y-.11+Math.abs(walk)*.32,z-dx*side+dz*turn,size*.29,size*.094,size*.13,yaw,sign*.38);
            }
          }
        }
        if(family===2||family===6)place(ends,x-size*.63*side,y-.035,z-size*.63*turn,size*.102,size*.10,size*.48,yaw);
      }
    }
    for(const obj of critterNodes)obj.instanceMatrix.needsUpdate=true;
  };
}
