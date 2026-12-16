import * as T from "three";
import {elevation} from "./field-guide.js";

// Populate the valley with a small number of batched meshes. Each site uses
// its own seeded stream so returning to a world restores the same landscape.
export function ecology(group,b,rnd){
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
    const y=elevation(x,z),a=tau*rnd(),h=.18+rnd()*.46;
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
  for(let i=0;i<48;i++){
    const a=i*2.4,r=34+rnd()*13,x=r*Math.cos(a),z=r*Math.sin(a);
    const h=3+13*rnd(),w=.5+1.25*rnd(),y=elevation(x,z);
    spires(x,y+h*.4,z,w,h,w,a);
    for(let j=0;j<3;j++)trim(x,y+h*(.72+j*.06),z,w*.83,.09,w*.83,a);
  }
  // Drifting shelves with hanging roots and mineral veins above the skyline.
  const islands=new T.Group();group.add(islands);
  const basalt=solid(b.ridge),canopy=solid(b.leaf),vein=lit(b.glow);
  const shelf=new T.CylinderGeometry(3.4,.32,5,7),crown=new T.CylinderGeometry(3.1,3.48,.56,7);
  const tendril=new T.CylinderGeometry(.07,.025,1,5);
  for(let j=0;j<5;j++){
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
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let t=b.index;
  return (dt,{storm,shelter,day})=>{
    clock.value=t;wind.value=reduced.matches?0:.7+storm*1.65;
    motes.material.opacity=.18+.72*(1-day);
    wings.count=2*Math.round(18*(1-shelter));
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
  };
}
