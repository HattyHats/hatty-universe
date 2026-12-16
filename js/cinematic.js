import * as T from "three";
import {ShaderPass} from "three/addons/postprocessing/ShaderPass.js";
import {AudioEngine} from "./audio.js";
import {frames} from "./spacecraft.js";
import {radio} from "./radio.js";
import {skyEvents} from "./sky-events.js";
import {cockpit} from "./cockpit.js";

const $=id=>document.getElementById(id);
const clamp=T.MathUtils.clamp;
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const reduced=matchMedia("(prefers-reduced-motion: reduce)");

// Camera-space filaments avoid per-frame particle allocations.
function streaks(camera){
  const count=560,pos=[],colors=[];
  for(let i=0;i<count;i++){
    const a=Math.random()*Math.PI*2,r=.08+Math.random()*5;
    const x=Math.cos(a)*r,y=Math.sin(a)*r,z=Math.random()*14;
    pos.push(x,y,z,x,y,z-.7);colors.push(.13,.28,.86,.6,.92,1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
    uniforms:{clock:{value:0},power:{value:0}},
    vertexShader:`uniform float clock,power; varying vec4 tint;
      void main(){ float d=mod(position.z-clock,14.);
      tint=vec4(color,power*smoothstep(.12,1.,d)*(1.-smoothstep(11.,14.,d)));
      gl_Position=projectionMatrix*vec4(position.xy,-d,1.); }`,
    fragmentShader:`varying vec4 tint;void main(){gl_FragColor=tint;}`});
  const mesh=new T.LineSegments(geo,mat);mesh.frustumCulled=false;camera.add(mesh);
  return (dt,power,fast)=>{
    mesh.visible=power>.01&&!reduced.matches;
    mat.uniforms.clock.value+=dt*(1+power*19);
    mat.uniforms.power.value=power;
    geo.setDrawRange(0,fast?260:count*2);
  };
}

function lensing(composer,camera,hole) {
  const pass=new ShaderPass({
    uniforms:{tDiffuse:{value:null},center:{value:new T.Vector2()},aspect:{value:1},radius:{value:0}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 center;uniform float aspect,radius;
      void main(){
        vec2 delta=vUv-center;
        float r=length(delta*vec2(aspect,1.))/radius;
        float strength=smoothstep(.95,1.3,r)*(1.-smoothstep(1.3,3.7,r))*.34;
        gl_FragColor=texture2D(tDiffuse,clamp(vUv+delta*strength,0.,1.));
      }`
  });
  composer.addPass(pass);
  const v=new T.Vector3();
  return enabled=>{
    camera.updateMatrixWorld();
    v.copy(hole.position).project(camera);
    const radius=7.5/(camera.position.distanceTo(hole.position)*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
    pass.enabled=enabled&&radius>.012&&radius<.46&&v.z>0&&v.z<1&&Math.abs(v.x)<1.25&&Math.abs(v.y)<1.25;
    pass.uniforms.center.value.set(v.x*.5+.5,v.y*.5+.5);
    pass.uniforms.aspect.value=camera.aspect;
    pass.uniforms.radius.value=radius;
  };
}

export function cinematic({scene,camera,composer,deck,combat,goToSun,reset,entry,free,restore}) {
  let instruments;
  const tunnel=streaks(camera),lens=lensing(composer,camera,deck.hole);
  const start=new T.Vector3(),prior=camera.position.clone();
  const meteor=new T.Group();scene.add(meteor);
  const line=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(18,10,-4)]);
  line.setAttribute("color",new T.Float32BufferAttribute([.85,1,1,.04,.08,.24],3));
  const tail=new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  for(let i=0;i<94;i++){
    const m=new T.Line(line,tail);
    m.userData.seed=new T.Vector3((i*179%479)-130,(i*61%245)-65,-95-(i*113%179));
    meteor.add(m);
  }
  const sun=deck.sun;
  const flare=new T.Group();sun.add(flare);
  for(let i=0;i<12;i++){
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(-7,18,0),new T.Vector3(0,34+i%4*2,4),new T.Vector3(8,18,0));
    const arc=new T.Mesh(new T.TubeGeometry(curve,24,.19+i%3*.12,5),new T.MeshBasicMaterial({color:i%2?0xff7421:0xffdb78,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
    arc.rotation.z=i*2.4;flare.add(arc);
  }
  const shell=new T.Mesh(new T.SphereGeometry(1,40,24),new T.MeshBasicMaterial({color:0xff8b48,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
  sun.add(shell);
  let time=0,intro=null,speed=0,phase=-1;
  let sky;
  const receiver=radio(deck,reduced,(id,point)=>{
    if(id==="meteor"){
      if(point){meteor.position.fromArray(point);meteor.position.z+=145;meteor.quaternion.identity();}
      else {meteor.position.copy(camera.position);meteor.quaternion.copy(camera.quaternion);}
    }
    if(id==="nova"||id==="veil"){
      sky??=skyEvents(scene,camera);
      sky.place(id,point);
    }
  },goToSun);
  const duration=13;
  function finish(){
    if(intro===null)return;
    AudioEngine.stopThruster();intro=null;window.isEnteringUniverse=false;window.hasEnteredUniverse=true;
    camera.position.copy(entry);camera.rotation.set(0,0,0);camera.fov=75;camera.updateProjectionMatrix();
    deck.flyby(-1);restore();document.body.classList.remove("in-film");
    $("film").hidden=true;$("universe-container").inert=false;
    try{localStorage.setItem("hatty.intro.v2","seen");}catch{}
  }
  function begin(){
    receiver.stop();reset();start.copy(camera.position);phase=-1;intro=performance.now();
    window.isEnteringUniverse=false;window.hasEnteredUniverse=false;
    document.body.classList.add("in-film");$("film").hidden=false;$("universe-container").inert=true;
    $("skip-film").focus();AudioEngine.ping();
  }
  $("skip-film").onclick=finish;
  window.addEventListener("keydown",e=>{
    if(intro!==null){e.stopImmediatePropagation();if(["Escape","Space","Enter"].includes(e.code)){e.preventDefault();finish();}}
  },true);

  function tick(dt,mode,boost,warp,target,photo){
    time+=dt;
    const film=intro!==null;
    let power=warp|| (boost?.32:0);
    if(film){
      const t=(performance.now()-intro)/1000;
      deck.flyby(t);
      const stage=t<3?0:t<6?1:t<9?2:3;
      if(stage!==phase){
        phase=stage;
        $("film-title").textContent=["Systems online","Engines primed","Jump initiated","Hatty’s Universe"][stage];
        $("film-copy").textContent=["01   /   "+frames[deck.design().frame].toUpperCase()+"   •   PREFLIGHT","02   /   DEPARTURE","03   /   TRANSIT","04   /   WELCOME, EXPLORER"][stage];
        if(stage===1)AudioEngine.startThruster();
        if(stage===2){AudioEngine.stopThruster();AudioEngine.warp();}
        if(stage===3)AudioEngine.discover();
      }
      const u=ease(t,1,12.8);
      camera.position.set(Math.sin(u*Math.PI)*-146,14+Math.sin(u*Math.PI)*96,entry.z+(Math.max(start.z,740)-entry.z)*(1-u));
      camera.lookAt(0,14*u,0);
      power=ease(t,3,6)*(1-ease(t,8,10));
      camera.fov=75+power*31;camera.updateProjectionMatrix();
      $("film-progress").style.transform="scaleX("+Math.min(t/duration,1)+")";
      if(t>=duration)finish();
    }
    receiver.tick(time,!film&&free(),photo);
    const age=receiver.clock.age,event=receiver.clock.current?.id;
    sky?.tick(event,age,mode==="fast",reduced.matches);
    meteor.visible=event==="meteor"&&age>=0;
    if(meteor.visible){
      tail.opacity=ease(age,0,1)*(1-ease(age,7,10));
      meteor.children.forEach((m,i)=>{
        const step=age*(26+i%10);
        m.position.copy(m.userData.seed);m.position.x-=step;m.position.y-=step*.54;
      });
    }
    const pulse=event==="solar"&&age>=0?Math.sin(age*Math.PI/10):0;
    shell.visible=pulse>0;shell.scale.setScalar(21+age*62);shell.material.opacity=.12*pulse;
    flare.visible=mode!=="fast"||pulse>0;
    flare.scale.setScalar(.81+.036*Math.sin(time*.9)+pulse*.39);
    flare.rotation.y=time*.11;
    speed=T.MathUtils.lerp(speed,prior.distanceTo(camera.position)/Math.max(.001,dt),.24);
    prior.copy(camera.position);
    const hud=!photo&&!deck.active()&&(film?phase===2:window.hasEnteredUniverse&&deck.view()==="cockpit");
    if(hud)instruments??=cockpit(camera);
    instruments?.tick(hud,deck.design(),time,Math.round(speed),combat.enabled?Math.round(combat.hp):100,film?"Arrival corridor":target?.userData.label||"Free flight",power);
    tunnel(dt,power,mode==="fast");
    lens(!hud&&mode==="cinematic");
  }
  return {obscures:point=>instruments?.obscures(point),renderCabin:renderer=>instruments?.render(renderer),begin,finish:()=>{AudioEngine.stopThruster();finish();},running:()=>intro!==null,trigger:receiver.trigger,tick};
}
