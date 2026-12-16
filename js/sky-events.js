import * as T from "three";

const ease=T.MathUtils.smoothstep;
const additive={transparent:true,blending:T.AdditiveBlending,depthWrite:false};
function halo(){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d"),gradient=ctx.createRadialGradient(128,128,0,128,128,128);
  for(const [offset,a] of [[0,1],[.06,.94],[.18,.46],[.44,.14],[1,0]])gradient.addColorStop(offset,"rgba(255,255,255,"+a+")");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
  return new T.CanvasTexture(canvas);
}

// Keep the origin in world space. A pilot can turn away or fly through the debris.
export function skyEvents(scene,camera){
  const anchor=new T.Group(),nova=new T.Group(),veil=new T.Group();
  anchor.add(nova,veil);scene.add(anchor);
  const light=new T.PointLight(0xff9855,0,450,1.5);
  nova.add(light);
  const core=new T.Mesh(new T.SphereGeometry(1,32,20),new T.MeshBasicMaterial({color:0xffefb0}));
  nova.add(core);
  const glow=new T.Sprite(new T.SpriteMaterial({...additive,map:halo(),color:0xff8434}));
  nova.add(glow);
  const flare=new T.Sprite(new T.SpriteMaterial({...additive,map:glow.material.map,color:0x91dbff}));
  nova.add(flare);
  const shock=new T.Mesh(new T.SphereGeometry(1,84,48),new T.ShaderMaterial({
    ...additive,side:T.DoubleSide,uniforms:{age:{value:0},alpha:{value:0}},
    vertexShader:`varying vec3 p,n,eye;
      void main(){
        p=position;n=normalMatrix*normal;
        float filaments=sin(p.x*17.+sin(p.y*14.))*sin(p.z*18.+cos(p.x*13.));
        float drift=1.+.12*sin(p.y*8.+cos(p.x*10.))+.095*filaments+.13*p.y*p.y;
        vec4 point=modelViewMatrix*vec4(position*drift,1.);
        eye=-point.xyz;gl_Position=projectionMatrix*point;
      }`,
    fragmentShader:`varying vec3 p,n,eye;
      uniform float age,alpha;
      void main(){
        float rim=max(0.,1.-abs(dot(normalize(eye),normalize(n))));
        vec3 w=p*7.;
        float cloud=0.;
        for(int i=0;i<4;i++){
          w+=sin(w.zxy*1.4+age*.13);
          cloud+=sin(w.x+cos(w.y))*cos(w.z)*.23;
          w=w.yzx*1.72;
        }
        vec3 gas=mix(vec3(.16,.25,1.),vec3(1.,.25,.08),smoothstep(-.28,.33,cloud+p.y*.28));
        float strength=.53*pow(max(0.,cloud+.39),2.)+.1*pow(rim,2.)+.28*pow(rim,11.);
        strength*=.65+.35*sin(w.x*.35+w.y*.24);
        gl_FragColor=vec4(gas,alpha*strength);
        #include <colorspace_fragment>
      }`
  }));
  nova.add(shock);
  const fronts=[];
  for(const tilt of [-.22,.22]){
    const front=new T.Mesh(new T.TorusGeometry(1,.004,6,144),new T.MeshBasicMaterial({...additive,color:tilt<0?0xffca7c:0x8feeff}));
    front.rotation.set(1.14,tilt,.29,"ZXY");fronts.push(front);nova.add(front);
  }
  const seeds=[],colors=[];
  let seed=43;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<4200;i++){
    const a=random()*Math.PI*2,b=random()*2-1;
    const r=Math.sqrt(1-b*b),v=.48+.55*random();
    const jet=i%6===0;
    seeds.push(Math.cos(a)*r*v*(jet?.085:1),jet?b*1.62:b*v,Math.sin(a)*r*v*(jet?.085:1));
    colors.push(jet?.36:1,.32+.59*random(),jet?1:.22+.47*random());
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(seeds,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  const dust=new T.Points(geo,new T.PointsMaterial({...additive,vertexColors:true,size:1.19,map:glow.material.map}));
  dust.rotation.z=-.4;nova.add(dust);

  // Draped mesh ribbons with independently travelling folds and vertical rays.
  const ribbons=[];
  for(let i=0;i<3;i++){
    const mat=new T.ShaderMaterial({...additive,side:T.DoubleSide,
      uniforms:{clock:{value:0},layer:{value:i},alpha:{value:0}},
      vertexShader:`uniform float clock,layer;varying vec2 st;
      void main(){
        st=uv;vec3 v=position;
        float u=uv.x*11.+clock*.33+layer*1.8;
        v.y+=12.*sin(u)+7.*cos(2.4*u)+uv.y*6.*sin(u*5.);
        v.z+=16.*cos(u)+12.*sin(u*1.9+clock*.21);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
      fragmentShader:`varying vec2 st;uniform float alpha,clock,layer;
      void main(){
        float x=st.x;
        float rays=.55+.23*sin(x*513.+clock)+.15*sin(x*967.-clock)+.07*sin(x*2155.);
        float wave=.7+.3*cos(22.*x-clock);
        float lum=exp(-st.y*3.8)*smoothstep(0.,.05,st.y)*wave;
        vec3 base=mix(vec3(.02,1.,.58),vec3(.17,.5,1.),layer*.45);
        vec3 color=mix(base,vec3(.65,.12,1.),smoothstep(.15,.7,st.y));
        gl_FragColor=vec4(color,alpha*rays*lum*smoothstep(0.,.1,x)*(1.-smoothstep(.9,1.,x)));
        #include <colorspace_fragment>
      }`});
    const ribbon=new T.Mesh(new T.PlaneGeometry(420,96,192,8),mat);
    ribbon.position.set(0,27+i*10,-i*29);veil.add(ribbon);ribbons.push(mat);
  }
  // Avoid placing the flash directly over the Hatty Sun at arrival.
  const sunDirection=new T.Vector3(),inverse=new T.Quaternion();
  function place(id,point){
    anchor.userData.fleet=!!point;
    if(point){anchor.position.fromArray(point);anchor.quaternion.identity();return;}
    anchor.quaternion.copy(camera.quaternion);
    sunDirection.copy(camera.position).negate().applyQuaternion(inverse.copy(camera.quaternion).invert());
    if(id==="nova"){
      const side=sunDirection.x>1?-1:1;
      anchor.position.set(side*Math.min(46,camera.aspect*29),camera.aspect<1?21:12,-92);
    }else anchor.position.set(0,9,-126);
    anchor.position.applyQuaternion(camera.quaternion).add(camera.position);
  }
  function tick(id,t,fast,reduced){
    nova.visible=id==="nova";veil.visible=id==="veil";
    anchor.visible=nova.visible||veil.visible;
    if(nova.visible){
      const age=Math.max(0,t),fade=1-ease(age,13,19);
      const burst=ease(age,0,reduced?2:.72)*(1-ease(age,1,6));
      const size=(reduced?18:3+37*(1-Math.exp(-age*.21)))*(anchor.userData.fleet?.59:Math.min(1,camera.aspect*1.42));
      core.scale.setScalar((t<0?2.9-ease(t,-6,0)*1.6:1.3+burst*3)*fade);
      core.visible=fade>.08;
      glow.scale.setScalar(t<0?26:48+burst*83);glow.material.opacity=fade*(reduced?.42:.92);
      flare.scale.set(t<0?33:85+burst*68,2.8+burst*3,1);
      flare.material.opacity=fade*(reduced?.38:.94);
      light.intensity=reduced?0:burst*5100;
      shock.scale.setScalar(size);shock.material.uniforms.age.value=age;
      shock.material.uniforms.alpha.value=fade*ease(age,0,1.4);
      shock.visible=age>0;
      dust.visible=age>0;dust.scale.setScalar(size);
      dust.material.opacity=fade*ease(age,0,1.4);geo.setDrawRange(0,fast?1550:4200);
      fronts.forEach((f,i)=>{
        f.visible=age>0;
        f.scale.setScalar(size*(1.1+i*.22));
        f.material.opacity=fade*ease(age,0,1.5)*(1-ease(age,4,10))*.34;
      });
    }else light.intensity=0;
    if(veil.visible)ribbons.forEach((m,i)=>{
      m.uniforms.clock.value=t*(reduced?.08:1);
      m.uniforms.alpha.value=ease(t,0,3)*(1-ease(t,15,21))*(fast&&i===2?0:1);
    });
  }
  return {place,tick};
}
