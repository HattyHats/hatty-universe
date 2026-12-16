import * as T from "three";
export function vaults(cave,b){
  const cube=new T.BoxGeometry(),crystal=new T.OctahedronGeometry(),pillar=new T.CylinderGeometry(.55,.87,1,6);
  const stone=new T.MeshStandardMaterial({color:b.ridge,roughness:.4});
  const gold=new T.MeshBasicMaterial({color:0xffc175}),blue=new T.MeshBasicMaterial({color:0x74ffeb});
  const wings=new T.Group();cave.add(wings);
  function part(g,m,x,y,z,w,h,d){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);wings.add(o);return o;
  }
  const seals=[];
  for(const s of [-1,1]){
    const light=s<0?gold:blue;
    for(const j of [-1,1]){
      part(cube,stone,s*9,3,j*3.6,11,6,1);
      part(cube,light,s*9,.05,j*2.3,12,.08,.08);
      for(let i=0;i<4;i++){
        const x=s*(4+i*3);
        part(pillar,stone,x,2.6,2.91*j,.86,5.2,.86);
        part(cube,light,x,3,2.34*j,.15,3,.15);
      }
    }
    part(cube,stone,s*9,5.5,0,11,1,7);
    for(let i=-5;i<=5;i++){
      const h=2.5+Math.abs(Math.sin(i*4+b.index))*3.2;
      part(s<0?pillar:cube,stone,s*(18+Math.cos(i)),h*.5,i*1.22,1,h,1);
      part(crystal,light,s*(18+Math.cos(i)),h+.3,i*1.22,.18,.55,.18);
    }
    part(pillar,stone,s*15,.52,0,1.15,1.04,1.15);
    const seal=part(s<0?new T.IcosahedronGeometry(.75):new T.TorusKnotGeometry(.53,.12,64,8),light,s*15,2,0,1,1,1);
    seals.push(seal);
    const lamp=new T.PointLight(light.color,35,10);lamp.position.set(s*13,3.5,0);wings.add(lamp);
  }
  return (known,t)=>{
    wings.visible=known;
    for(const seal of seals){seal.rotation.y=t*.7;seal.position.y=2+.19*Math.cos(t);}
  };
}
