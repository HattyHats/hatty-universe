import * as T from "three";
import {orbitPalette} from "./orbital-vistas.js";

// Periodic noise. All shells sample one texture, with independent wind and storm phases.
function cloudMap() {
  const size=256, data=new Uint8Array(size*size*4);
  for (let freq=4;freq<=128;freq*=2) {
    const lattice=Float32Array.from({length:freq*freq},()=>Math.random());
    const at=(x,y)=>lattice[(y%freq)*freq+(x%freq)];
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const u=x*freq/size,v=y*freq/size,i=Math.floor(u),j=Math.floor(v);
      const a=u-i,b=v-j;
      const n=(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
      const k=(y*size+x)*4;
      data[k]+=Math.round(n*122*4/freq);
      data[k+1]=data[k+2]=data[k];data[k+3]=255;
    }
  }
  const texture=new T.DataTexture(data,size,size,T.RGBAFormat);
  texture.magFilter=T.LinearFilter; texture.minFilter=T.LinearMipMapLinearFilter;
  texture.generateMipmaps=true;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.needsUpdate=true;
  return texture;
}

export function atmosphere(worlds) {
  const map=cloudMap(), time={value:0}, geo=new T.SphereGeometry(1,36,24);
  const shells=[];
  for(const [i,p] of worlds.entries()) {
    if(p.userData.isSun) continue;
    const color=new T.Color(orbitPalette(p.userData.id)??[0x74caff,0xc4adff,0x64fbea,0xffb478][i%4]);
    const mat=new T.ShaderMaterial({
      uniforms:{clouds:{value:map},t:time,phase:{value:i*.731},tint:{value:color},quality:{value:1}},
      transparent:true,depthWrite:false,
      vertexShader:`
        varying vec3 n;
        varying vec3 viewDir;
        varying vec2 st;
        void main(){
          vec4 pos=modelViewMatrix*vec4(position,1.);
          n=normalMatrix*normal; viewDir=-pos.xyz; st=uv;
          gl_Position=projectionMatrix*pos;
        }`,
      fragmentShader:`
        uniform sampler2D clouds;
        uniform float t,phase,quality;
        uniform vec3 tint;
        varying vec3 n,viewDir;
        varying vec2 st;
        void main(){
          vec3 normal=normalize(n);
          float rim=pow(max(0.,1.-max(0.,dot(normal,normalize(viewDir)))),2.6);
          vec2 uv=st*vec2(3.,1.6)+vec2(t*.009+phase,phase);
          vec2 eye=fract(uv+.5)-.5;
          float a=exp(-dot(eye,eye)*29.)*2.8;
          uv+=mat2(cos(a),sin(a),-sin(a),cos(a))*eye-eye;
          uv.x+=sin(st.y*32.+t*.075+phase)*.042;
          float m=texture2D(clouds,uv).r;
          if(quality>.5) m=m*.74+.26*texture2D(clouds,uv*4.-t*.006).r;
          float layer=smoothstep(.44,.68,m)*(.34+.12*sin(phase+t*.17));
          float light=.45+.55*max(0.,dot(normal,normalize(vec3(.6,.7,.85))));
          float storm=smoothstep(.72,.85,m)*pow(max(0.,sin(t*1.7+phase)),36.);
          gl_FragColor=vec4(mix(vec3(light),tint,rim)+storm*.5,clamp(layer+rim*.88,0.,.94));
          #include <colorspace_fragment>
        }`
    });
    const shell=new T.Mesh(geo,mat);
    shell.scale.setScalar(p.userData.radius*1.033);
    p.add(shell); shells.push(shell);
  }
  const point=new T.Vector3();
  return (dt,camera,fast)=>{
    time.value+=dt;
    for(const shell of shells) {
      const r=shell.scale.x;
      shell.visible=shell.getWorldPosition(point).distanceToSquared(camera.position)<(r*(fast?14:32))**2;
      shell.material.uniforms.quality.value=fast?0:1;
      shell.rotation.y-=dt*.09;
    }
  };
}

export function createAnomalies(scene) {
  function body(label,coords,radius,kind,color) {
    const group=new T.Group();
    group.userData={label,radius,kind,color};
    group.position.set(...coords); scene.add(group);
    return group;
  }
  const hole=body("Umbra",[-140,24,-165],18,"sling","#ffae68");
  hole.add(new T.Mesh(new T.SphereGeometry(15,48,32),new T.MeshBasicMaterial({color:0x010107})));
  const rings=[];
  function ring(parent,radius,tube,color,opacity) {
    const m=new T.Mesh(new T.TorusGeometry(radius,tube,8,96),new T.MeshBasicMaterial({
      color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false
    }));
    parent.add(m);return m;
  }
  ring(hole,15.2,.47,0xffe4bd,1);
  for(let i=0;i<20;i++){
    const disk=ring(hole,16+i*.98,.36+i*.013,i%3?0xff7d32:0xffdb87,.84-i*.034);
    disk.rotation.set(1.37,0,-.18,"ZXY"); rings.push(disk);
  }
  const gates=[body("Lyra Gate",[84,44,-116],12,"gate","#56efff"),
    body("Orion Gate",[-225,-62,166],12,"gate","#d3a0ff")];
  const hidden=[body("Aurelia",[655,155,-527],17,"secret","#60f5da"),
    body("Vesper",[-674,-173,-502],21,"secret","#ff9fa0")];
  gates.forEach((gate,i)=>{
    const c=gate.userData.color;
    const tunnel=new T.Group(); gate.add(tunnel);
    for(let j=0;j<17;j++) {
      const loop=ring(tunnel,12-j*.59,j===0?.48:.16,c,1-j*.047);
      loop.position.z=-j*1.6;
      loop.scale.y=.91;
      loop.rotation.z=j*.23;
    }
    const planet=hidden[i], r=planet.userData.radius;
    const mat=new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(planet.userData.color)}},
      vertexShader:`varying vec3 p;varying vec3 n;
        void main(){p=normalize(position);n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 p;varying vec3 n;uniform vec3 tint;
        void main(){
          float band=.5+.5*sin(p.y*24.+sin(5.*p.x+3.*p.z)*2.+sin(p.x*22.+p.y*54.)*.25);
          float lighting=.17+.83*max(0.,dot(normalize(n),normalize(vec3(.6,.45,.8))));
          gl_FragColor=vec4(mix(vec3(.036,.046,.16),tint,.2+band*.8)*lighting,1.);
          #include <colorspace_fragment>
        }`
    });
    planet.add(new T.Mesh(new T.SphereGeometry(r,48,32),mat));
    for(let k=0;k<8;k++) ring(planet,r*(1.3+k*.061),.36,planet.userData.color,.65-k*.06).rotation.set(1.28,0,.38,"ZXY");
    planet.visible=false;
  });
  return {hole,gates,hidden,update(dt,camera){
    hole.lookAt(camera.position);
    for(const [i,disk] of rings.entries()){
      disk.rotation.z+=dt*(.018+i*.0005);
    }
    gates.forEach(g=>{g.lookAt(camera.position);g.children[0].rotation.z+=dt*.5;});
    for(const p of hidden) p.children[0].rotation.y+=dt*.12;
  }};
}
