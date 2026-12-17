import * as T from "three";

const tau=2*Math.PI;
function rng(seed){return()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);}
const skies=[
  // Direction, shape, main color, secondary color.
  [[.25,.36,1],"ribbon",0xffa847,0xffdca1],
  [[.84,-.32,.83],"filament",0x319e91,0x66f9af],
  [[-.6,.64,.81],"veil",0x6e48eb,0xba91ff],
  [[1,.44,-.60],"spark",0x4e91cd,0xffe7af],
  [[.97,.24,.18],"shadow",0x176795,0x57e3b9],
  [[.14,.08,-1],"ribbon",0xa84e8a,0xffa6cc],
  [[-.93,-.08,.4],"spark",0xbb6156,0xffbe8a],
  [[-.74,-.48,-.90],"filament",0x7f824a,0xe8ca71],
  [[-.86,.49,-.32],"shadow",0x266c89,0x51d4ed],
];
function texture(kind,seed){
  const size=192,c=document.createElement("canvas");c.width=c.height=size;
  const ctx=c.getContext("2d"),data=ctx.createImageData(size,size),rnd=rng(seed);
  const noise=Float32Array.from({length:32*32},rnd);
  const f=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,at=(u,v)=>noise[(v&31)*32+(u&31)];
    return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;};
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size*2-1,v=y/size*2-1;
    const n=f(u*9+14,v*11+15),m=f(u*4+9,v*4+11),r=Math.hypot(u,v);
    const spine=v-.22*Math.sin(u*2.9+seed*.7)-(m-.5)*.23;
    const band=h=>Math.exp(-((spine-h)**2)*(kind==="filament"?48:18));
    let alpha;
    if(kind==="ribbon")alpha=band(.08)*.76+band(-.37)*.29;
    else if(kind==="filament")alpha=band(-.13)*.56+band(.25)*.38;
    else if(kind==="veil")alpha=Math.max(.04,m-.26)*1.36*(.46+band(.07)*.72);
    else if(kind==="spark")alpha=Math.max(0,m-.37)*1.65+band(.1)*.22;
    else alpha=Math.max(0,m-.41)*1.19*(1-band(0)*.62)+band(.31)*.2;
    const i=(y*size+x)*4;
    data.data[i]=data.data[i+1]=data.data[i+2]=255;
    data.data[i+3]=Math.min(255,alpha*(.36+n*.9)*Math.max(0,1-r**2)**1.4*255);
  }
  ctx.putImageData(data,0,0);
  return new T.CanvasTexture(c);
}
export function sectorSkylines(scene){
  const textures=new Map(),root=new T.Group(),near=new T.Group();
  root.name="Sector skylines";scene.add(root,near);
  for(const [i,[axis,kind,primary,secondary]] of skies.entries()){
    if(!textures.has(kind))textures.set(kind,texture(kind,i+3));
    const sprite=overlay(primary,.48,textures.get(kind));
    const heading=new T.Vector3(...axis).normalize();
    const z=kind==="veil"?1150:1280;
    sprite.position.copy(heading).multiplyScalar(z);
    sprite.scale.set(850,580,1);sprite.material.rotation=i*.68-.26;
    root.add(sprite);
    const detail=overlay(secondary,.25,textures.get(kind));
    detail.position.copy(heading).multiplyScalar(z-288).add(new T.Vector3(i%2?-46:61,i%3?-24:66,-19));
    detail.scale.set(425,300,1);detail.material.rotation=i*.68-.42;
    near.add(detail);
  }
  function overlay(color,opacity,map){
    return new T.Sprite(new T.SpriteMaterial({color,opacity,map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
  }
  return fast=>{near.visible=!fast;};
}

const looks={
  "learn-with-hatty":{tint:0xffd48e,shadow:0x365d29,tilt:.42,mode:"lantern"},
  "hattys-news":{tint:0xff9f68,shadow:0x6d2942,tilt:-.31,mode:"dispatch"},
  "token-tokens":{tint:0xffba53,shadow:0x653e2e,tilt:.66,mode:"embers"},
  "hattys-gif-maker":{tint:0xe9a4fb,shadow:0x483061,tilt:-.58,mode:"frames"},
  openfocus:{tint:0xb8fff2,shadow:0x3f3779,tilt:.73,mode:"prisms"},
  "quick-pad":{tint:0xc4e6ff,shadow:0x324e78,tilt:-.3,mode:"ink"},
  "local-cast":{tint:0x80ebff,shadow:0x225984,tilt:.28,mode:"relay"},
};
export const orbitPalette=id=>looks[id]?.tint;
export function websiteWorldVistas(planetById){
  const holders=[],vec=new T.Vector3(),reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const gem=new T.OctahedronGeometry(1,0),cube=new T.BoxGeometry(1,1,1);
  function basic(color,opacity=1){
    return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide,toneMapped:false});
  }
  for(const [i,[id,look]] of Object.entries(looks).entries()){
    const planet=planetById.get(id);if(!planet)continue;
    const radius=planet.userData.radius;
    const holder=new T.Group();holder.name=`Orbital vista · ${id}`;holder.scale.setScalar(radius);
    holder.rotation.z=look.tilt;planet.add(holder);
    const spin=new T.Group(),extras=new T.Group();holder.add(spin,extras);
    const lit=basic(look.tint),dark=basic(look.shadow),trail=basic(look.tint,.25);
    function arc(r,width,from,to,y=0,material=trail){
      const mesh=new T.Mesh(new T.RingGeometry(r,r+width,54,1,from,to),material);
      mesh.rotation.x=-Math.PI/2;mesh.position.y=y;spin.add(mesh);
    }
    function dots(count,kind,parent,useCube=false){
      const pieces=new T.InstancedMesh(useCube?cube:gem,lit,count),o=new T.Object3D(),rnd=rng(215+i*327);
      for(let n=0;n<count;n++){
        const a=kind==="arc"?n/count*2.45+.3:n/count*tau+(rnd()-.5)*.25,r=kind==="arc"?1.23+rnd()*.3:1.42;
        const y=kind==="twins"?(n===0?.27:-.27):(.5-rnd())*.16;
        o.position.set(Math.sin(a)*r,y,Math.cos(a)*r);
        const size=kind==="twins"?.12:kind==="stations"?.068:.023+rnd()*.035;
        o.scale.set(size*(useCube?1.85:1),size*(useCube?.48:1),size*(useCube?.64:1));
        o.rotation.set(.35,a,-.31);o.updateMatrix();pieces.setMatrixAt(n,o.matrix);
        pieces.setColorAt(n,new T.Color(n%4===0?0xffe5b6:look.tint));
      }
      parent.add(pieces);
    }
    const coreGlow=new T.Mesh(new T.SphereGeometry(1.057,22,16),new T.MeshBasicMaterial({color:look.tint,transparent:true,opacity:.23,side:T.BackSide,depthWrite:false}));
    holder.add(coreGlow);
    if(look.mode==="lantern"){
      arc(1.29,.023,0,tau,0,trail);arc(1.36,.018,1.1,2.75,0,lit);dots(13,"arc",extras);
    }else if(look.mode==="dispatch"){
      arc(1.39,.013,0,tau,0,dark);arc(1.34,.041,-.24,1.1,.04,trail);dots(3,"stations",spin,true);
    }else if(look.mode==="embers"){
      arc(1.42,.075,.54,2.8,0,trail);dots(15,"arc",spin);
    }else if(look.mode==="frames"){
      for(let j=0;j<3;j++)arc(1.34+j*.065,.029,j*.3,2.3,.04*j,j===0?lit:trail);
    }else if(look.mode==="prisms"){
      arc(1.21,.31,.1,tau,-.06,trail);dots(6,"stations",extras);
    }else if(look.mode==="ink"){
      arc(1.28,.015,0,tau,-.13,lit);arc(1.32,.055,1.6,3.27,.1,trail);
    }else if(look.mode==="relay"){
      arc(1.40,.018,0,tau,0,trail);arc(1.45,.029,.64,2.2,0,lit);dots(2,"twins",spin,true);
    }
    holder.visible=false;
    holders.push({planet,holder,radius,spin,extras});
  }
  return (dt,camera,fast)=>{
    for(const x of holders){
      const dist=x.planet.getWorldPosition(vec).distanceToSquared(camera.position);
      x.holder.visible=dist < (x.radius*(fast?15:23))**2;
      if(!x.holder.visible)continue;
      x.extras.visible=!fast||dist<(x.radius*7)**2;
      if(!reduced.matches)x.spin.rotation.y+=dt*.17;
    }
  };
}
