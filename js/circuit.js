import * as T from "three";
import {newRun,course,spacing,advance} from "./course.js";
import {makeShip,disposeShip} from "./spacecraft.js";
import {AudioEngine} from "./audio.js";

export function circuit(renderer,multiplayer,design){
  const $=id=>document.getElementById(id),canvas=$("circuit-view"),ctx=canvas.getContext("2d"),keys=new Set();
  const active=()=>$("deck").open&&!$("circuit").hidden;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.2,2200);
  scene.background=new T.Color(0x05091d);
  scene.fog=new T.FogExp2(0x151739,.005);
  const sun=new T.DirectionalLight(0xffe5be,3);sun.position.set(20,40,13);
  scene.add(sun,new T.HemisphereLight(0xd2ecff,0x6563cb,2.3));
  const dust=new T.BufferGeometry(),dots=[];
  for(let i=0;i<6400;i++)dots.push((Math.random()-.5)*230,(Math.random()-.5)*158,-Math.random()*1350);
  dust.setAttribute("position",new T.Float32BufferAttribute(dots,3));
  scene.add(new T.Points(dust,new T.PointsMaterial({size:.22,color:0xe1efff})));
  const planet=new T.Mesh(new T.SphereGeometry(150,64,32),new T.MeshStandardMaterial({color:0x6654aa,fog:false}));
  planet.position.set(228,154,-490);cam.add(planet);scene.add(cam);
  const belt=new T.Mesh(new T.RingGeometry(177,246,128),new T.MeshBasicMaterial({side:T.DoubleSide,color:0xe8a97b,opacity:.45,transparent:true,fog:false}));
  belt.rotation.set(1.36,-.26,.19);planet.add(belt);
  const frame=new T.TorusGeometry(6.6,.51,8,56),band=new T.TorusGeometry(6.02,.155,8,64);
  const steel=new T.MeshStandardMaterial({color:0x445785,roughness:.35});
  const gates=course.map(([x,y],i)=>{
    const gate=new T.Mesh(frame,steel);gate.position.set(x,y,-spacing*(i+1));
    const strip=new T.Mesh(band,new T.MeshBasicMaterial());gate.add(strip);scene.add(gate);
    for(let j=0;j<4;j++){
      const light=new T.Mesh(new T.BoxGeometry(.42,1.7,.94),strip.material);
      light.position.set(6.81*Math.cos(j*Math.PI/2),6.81*Math.sin(j*Math.PI/2),0);
      light.rotation.z=j*Math.PI/2;gate.add(light);
    }
    return gate;
  });
  const grid=new T.GridHelper(1300,130,0x265786,0x1c3d65);grid.position.set(0,-26,-590);scene.add(grid);
  const rival=makeShip({paint:2,jet:1,frame:1});scene.add(rival);
  let ship,r=newRun(),running=false,previous=0,target=null,best=0,finish=0;
  const key="hatty.orbit.best.v1";
  try{const saved=Number(localStorage.getItem(key));best=Number.isFinite(saved)&&saved>0?saved:0;}catch{}
  function board(data){
    const board=$("orbit-board");board.replaceChildren();
    if(!Array.isArray(data)){board.textContent="Local flight · Connect to a race relay for shared results.";return;}
    const valid=data.filter(item=>item&&typeof item==="object"&&typeof item.name==="string"&&Number.isFinite(item.ms)&&item.ms>0).slice(0,10);
    board.textContent=valid.length?"Relay top times":"No relay times yet";
    valid.forEach((item,i)=>{
      const row=document.createElement("div");row.textContent=(i+1)+". "+item.name.slice(0,20)+"   "+(item.ms/1000).toFixed(2)+" s";board.append(row);
    });
  }
  const send=payload=>{
    if(multiplayer.wsRelay?.readyState!==1)return false;
    multiplayer.wsRelay.send(JSON.stringify(payload));return true;
  };
  multiplayer.onTimes=data=>{board(data);$("orbit-share").hidden=!data||!finish;};
  function reset(){
    keys.clear();target=null;running=false;finish=0;r=newRun();
    $("orbit-share").hidden=true;$("orbit-start").textContent="Launch race";
    $("orbit-message").textContent="Pass the cyan gates. Beat the orange pace ship in 20 seconds.";
    $("orbit-best").textContent=best?"Best · "+(best/1000).toFixed(2)+" s":"No time recorded";
    $("orbit-note").textContent="";
  }
  function enter(){
    if(ship)disposeShip(ship);
    ship=makeShip(design());scene.add(ship);
    reset();board(multiplayer.times);send({type:"standings"});
  }
  $("orbit-share").onclick=()=>{
    if(finish&&send({type:"lap",name:multiplayer.localCallsign,ms:finish})){
      $("orbit-share").hidden=true;
      $("orbit-note").textContent="Time sent to relay";
      finish=0;
    }else $("orbit-note").textContent="Relay offline";
  };
  $("orbit-start").onclick=()=>{
    if(running){reset();return;}
    reset();running=true;previous=performance.now();
    $("orbit-start").textContent="Reset race";
    $("orbit-message").textContent="Go!";
    canvas.focus();AudioEngine.ping();
  };
  $("deck").addEventListener("keydown",e=>{
    if(!active()||!running||!["ArrowUp","ArrowLeft","ArrowDown","ArrowRight","KeyW","KeyA","KeyS","KeyD","Space"].includes(e.code))return;
    e.preventDefault();keys.add(e.code);
  });
  window.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",()=>{keys.clear();target=null;});
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);target=[e.clientX,e.clientY,r.x,r.y];};
  canvas.onpointermove=e=>{
    if(target){target[4]=target[2]+(e.clientX-target[0])*55/canvas.clientWidth;target[5]=target[3]-(e.clientY-target[1])*38/canvas.clientHeight;}
  };
  canvas.onlostpointercapture=()=>{target=null;};
  $("orbit-boost").onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.add("Space");};
  $("orbit-boost").onlostpointercapture=()=>keys.delete("Space");
  function tick(){
    const now=performance.now(),w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(running){
      const down=(a,b)=>Number(keys.has(a)||keys.has(b));
      const steer=(i,v,axis)=>target?.[i]!==undefined?T.MathUtils.clamp((target[i]-v)*.31,-1,1):axis;
      const before=r.next,hits=r.hits;
      // Each lap is timed in real seconds, including any background tab time.
      advance(r,(now-previous)/1000,steer(4,r.x,down("KeyD","ArrowRight")-down("KeyA","ArrowLeft")),steer(5,r.y,down("KeyW","ArrowUp")-down("KeyS","ArrowDown")),keys.has("Space"));
      previous=now;
      if(before!==r.next){
        $("orbit-message").textContent=r.hits>hits?"Gate cleared":"Missed gate · +3 s";
        if(r.hits>hits)AudioEngine.ping();
      }
      if(r.done){
        running=false;finish=Math.round((r.elapsed+r.penalty)*1000);
        best=Math.min(best||Infinity,finish);
        try{localStorage.setItem(key,best);}catch{}
        $("orbit-message").textContent=(finish<20000?"Victory":finish===20000?"Tie":"Pace ship wins")+" · "+(finish/1000).toFixed(2)+" s including "+r.penalty+" s penalty";
        $("orbit-best").textContent="Best · "+(best/1000).toFixed(2)+" s";
        $("orbit-start").textContent="Fly again";
        $("orbit-share").hidden=!multiplayer.times||multiplayer.wsRelay?.readyState!==1;
      }
    }
    ship.position.set(r.x,r.y,-r.distance);
    ship.rotation.set(r.vy*.014,-r.vx*.008,-r.vx*.027);
    for(const p of ship.userData.plumes)p.scale.z=running?r.speed===72?2.3:.85:.38;
    const progress=Math.min(course.length-.00001,r.elapsed*course.length/20),i=Math.floor(progress);
    const a=course[i-1]||[0,0],b=course[i],u=T.MathUtils.smoothstep(progress-i,0,1);
    rival.position.set(T.MathUtils.lerp(a[0],b[0],u)+4.8,T.MathUtils.lerp(a[1],b[1],u),-progress*spacing);
    rival.visible=rival.position.distanceTo(ship.position)>4.4&&rival.position.z<ship.position.z+2;
    gates.forEach((gate,i)=>{gate.visible=i>=r.next;gate.children[0].material.color.setHex(i===r.next?0x62ffef:0x8776eb);});
    const [gx,gy]=course[r.next]||[r.x,r.y],dx=gx-r.x,dy=gy-r.y;
    $("orbit-nav").textContent=r.done?"Finish":(r.next+1)+"/12  "+(Math.hypot(dx,dy)<5.8?"Aligned":(dx>3?"→ ":dx< -3?"← ":"")+(dy>3?"↑":dy< -3?"↓":""))+"  "+Math.ceil((r.next+1)*spacing-r.distance)+" m";
    $("orbit-time").textContent=(r.elapsed+r.penalty).toFixed(2)+" s · "+r.hits+" clean · "+r.speed+" m/s";
    cam.aspect=w/h;cam.updateProjectionMatrix();
    cam.position.set(r.x,r.y+1.25,-r.distance+Math.max(9,6.6/cam.aspect));
    cam.rotation.x=-.04;
    renderer.render(scene,cam);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.drawImage(renderer.domElement,0,0,w,h);
  }
  return {enter,tick,leave:reset};
}
