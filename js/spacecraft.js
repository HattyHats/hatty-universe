import * as T from "three";

export const frames = ["Kestrel","Manta","Nomad","Aurora","Atlas"];
export const paints = ["#44dcff","#a78bfa","#ff754d","#54edbd","#ffc451","#fb79c6","#effbff"];
export const jets = ["#71eaff","#fe9c56","#cf8aff","#ffce42"];
export const finishes = ["Alloy silver","Graphite","Ivory ceramic","Deep-water blue"];
export const fittings = ["Clean hull","Survey array","Cargo pack","Signal mast"];
export function design(value) {
  const index = (k, options) => Number.isInteger(value?.[k]) && options[value[k]] ? value[k] : 0;
  return { frame:index("frame",frames), paint:index("paint",paints), jet:index("jet",jets), finish:index("finish",finishes), fitting:index("fitting",fittings) };
}
export function makeShip(value) {
  const {frame,paint,jet,finish,fitting}=design(value);
  const ship=new T.Group();
  // Bake the static airframe into one draw per finish, including mirrored panels.
  const batches=new Map();
  const metal=(color,roughness=.42)=>new T.MeshStandardMaterial({color,roughness,metalness:.37,emissive:color,emissiveIntensity:.085});
  const alloy=metal([0x879ab1,0x47526b,0xa28e72,0x326da0][finish]);
  const ceramic=metal([0xe2edf5,0x737986,0xffedde,0x82b9d7][finish]),dark=metal(0x182637),steel=metal(0x394d64);
  const trim=metal(paints[paint]);trim.emissiveIntensity=.28;
  const glass=new T.MeshStandardMaterial({color:0x0b2943,emissive:0x063353,metalness:.52,roughness:.12});
  const light=color=>new T.MeshBasicMaterial({color});
  const glow=light(jets[jet]),white=light(0xedffff);
  function add(g,m,x,y,z,rx=0,ry=0,rz=0){
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const flat=g.index?g.toNonIndexed():g;
    if(!batches.has(m))batches.set(m,{position:[],normal:[]});
    const batch=batches.get(m);
    for(const k of ["position","normal"])batch[k].push(...flat.attributes[k].array);
    g.dispose();if(flat!==g)flat.dispose();
  }
  const box=(w,h,d,...args)=>add(new T.BoxGeometry(w,h,d),...args);
  const barrel=(a,b,len,m,x,z,y=0)=>add(new T.CylinderGeometry(a,b,len,16),m,x,y,z,-Math.PI/2);
  const hoop=(r,w,m,x,z)=>add(new T.TorusGeometry(r,w,6,28),m,x,0,z);
  function plate(points,depth,m,side,y,bank=0){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(side*x,z)));
    const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:.009,bevelSize:.009,bevelSegments:1});
    add(g,m,0,y,0,Math.PI/2,0,side*bank);
  }
  // Faceted loft from nose to engine collar. Each station defines z, beam and height.
  const sections=[[-2.48,.045,.04],[-1.75,.24,.145],[-.8,.455,.287],[.04,.61,.38],[1.06,.54,.34],[1.39,.36,.305]];
  const points=[];
  for(const [z,w,h] of sections)for(let i=0;i<10;i++){
    const a=i*Math.PI/5;points.push(w*Math.cos(a),h*Math.sin(a),z);
  }
  const body=new T.BufferGeometry(),indices=[];
  for(let j=0;j<50;j++){const k=j%10===9?j-9:j+1;indices.push(j,k,j+10,k,k+10,j+10);}
  body.setAttribute("position",new T.Float32BufferAttribute(points,3));body.setIndex(indices);
  const skin=body.toNonIndexed();skin.computeVertexNormals();add(skin,alloy,0,0,0);body.dispose();
  barrel(.025,.065,.17,dark,0,-2.415);
  add(new T.SphereGeometry(1,24,16).scale(.365,.306,.926),dark,0,.235,-.72,-.116);
  add(new T.SphereGeometry(1,26,14).scale(.324,.291,.84),glass,0,.271,-.74,-.116);
  for(const [z,r,y] of [[-.34,.295,.304],[-1.12,.295,.218]]){
    add(new T.TorusGeometry(r,.017,5,24,Math.PI),steel,0,y,z,-.12);
  }
  // The spine follows the curve of the canopy rather than bridging it.
  const spine=new T.CatmullRomCurve3(Array.from({length:14},(_,i)=>{
    const a=(i/13-.5)*Math.PI;
    return new T.Vector3(0,.271+.292*Math.cos(a)+.098*Math.sin(a),-.74+.834*Math.sin(a));
  }));
  add(new T.TubeGeometry(spine,20,.012,6,false),steel,0,0,0);
  const span=[2.03,2.39,1.7,2.35,2.18][frame],sweep=[1.02,.27,.81,1.32,.56][frame],pod=[.91,1.11,.84,.81,1][frame];
  for(const s of [-1,1]){
    const bank=frame===1?.067:-.056;
    plate([[.25,-1.34],[span,sweep-.38],[span,sweep+.29],[.27,1.26]],.127,steel,s,.065,bank);
    plate([[.34,-1.16],[span-.04,sweep-.32],[span-.08,sweep+.105],[.37,.93]],.052,ceramic,s,.123,bank);
    plate([[.37,-1.17],[span-.08,sweep-.32],[span-.08,sweep-.17],[.37,-.9]],.02,trim,s,.151,bank);
    plate([[pod+.22,.55],[span-.13,sweep+.03],[span-.15,sweep+.16],[pod+.22,.8]],.025,alloy,s,.15,bank);
    const tip=s*span,x=s*pod;
    barrel(.03,.079,.92,steel,tip,sweep,span*bank);
    box(.06,.048,.23,light(s<0?0xff4739:0x35ffbd),tip,span*bank+.055,sweep+.18);
    barrel(.19,.29,1.67,dark,x,.22);
    barrel(.21,.255,1.15,ceramic,x,.05);
    barrel(.18,.215,.24,steel,x,-.63);
    barrel(.156,.156,.025,dark,x,-.76);
    hoop(.174,.015,alloy,x,-.769);
    hoop(.093,.009,trim,x,-.775);
    barrel(.062,.083,.092,steel,x,-.792);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(.064,.013,.011,steel,x+.124*Math.cos(a),.124*Math.sin(a),-.779,0,0,a+.3);
    }
    // Wing access panels and parallel identification bars.
    for(let j=0;j<3;j++){
      const u=span-.32-j*.085, z=sweep-.005-j*.041;
      box(.041,.013,.205,steel,s*u,.142+bank*u,z,0,0,s*bank);
    }
    barrel(.27,.28,.16,trim,x,.61);
    box(.115,.032,1.03,trim,x,.23,.1,-.044);
    for(let j=0;j<5;j++)box(.13,.032,.037,dark,x,.256,-.32+j*.09,-.055);
    for(let j=0;j<6;j++)box(.18,.035,.043,steel,s*.37,.307,.27+j*.1,.08,0,-s*.38);
    // Canted vertical stabilizers and inset marking.
    for(const [m,offset,h] of [[alloy,0,.81],[trim,.026,.71]]){
      const shape=new T.Shape([new T.Vector2(.14,.12),new T.Vector2(h,1.02),new T.Vector2(h,1.34),new T.Vector2(.14,1.09)]);
      const g=new T.ExtrudeGeometry(shape,{depth:.048,bevelEnabled:false});
      g.rotateX(Math.PI/2).rotateZ(Math.PI/2);
      add(g,m,x+s*offset-.024,0,0,0,0,-s*.38);
    }
    if(frame===3){
      plate([[.25,-1.75],[1.55,-1.26],[1.2,-.91],[.24,-.75]],.09,trim,s,.06,.16);
      plate([[1.73,.66],[2.38,.49],[2.33,1.58],[1.86,1.22]],.095,alloy,s,.15,.18);
      barrel(.08,.12,1.85,glow,s*1.97,.59,.22);
    }
    if(frame===4){
      const bay=s*1.68;
      box(.68,.71,2.12,dark,bay,0,.26);
      for(let i=0;i<5;i++)box(.78,.79,.32,i%2?trim:ceramic,bay,0,i*.395-.54);
      box(.57,.11,.06,glow,bay,.14,1.34);
    }
    if(frame===2){
      const tank=s*1.32;
      barrel(.19,.26,1.52,alloy,tank,.54);
      barrel(.063,.192,.36,steel,tank,-.4);
      barrel(.26,.173,.24,steel,tank,1.42);
      hoop(.192,.018,trim,tank,-.22);
      hoop(.249,.021,dark,tank,1.18);
      hoop(.23,.019,trim,tank,1.38);
      barrel(.162,.162,.04,dark,tank,1.55);
      hoop(.113,.014,glow,tank,1.575);
      barrel(.062,.062,.026,steel,tank,1.58);
      box(.104,.022,1.02,ceramic,tank,.225,.49,-.046);
    }
  }
  // Optional civilian fittings alter silhouette, not speed, cargo limits or combat.
  if(fitting===1){
    box(.42,.10,.39,steel,0,.342,.69);
    add(new T.CylinderGeometry(.075,.11,.20,8),alloy,0,.46,.68);
    add(new T.SphereGeometry(.25,12,8,0,Math.PI*2,0,Math.PI*.59).scale(1,.28,1),ceramic,0,.60,.68,.28,0,.32);
    add(new T.SphereGeometry(.06,8,6),trim,.012,.66,.71);
  }else if(fitting===2){
    for(const s of [-1,1]){
      const x=s*.30;
      box(.31,.28,.85,dark,x,.34,.64);
      box(.30,.14,.82,ceramic,x,.529,.64);
      for(const z of [.34,.89])box(.324,.079,.09,trim,x,.589,z);
      box(.09,.027,.18,white,x,.611,.58);
    }
  }else if(fitting===3){
    box(.24,.105,.26,steel,0,.362,.72);
    add(new T.CylinderGeometry(.024,.054,.65,8),ceramic,0,.737,.72,-.17);
    add(new T.OctahedronGeometry(.088),trim,0,1.04,.666);
    add(new T.TorusGeometry(.16,.012,5,18),glow,0,.95,.682,Math.PI/2-.17);
  }
  ship.userData.plumes=[];
  const exhaust=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(jets[jet])}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:"varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform vec3 tint;varying vec2 p;void main(){float a=pow(1.-p.y,2.);gl_FragColor=vec4(tint+vec3(.5)*a,a*.69);}"});
  for(const s of [-1,0,1]){
    const x=s*pod,r=s?.246:.33,z=s?1.36:1.62;
    barrel(r*1.19,r,.47,steel,x,z-.235);
    for(let j=0;j<4;j++)hoop(r*(1.14-j*.04),.021,j===2?glow:dark,x,z-.36+j*.085);
    barrel(r,r,.09,dark,x,z);
    hoop(r*.89,.025,alloy,x,z+.05);hoop(r*.68,.025,glow,x,z+.056);
    barrel(r*.52,r*.52,.035,white,x,z+.05);
    const plume=new T.Mesh(new T.CylinderGeometry(.013,r*.76,.82,20,1,true).rotateX(Math.PI/2).translate(0,0,.41),exhaust);
    plume.position.set(x,0,z+.065);ship.add(plume);ship.userData.plumes.push(plume);
  }
  for(const [mat,batch] of batches){
    const geometry=new T.BufferGeometry();
    for(const k of ["position","normal"])geometry.setAttribute(k,new T.Float32BufferAttribute(batch[k],3));
    ship.add(new T.Mesh(geometry,mat));
  }
  return ship;
}
export function disposeShip(ship) {
  ship.removeFromParent();
  const materials=new Set();
  ship.traverse(m=>{ if(m.geometry) m.geometry.dispose(); if(m.material) materials.add(m.material); });
  materials.forEach(m=>m.dispose());
}
