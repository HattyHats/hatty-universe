import * as T from "three";

// A static maintenance bay: repeated ribs and lights are batched by material.
export function buildHangar() {
  const scene=new T.Scene();
  scene.background=new T.Color(0x07101e);
  scene.fog=new T.FogExp2(0x091525,.025);
  scene.add(new T.HemisphereLight(0xd4f1ff,0x596792,2.05));
  for(const [color,intensity,x,y,z] of [[0xe8f6ff,2.8,2,6,-4],[0x83bfff,2.4,-5,2,2],[0xffc080,1.6,5,3,6]]){
    const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);
  }
  const metal=(color)=>new T.MeshStandardMaterial({color,roughness:.64,metalness:.32});
  const dark=metal(0x152239),panel=metal(0x233956),steel=metal(0x42617a),rubber=metal(0x0b1627);
  const glow=c=>new T.MeshBasicMaterial({color:c});
  const blue=glow(0x7ee8ff),gold=glow(0xffc475),white=glow(0xf0f8ff);
  const cube=new T.BoxGeometry(), groups=new Map(), dummy=new T.Object3D();
  const box=(mat,x,y,z,w,h,d,rz=0)=>{
    if(!groups.has(mat))groups.set(mat,[]);
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,rz);dummy.updateMatrix();
    groups.get(mat).push(dummy.matrix.clone());
  };
  const floor=new T.Mesh(new T.CylinderGeometry(3.9,4.1,.41,32),steel);
  floor.position.y=-1.26;scene.add(floor);
  const pad=new T.Mesh(new T.CylinderGeometry(3.63,3.63,.04,32),rubber);
  pad.position.y=-1.035;scene.add(pad);
  for(const radius of [2.88,3.72]){
    const ring=new T.Mesh(new T.TorusGeometry(radius,.025,5,64),radius>3?blue:steel);
    ring.rotation.x=-Math.PI/2;ring.position.y=-.998;scene.add(ring);
  }
  box(dark,0,-1.54,0,50,.36,50);
  for(let i=-5;i<=5;i++){
    for(let j=-5;j<=5;j++){
      if(Math.hypot(i,j)<2.0)continue;
      box((i+j)%2?dark:panel,i*2.5,-1.344,j*2.5,2.44,.032,2.44);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const z=(i-3)*3.7;
      box(dark,side*7.57,2.04,z,1.1,6.99,.69);
      box(steel,side*7.28,1.85,z-.2,.33,6.5,.95,side*.09);
      box(blue,side*7.09,1.82,z-.49,.09,3.8,.1,side*.09);
      box(steel,0,5.52,z,15.3,.41,.78);
      box(white,0,5.28,z,7.7,.04,.14);
      box(steel,side*7.3,-.89,z,.63,.78,2.56);
      for(let n=0;n<3;n++)box(n===1?gold:blue,side*6.97,-.73,z-.64+n*.33,.03,.045,.14);
    }
    for(let i=0;i<10;i++){
      const a=i*.24, x=side*3.36*Math.cos(a),z=3.36*Math.sin(a);
      box(i%3?steel:gold,x,-.999,z,.21,.02,.14);
    }
    box(steel,side*5.05,-.18,1.6,1.35,2.25,2.24);
    box(dark,side*5.05,1.04,1.6,1.45,.19,2.37);
    for(let j=0;j<5;j++)box(j===3?white:blue,side*5.05,1.14,.8+j*.36,.72,.027,.07);
    for(let i=0;i<11;i++)box(i%2?gold:rubber,side*4.62,-1.327,-5+i*.85,.15,.02,.74);
  }
  for(let i=-5;i<=5;i++){
    const x=i*1.31;
    box(panel,x,2.81,11.6,1.23,8.2,.42);
    box(dark,x,2.3,11.3,1.16,5.54,.2);
    box(i%2?white:blue,x,4.7,11.13,.57,.096,.06);
  }
  for(const [mat,matrices] of groups){
    const mesh=new T.InstancedMesh(cube,mat,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);
  }
  return scene;
}
