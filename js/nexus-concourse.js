import * as T from "three";

const navy=0x101b31, slate=0x2a4566, steel=0x4b6584, gold=0xffc06b, aqua=0x63e7ff, ink=0x0a1629;
const TAU=Math.PI*2;
const matrixObject=new T.Object3D();

function surface(color,metalness=.28){
  return new T.MeshStandardMaterial({color,metalness,roughness:.61});
}
function light(color){
  return new T.MeshBasicMaterial({color});
}

function sign(root,x,y,z,w,h,eyebrow,title,subtitle,tint){
  const canvas=document.createElement("canvas");
  canvas.width=768;canvas.height=256;
  const c=canvas.getContext("2d");
  const shade=c.createLinearGradient(0,0,768,256);
  shade.addColorStop(0,"#182e49");shade.addColorStop(1,"#0b1329");
  c.fillStyle=shade;c.fillRect(0,0,768,256);
  c.lineWidth=3;c.strokeStyle=tint;c.strokeRect(8,8,752,240);
  c.globalAlpha=.16;
  for(let i=24;i<750;i+=32){c.fillStyle=tint;c.fillRect(i,225,18,4);}
  c.globalAlpha=1;
  c.fillStyle=tint;c.font="700 28px monospace";c.fillText(eyebrow,30,56);
  c.fillStyle="#f0f7ff";c.font="bold 72px sans-serif";c.fillText(title,29,145,708);
  c.fillStyle="#c3d7ed";c.font="500 27px sans-serif";c.fillText(subtitle,31,195,704);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}));
  face.position.set(x,y,z);root.add(face);
}

export function nexusConcourse(scene){
  const root=new T.Group();root.name="Nexus arrivals concourse";root.visible=false;scene.add(root);
  const unit=new T.BoxGeometry(), drum=new T.CylinderGeometry(1,1,1,32);
  const collections=new Map();
  const dark=surface(navy), panel=surface(slate), rail=surface(steel), rubber=surface(ink,.05);
  const teal=light(aqua), amber=light(gold), azure=light(0x337ccb), pearl=light(0xe6faff);
  const pulse=new T.MeshBasicMaterial({color:aqua,transparent:true,opacity:.17,blending:T.AdditiveBlending,depthWrite:false});
  function part(geometry,material,x,y,z,sx,sy,sz,ry=0,rz=0){
    if(!collections.has(geometry))collections.set(geometry,new Map());
    const batches=collections.get(geometry);
    if(!batches.has(material))batches.set(material,[]);
    matrixObject.position.set(x,y,z);matrixObject.scale.set(sx,sy,sz);matrixObject.rotation.set(0,ry,rz);
    matrixObject.updateMatrix();
    batches.get(material).push(matrixObject.matrix.clone());
  }
  const box=(...args)=>part(unit,...args);
  const disk=(...args)=>part(drum,...args);

  // Open paths and floor inlays: blue to departures, gold around the relay, white to the observation deck.
  disk(dark,0,-.41,0,37,.8,37);
  disk(panel,0,-.024,0,5.3,.04,5.3);
  disk(rubber,0,.009,0,3.58,.026,3.58);
  disk(azure,0,.026,0,2.73,.016,2.73);
  disk(dark,0,.038,0,2.42,.017,2.42);
  const relayRing=new T.TorusGeometry(4.64,.057,5,64);
  const ring=new T.Mesh(relayRing,amber);ring.rotation.x=-Math.PI/2;ring.position.y=.035;root.add(ring);
  for(let i=0;i<20;i++){
    const a=i*TAU/20,x=Math.sin(a)*4.25,z=Math.cos(a)*4.25;
    box(i%5===0?amber:rail,x,.034,z,.32,.026,.09,a);
  }
  for(const side of [-1,1]){
    const x=side*2.84;
    box(panel,x,-.008,13,.85,.025,14);
    for(let j=0;j<11;j++)box(j%5===0?pearl:teal,x,.019,6+j*1.23,.27,.027,.61);
    for(let j=0;j<10;j++)box(j%4===0?amber:rail,side*(5.7+j*1.6),.023,0,.53,.028,.24);
    for(let j=0;j<7;j++)box(azure,side*3.6,.019,-5-j*2.8,.25,.032,1.64);
  }
  // Deck panels rather than a bare construction grid.
  for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++){
    const x=i*5.2,z=j*5.2;
    if(Math.hypot(x,z)>32||Math.hypot(x,z)<4.4||Math.abs(x)<4.7)continue;
    box((i+j)%2===0?panel:rubber,x,-.005,z,4.98,.024,4.96);
    box(rail,x-2.4,.021,z+2.39,.2,.021,.1);
  }

  // Three lightweight gantries open onto a full-width orbital panorama.
  for(let bay=0;bay<3;bay++){
    const z=-5-bay*9.7, span=7.9+bay*2.75, height=6.65+bay*.63;
    for(const s of [-1,1]){
      const x=s*span;
      disk(dark,x,.22,z,1.33,.44,1.33);
      box(panel,x,height*.5,z,1.15,height,1.35,0,s*.1);
      box(rail,x-s*.54,height*.56,z+.6,.28,height*.66,.24,0,s*.1);
      box(s<0?teal:amber,x+s*.12,height*.52,z+.72,.12,height*.58,.17,0,s*.1);
      box(rubber,x,1.43,z+.76,.78,1.16,.15);
      for(let i=0;i<3;i++)box(i===2?pearl:azure,x,1.1+i*.28,z+.853,.52,.09,.04);
    }
    box(dark,0,height,z,span*2+.8,.82,1.45);
    box(rail,0,height+.44,z,span*2+.64,.19,1.42);
    box(teal,0,height-.38,z+.72,span*2,.082,.15);
    for(const s of [-1,1])box(amber,s*(span-1.1),height-.22,z+.75,1.65,.18,.08);
  }
  box(dark,0,6.1,-4.08,7.45,2.67,.39);
  sign(root,0,6.1,-3.86,7.15,2.38,"ORBITAL TERMINAL 01","HATTY’S NEXUS","ARRIVALS  /  STAR RELAY CONCOURSE","#70ebff");
  box(panel,0,7.38,-24.1,9.3,1.77,.21);
  sign(root,0,7.38,-23.96,8.9,1.53,"DECK 01","OBSERVATION","UNIVERSE PANORAMA","#ffe2a0");

  // Recessed docks and equipment flank the route without blocking the relay.
  for(const s of [-1,1]){
    const x=s*11.8;
    box(dark,x,.29,1,5.9,.56,6.3);
    box(rail,x,.585,1,5.48,.07,5.9);
    const bayX=x+s*.9;
    box(panel,bayX,1.9,-.72,3.7,2.94,1.21);
    box(rubber,bayX,2.17,.08,2.98,1.61,.46);
    box(s<0?teal:amber,bayX,2.92,.35,3.08,.1,.09);
    sign(root,bayX,2.25,.356,2.42,.95,s<0?"BAY A":"BAY B",s<0?"TRANSIT":"CARGO",s<0?"DEPARTURE DOCK":"OPERATIONS","#a9f2ff");
    for(let i=0;i<3;i++){
      const shelfZ=1.05+i*1.16;
      box(i%2===0?panel:rubber,x+s*2.1,.99,shelfZ,1.3,.79,.92);
      box(rail,x+s*2.1,1.39,shelfZ,1.32,.1,.94);
      box(i%2===0?amber:teal,x+s*2.1,1.03,shelfZ+.475,.71,.14,.028);
    }
    for(let i=0;i<4;i++){
      const postX=s*(7+i*5.1);
      box(rail,postX,1.19,-29.1,.28,2.38,.3);
      box(azure,postX,2.43,-29.1,.34,.1,.38);
      if(i<3){box(panel,postX+s*2.55,1.59,-29.1,5.12,.11,.18);box(teal,postX+s*2.55,1.62,-29.01,5,.045,.026);}
    }
    for(let i=0;i<5;i++){
      const a=i*.4+.28,xPost=s*31*Math.sin(a),zPost=31*Math.cos(a);
      disk(dark,xPost,.27,zPost,1.19,.54,1.19);
      box(panel,xPost,1.93,zPost,.38,3.4,.35);
      box(teal,xPost,3.72,zPost,.63,.23,.59);
    }
  }

  // A striped world and its rings beyond the view deck, with a small distant shuttle.
  const bands=new T.SphereGeometry(25,48,32);
  const attrs=bands.getAttribute("position"),cols=[];
  const cold=new T.Color(0x284c96),high=new T.Color(0x78e2eb),sun=new T.Color(0xf2e4b6),sample=new T.Color();
  for(let i=0;i<attrs.count;i++){
    const y=attrs.getY(i)/25;
    const wave=Math.sin(y*27+Math.sin(attrs.getX(i)*.16)*.5)*.24+Math.sin(y*54)*.1;
    sample.copy(cold).lerp(high,T.MathUtils.clamp(.55+y*.45+wave,0,1)).lerp(sun,Math.max(0,y-.63));
    cols.push(sample.r,sample.g,sample.b);
  }
  bands.setAttribute("color",new T.Float32BufferAttribute(cols,3));
  const world=new T.Mesh(bands,new T.MeshBasicMaterial({vertexColors:true,fog:false}));world.position.set(22,16,-79);root.add(world);
  const rim=new T.Mesh(new T.SphereGeometry(25.45,44,28),new T.MeshBasicMaterial({color:0x4caaff,transparent:true,side:T.BackSide,opacity:.28,depthWrite:false,fog:false}));rim.position.copy(world.position);root.add(rim);
  for(const [inside,outside,opacity] of [[29,31,.29],[32,34.2,.46],[34.6,35.15,.27]]){
    const outer=new T.Mesh(new T.RingGeometry(inside,outside,72),new T.MeshBasicMaterial({color:0xceebff,transparent:true,side:T.DoubleSide,opacity,depthWrite:false,fog:false}));
    outer.position.copy(world.position);outer.rotation.set(1.19,.02,-.53,"ZXY");root.add(outer);
  }
  const farBeacon=new T.Mesh(new T.SphereGeometry(.7,10,6),new T.MeshBasicMaterial({color:0xffe4a5,fog:false}));
  farBeacon.position.set(-29,10,-46);root.add(farBeacon);
  const planetDisk=new T.Mesh(new T.CircleGeometry(5.15,50),pulse);planetDisk.rotation.x=-Math.PI/2;planetDisk.position.y=.067;root.add(planetDisk);

  for(const [geometry,batches] of collections)for(const [material,matrices] of batches){
    const batch=new T.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((m,i)=>batch.setMatrixAt(i,m));
    batch.instanceMatrix.needsUpdate=true;root.add(batch);
  }
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  return (active,t=0)=>{
    root.visible=active;if(!active)return;
    const time=reduced.matches?0:t;
    pulse.opacity=.13+.08*(.5+.5*Math.sin(time*2.3));
    farBeacon.position.set(-29+Math.sin(time*.18)*10,10+Math.sin(time*.3)*2,-46);
  };
}

export function nexusResidents(scene){
  const count=13;
  const material=new T.MeshStandardMaterial({roughness:.48,metalness:.1});
  const glass=new T.MeshStandardMaterial({roughness:.25,metalness:.41,color:0xb8d3f1,emissive:0x152c5d,emissiveIntensity:.53});
  const badge=new T.MeshBasicMaterial({color:0xffffff});
  const oval=new T.SphereGeometry(1,10,7),box=new T.BoxGeometry();
  const shapes=[
    new T.InstancedMesh(oval,material,count*25),
    new T.InstancedMesh(box,material,count*18),
    new T.InstancedMesh(oval,glass,count*3),
    new T.InstancedMesh(box,badge,count*6),
  ];
  for(const m of shapes){m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;scene.add(m);}
  const paint=[
    [0xaac4e0,0x364978,0x87efff],[0xf1945c,0x552c39,0xffe7a1],
    [0x61b7a6,0x254a56,0xa2ffd2],[0xd7bbff,0x4c3767,0xf1c4ff],
    [0xf2e6d0,0x404e54,0xffcf7a],
  ];
  const frame=new T.Object3D(), joint=new T.Object3D(), piece=new T.Object3D(), matrix=new T.Matrix4(), tint=new T.Color();
  const sizes=new Uint16Array(shapes.length);
  let first=true;
  function attach(kind,color,x,y,z,sx,sy,sz,pivot=frame.matrix){
    piece.position.set(x,y,z);piece.scale.set(sx,sy,sz);piece.updateMatrix();
    const mesh=shapes[kind],slot=sizes[kind]++;
    mesh.setMatrixAt(slot,matrix.multiplyMatrices(pivot,piece.matrix));
    if(first)mesh.setColorAt(slot,tint.setHex(color));
  }
  function hinge(rx,x,y,z){
    joint.position.set(x,y,z);joint.rotation.x=rx;joint.updateMatrix();
    joint.matrix.premultiply(frame.matrix);return joint.matrix;
  }
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  return (active,t)=>{
    for(const m of shapes)m.visible=active;
    if(!active)return;
    const still=reduced.matches,now=still?0:t;
    sizes.fill(0);
    for(let i=0;i<count;i++){
      const [suit,web,lit]=paint[i%paint.length],side=i%2?1:-1;
      const ring=6.8+(i%4)*2.65,speed=.86+(i%4)*.09;
      const a=i*2.399+side*(now*speed/ring);
      const fixed=i<3;
      const gait=fixed||still?0:now*4.1+i*1.7, swing=fixed||still?0:Math.sin(gait);
      const x=fixed?[5.1,-6.3,9][i]:Math.sin(a)*ring,z=fixed?[6.6,-1.7,-7][i]:Math.cos(a)*ring;
      frame.position.set(x,Math.abs(swing)*.045,z);
      frame.rotation.set(0,fixed?[-.9,.63,-.65][i]:a+side*Math.PI/2,(fixed||still)?0:.025*Math.cos(gait));
      frame.scale.setScalar(.92+(i%4)*.065);frame.updateMatrix();
      // Technical flightsuit: articulated layers, shoulder patches, equipment packs and distinct helmet trim.
      attach(0,suit,0,1.16,0,.328,.43,.228);
      attach(0,web,0,.818,0,.262,.17,.198);
      attach(1,web,0,1.12,-.234,.43,.48,.22);
      attach(0,suit,0,1.18,-.358,.22,.22,.072);
      attach(1,lit,0,1.17,-.443,.275,.055,.025);
      attach(1,web,0,1.225,.191,.32,.27,.115);
      attach(1,0x9da9b8,0,.93,.174,.465,.075,.14);
      attach(3,gold,0,.934,.252,.105,.05,.018);
      attach(3,lit,.055,1.25,.255,.102,.046,.018);
      attach(0,web,0,1.52,0,.208,.085,.19);
      attach(0,i%3===0?web:0xe5edf3,0,1.722,0,.278,.275,.272);
      attach(2,i%2===0?0x1b375d:0x3b3048,0,1.751,.134,.248,.15,.183);
      attach(3,lit,-.073,1.796,.309,.145,.015,.012);
      attach(0,web,-.269,1.717,.005,.053,.098,.105);
      attach(0,web,.269,1.717,.005,.053,.098,.105);
      if(i%4===0){attach(1,web,.178,1.982,0,.027,.192,.028);attach(3,lit,.178,2.081,0,.049,.046,.05);}
      for(const s of [-1,1]){
        const armPivot=hinge(swing*s*.4,s*.33,1.385,0);
        attach(0,suit,s*.033,-.157,0,.113,.201,.139,armPivot);
        attach(0,web,s*.055,-.392,.03,.089,.172,.097,armPivot);
        attach(0,0xc4d0dc,s*.058,-.538,.058,.073,.084,.074,armPivot);
        attach(3,lit,s*.083,-.15,.129,.07,.048,.018,armPivot);
        const legPivot=hinge(-swing*s*.21,s*.146,.785,0);
        attach(0,web,0,-.239,0,.126,.263,.136,legPivot);
        attach(0,suit,0,-.4,.087,.102,.123,.072,legPivot);
        attach(0,web,0,-.548,-.021,.108,.188,.106,legPivot);
        attach(1,ink,0,-.708,.061,.208,.129,.329,legPivot);
        attach(1,0x8dc1da,0,-.687,.233,.143,.048,.024,legPivot);
      }
    }
    for(let i=0;i<shapes.length;i++){
      shapes[i].count=sizes[i];shapes[i].instanceMatrix.needsUpdate=true;
      if(first)shapes[i].instanceColor.needsUpdate=true;
    }
    first=false;
  };
}
