import * as T from "three";
import {frames,paints} from "./spacecraft.js";

const tau=Math.PI*2, clamp=T.MathUtils.clamp;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");

// A separate lens keeps the interior fixed while the flight camera changes FOV.
// Layout coordinates are measured on a 1600 x 900 reference plane at z = -900.
export function cockpit(camera){
  const scene=new T.Scene(),lens=new T.PerspectiveCamera(2*Math.atan(.5)*180/Math.PI,16/9,10,3000);
  const shell=new T.Group(),dash=new T.Group(),roof=new T.Group();
  scene.add(shell,dash,roof);
  const metal=(color,roughness=.45)=>new T.MeshStandardMaterial({color,roughness,metalness:.34});
  const lit=color=>new T.MeshBasicMaterial({color});
  const armor=metal(0x39485c),edge=metal(0x8795a6,.3),rubber=metal(0x0c1019,.82),graphite=metal(0x202938),silver=metal(0xb2bcc1),copper=metal(0xc87735);
  const cyan=lit(0x6bedff),amber=lit(0xffb148),mint=lit(0x77ffd1),ice=lit(0xd5eeff),dull=lit(0x345266);
  const cabinLight=new T.PointLight(0x60dbff,95000,850,1.8);
  cabinLight.position.set(0,-120,-430);
  const key=new T.DirectionalLight(0xc0dbff,2.65);
  key.position.set(-.3,1,.45);
  const rim=new T.DirectionalLight(0xffb26e,1.38);
  rim.position.set(.9,-.12,.4);
  scene.add(key,rim,cabinLight,new T.HemisphereLight(0xe0edff,0x779eca,1.12));

  // Batch the hundreds of fixed switch, trim and fastener parts by finish.
  const batches=new Map();
  function bake(parent,g,m,x,y,z,angle=0,tilt=0){
    g.rotateX(tilt).rotateZ(angle).translate(x,-y,z);
    const flat=g.index?g.toNonIndexed():g;
    if(!batches.has(parent))batches.set(parent,new Map());
    const materials=batches.get(parent);
    if(!materials.has(m))materials.set(m,{position:[],normal:[]});
    const attrs=materials.get(m);
    for(const k of ["position","normal"])attrs[k].push(...flat.attributes[k].array);
    if(g!==flat)flat.dispose();g.dispose();
  }
  function mount(root,x,y,d){
    const g=new T.Group(),s=d/900;
    g.position.set(x*s,(450-y)*s,-d);g.scale.setScalar(s);root.add(g);return g;
  }
  function plate(p,pts,depth,m,z=0,bevel=2){
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,-y)));
    const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
    bake(p,g,m,0,0,z-depth);
  }
  function panel(p,x,y,w,h,cut,m,z,bevel=2){
    const l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2;
    plate(p,[[l+cut,t],[r-cut,t],[r,t+cut],[r,b-cut],[r-cut,b],[l+cut,b],[l,b-cut],[l,t+cut]],8,m,z,bevel);
  }
  const box=(p,x,y,w,h,m,z,a=0,d=3)=>bake(p,new T.BoxGeometry(w,h,d),m,x,y,z,a);
  const disc=(p,x,y,r,m,z,h=4,n=16)=>bake(p,new T.CylinderGeometry(r,r*1.05,h,n),m,x,y,z,0,Math.PI/2);
  function bolt(p,x,y,z){
    disc(p,x,y,4.3,rubber,z);disc(p,x,y,3,edge,z+2,3,6);box(p,x,y,3.9,1.3,rubber,z+4,.68,1);
  }
  function bar(p,a,b,w,m,z,d=5){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    box(p,a[0]+dx/2,a[1]+dy/2,Math.hypot(dx,dy),w,m,z,-Math.atan2(dy,dx),d);
  }
  const arch=mount(shell,0,0,1150);
  const front=mount(dash,0,0,810);
  const top=mount(roof,0,19,920);
  // Forward glazing, side quarter windows, paired pressure seals and roof spars.
  for(const s of [-1,1]){
    const mirror=pts=>pts.map(([x,y])=>[s*x,y]);
    const spar=mirror([[362,28],[543,122],[688,397],[566,674]]);
    for(let i=0;i<3;i++){
      for(const [width,mat,z] of [[74,rubber,-14],[60,armor,0],[44,graphite,7],[28,rubber,12],[19,armor,16]]){
        bar(arch,spar[i],spar[i+1],width,mat,z,10);
      }
      const [[ax,ay],[bx,by]]=spar.slice(i,i+2);
      const offset=(t,d)=>[ax+(bx-ax)*t-s*d,ay+(by-ay)*t];
      bar(arch,offset(.08,26),offset(.92,26),3,edge,15);
      bar(arch,offset(.18,13),offset(.68,13),2.6,cyan,21);
      for(const t of [.12,.83])bolt(arch,...offset(t,0),23);
    }
    plate(arch,mirror([[506,108],[547,85],[603,176],[549,202]]),22,armor,26);
    plate(arch,mirror([[640,372],[682,316],[737,394],[701,479],[635,450],[658,398]]),16,graphite,26);
    for(const [x,y] of [[547,134],[566,171],[682,366],[683,437]])bolt(arch,s*x,y,33);
    for(let i=0;i<4;i++)box(arch,s*681,386+i*8,31,4,i===0?amber:rubber,33,s*.12);
    plate(arch,mirror([[523,86],[804,28],[865,82],[860,212],[723,149],[589,173]]),18,graphite,5);
    bar(arch,[s*614,145],[s*755,121],12,rubber,14);
    bar(arch,[s*620,144],[s*747,122],4,ice,22);
    plate(arch,mirror([[833,182],[847,702],[708,650],[755,423]]),12,armor,10);
    for(let j=0;j<9;j++)box(arch,s*784,371+j*15,39,6,rubber,22,s*.12);
    // Tapering structural sill returning from the side window to the instrument hood.
    plate(front,mirror([[900,421],[739,495],[574,578],[309,657],[118,650],[118,980],[877,980]]),58,rubber,0);
    plate(front,mirror([[875,474],[618,582],[487,653],[454,758],[843,716]]),30,armor,11);
    bar(front,[s*807,498],[s*599,588],19,graphite,20);
    bar(front,[s*781,505],[s*627,572],3,cyan,33);
    for(let j=0;j<10;j++)box(front,s*(603+j*20),623-j*8,11,40,rubber,23,-s*.51);
    plate(front,mirror([[811,607],[600,670],[440,702],[415,940],[875,940]]),35,graphite,31);
    bar(front,[s*611,661],[s*793,608],5,edge,38);
    for(let j=0;j<5;j++)box(front,s*(686+j*17),673-j*5,11,8,j<2?amber:dull,41,s*.29);
    // Overhead breaker strip.
    plate(top,mirror([[114,-30],[608,-25],[530,85],[284,67],[217,53]]),22,graphite,0);
    for(let j=0;j<12;j++){
      const x=s*(267+20*j);
      box(top,x,33+j*1.2,16,42,rubber,9,s*-.06);
      box(top,x,34+j*1.2,11,23,armor,13,s*-.06);
      box(top,x,47+j*1.2,10,3,j%5===0?amber:j%3===0?cyan:dull,18,s*-.06);
    }
    bar(top,[s*273,61],[s*484,76],2,edge,9);
  }
  plate(top,[[-312,-124],[312,-124],[231,64],[168,92],[-168,92],[-231,64]],24,rubber,12);
  plate(top,[[-291,-113],[291,-113],[215,56],[164,80],[-164,80],[-215,56]],20,armor,22);
  for(let i=-7;i<=7;i++)box(top,26*i,-53,12,54,rubber,27,.2);
  panel(top,0,31,337,76,18,rubber,28);
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)box(top,s*(174+i*10),31,4,25,i<2?amber:rubber,31,-s*.38);
    bolt(top,219*s,19,31);bolt(top,156*s,56,31);
  }
  // Multi-level dashboard with recessed glass, visor lips, rotary selectors and toggle guards.
  plate(front,[[-623,952],[-587,689],[-455,621],[-247,640],[-175,591],[175,591],[247,640],[455,621],[587,689],[623,952]],70,graphite,37,6);
  for(const s of [-1,1]){
    bar(front,[s*232,635],[s*452,616],15,rubber,45);
    bar(front,[s*239,631],[s*445,613],2,edge,54);
    bar(front,[s*466,624],[s*554,668],7,armor,52);
    for(let j=0;j<8;j++)box(front,s*(264+j*22),655-j*1.9,16,4,j===7?amber:dull,50,.085*s);
  }
  const center=mount(dash,0,717,669);
  panel(center,0,51,397,321,39,rubber,0,6);
  panel(center,0,45,379,302,34,armor,6,4);
  panel(center,0,26,348,233,18,graphite,11);
  panel(center,0,-3,318,157,13,rubber,16);
  for(const s of [-1,1]){
    for(let j=0;j<5;j++){
      const y=j*26-56;
      panel(center,s*165,y,13,17,2,rubber,17,1);
      box(center,s*165,y,8,3,j===1?cyan:edge,21);
    }
    bolt(center,s*163,-83,15);bolt(center,s*163,86,15);
    for(let j=0;j<4;j++)box(center,s*(34+j*30),88,22,6,j===0?mint:dull,20);
  }
  box(center,0,-108,285,7,rubber,16);
  box(center,0,-107,162,2,cyan,21);
  const pods=[],switches=[];
  for(const s of [-1,1]){
    const p=mount(dash,s*333,745,703);pods.push(p);
    p.rotation.z=.086*s;p.rotation.y=-s*.18;
    panel(p,0,41,266,286,26,rubber,0,5);
    panel(p,0,38,251,271,22,armor,6);
    panel(p,0,0,224,168,14,graphite,11);
    panel(p,0,0,207,151,9,rubber,17);
    for(const a of [-1,1])for(const b of [-1,1])bolt(p,110*a,76*b,15);
    for(let j=0;j<6;j++){
      const x=j*24-60;
      panel(p,x,109,18,31,3,rubber,12,1);
      box(p,x,107,12,19,graphite,17);
      box(p,x,104,9,4,j<3?mint:j===4?amber:dull,21);
    }
    for(const a of [-1,1]){
      const x=94*a;
      disc(p,x,110,19,rubber,11);
      disc(p,x,110,15,edge,15,6,12);
      disc(p,x,110,13,graphite,21);
      box(p,x-2,103,2.6,10,ice,25,.31);
    }
    const side=mount(dash,s*518,755,635);
    side.rotation.z=s*.29;switches.push(side);
    panel(side,0,34,100,260,18,rubber,0);
    panel(side,0,34,86,245,13,armor,5);
    for(let i=0;i<4;i++){
      const y=-55+i*47;
      box(side,0,y,67,40,graphite,8);
      for(const a of [-1,1]){
        disc(side,16*a,y,10,rubber,12);
        disc(side,16*a,y,7,edge,16);
        box(side,16*a,y-5,6,17,i===0?copper:silver,23,0,9);
        box(side,16*a,y+14,13,3,i===0?amber:i===2?mint:dull,16);
      }
    }
    bolt(side,0,-81,11);
  }
  for(const [p,mats] of batches){
    for(const [mat,attrs] of mats){
      const geometry=new T.BufferGeometry();
      for(const name in attrs)geometry.setAttribute(name,new T.Float32BufferAttribute(attrs[name],3));
      p.add(new T.Mesh(geometry,mat));
    }
  }
  batches.clear();

  function screen(parent,w,h,x,y,z){
    const canvas=document.createElement("canvas");
    canvas.width=w*2;canvas.height=h*2;
    const ctx=canvas.getContext("2d");
    ctx.scale(2,2);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}));
    mesh.position.set(x,-y,z);parent.add(mesh);
    return paint=>{
      const gradient=ctx.createLinearGradient(0,0,w,h);
      gradient.addColorStop(0,"#10273a");gradient.addColorStop(.42,"#03111e");gradient.addColorStop(1,"#071d2e");
      ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
      paint(ctx);
      texture.needsUpdate=true;
    };
  }
  const nav=screen(center,297,136,0,-4,20);
  const speed=screen(pods[0],194,136,0,0,20),shield=screen(pods[1],194,136,0,0,20);
  const heading=screen(top,282,49,0,31,33);
  const ink="#e4f7ff",warm="#ffb75e";
  function text(g,str,x,y,size,color,max=300){
    g.textAlign="center";g.fillStyle=color;g.font="bold "+size+"px monospace";g.fillText(str,x,y,max);
  }
  function gauge(g,value,unit,label,level,color){
    const a=tau*.37,sweep=tau*.76;
    g.lineWidth=4;
    for(let i=0;i<38;i++){
      g.beginPath();g.arc(97,74,54,a+sweep*i/38,a+sweep*(i+.76)/38);
      g.strokeStyle=i<level*38?color:"#25465e";g.stroke();
    }
    for(let i=0;i<9;i++){
      const t=a+sweep*i/8;
      g.fillStyle=i===8?warm:ink;g.fillRect(96+62*Math.cos(t),72+62*Math.sin(t),3,3);
    }
    text(g,value,97,79,32,ink,92);text(g,unit,97,98,13,color);
    text(g,label,97,126,14,color);
    for(let i=0;i<9;i++)for(const x of [9,176]){
      g.fillStyle=i<level*9?color:"#224058";g.fillRect(x,103-i*10,9,6);
    }
  }

  // Slight edge reflections confined to the glazing, behind all hardware.
  const glass=new T.Mesh(new T.PlaneGeometry(2930,1660),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{hue:{value:new T.Color()},sun:{value:0}},
    vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 v;uniform vec3 hue;uniform float sun;
    void main(){
      vec2 p=abs(v-.5)*2.;
      float edge=smoothstep(.58,1.,length(p*vec2(1.06,.89)));
      float diffuse=exp(-pow(abs(v.y-.172)*20.,2.))*smoothstep(.04,.28,p.x);
      float band=1.-smoothstep(.0,.055,abs(p.x-.8+.18*p.y));
      float streak=1.-smoothstep(.0,.005,abs(p.x-.76+.16*p.y));
      gl_FragColor=vec4(mix(hue,vec3(1.,.58,.22),sun),edge*(.044+.034*band+.065*streak)+diffuse*.035);
    }`
  }));
  glass.position.z=-1630;scene.add(glass);
  const cracks=new T.Group();scene.add(cracks);
  const hairline=new T.LineBasicMaterial({color:0xd7f6ff,transparent:true,opacity:.65});
  for(let i=0;i<9;i++){
    const path=[new T.Vector3(775,233,-1410)];
    for(let j=1;j<6;j++)path.push(new T.Vector3(775+31*j*Math.cos(i*2.4)+8*Math.random(),233+35*j*Math.sin(i*2.4)+8*Math.random(),-1410));
    cracks.add(new T.Line(new T.BufferGeometry().setFromPoints(path),hairline));
  }
  // Collimated pitch ticks on the glass stay independent of the dashboard.
  const scale=new T.Group(),tickMarks=[];
  scene.add(scale);
  const phosphor=new T.LineBasicMaterial({color:0x89e9ff,transparent:true,opacity:.56,depthWrite:false});
  for(let i=-3;i<=3;i++){
    const vertices=[];
    for(const s of [-1,1]){
      vertices.push(s*342,0,0,s*369,0,0,s*369,0,0,s*369,6,0);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    const mark=new T.LineSegments(geo,phosphor);mark.renderOrder=2;
    tickMarks.push(mark);scale.add(mark);
  }
  scale.position.z=-1450;
  const forward=new T.Vector3(),lastForward=new T.Vector3();
  let visible=false,last=-1;
  function tick(on,config,time,velocity,health,target,power){
    if(visible!==on){
      visible=on;document.body.classList.toggle("in-cockpit",on);
      camera.getWorldDirection(lastForward);last=-1;
    }
    if(!on)return;
    const aspect=camera.aspect,ratio=aspect/(16/9);
    if(lens.aspect!==aspect){lens.aspect=aspect;lens.updateProjectionMatrix();}
    const compact=aspect<1.08;
    shell.scale.x=ratio;roof.scale.x=ratio;glass.scale.x=ratio;cracks.scale.x=ratio;
    dash.scale.x=ratio;
    center.scale.set(669/900*(compact?3.32:1),669/900*(compact?.73:1),669/900);
    top.scale.x=920/900*(compact?2.2:1);
    top.position.y=(450-(compact?92:19))*920/900;
    switches.forEach(p=>p.visible=!compact);
    const battle=document.body.classList.contains("battle-mode");
    center.position.y=(450-(compact?662:battle?691:717))*669/900;
    pods.forEach(p=>p.visible=!compact);
    camera.getWorldDirection(forward);
    const elevation=T.MathUtils.radToDeg(Math.asin(clamp(forward.y,-1,1)));
    scale.visible=!compact;
    for(let i=0;i<tickMarks.length;i++){
      const degrees=(i-3)*5+Math.round(elevation/5)*5;
      const mark=tickMarks[i];
      mark.position.y=(degrees-elevation)*18;
      mark.visible=Math.abs(mark.position.y)<194&&Math.abs(degrees)<=90;
      mark.scale.x=ratio*(degrees===0?1.04:1);
    }
    const delta=clamp((forward.z*lastForward.x-forward.x*lastForward.z)*.24,-.025,.025);
    lastForward.copy(forward);
    const motion=reduced.matches?0:1;
    dash.rotation.z=T.MathUtils.lerp(dash.rotation.z,delta*motion,.18);
    shell.rotation.z=dash.rotation.z*.54;roof.rotation.z=dash.rotation.z*.86;
    dash.position.y=motion*(Math.sin(time*1.6)*1.1+Math.sin(time*31)*power*2.2);
    shell.position.y=dash.position.y*.5;
    cracks.visible=health<40;
    if(time-last<.083)return;
    last=time;
    const hue=paints[config.paint],solar=clamp(1-camera.position.length()/170,0,1);
    cyan.color.set(hue);glass.material.uniforms.hue.value.copy(cyan.color);
    glass.material.uniforms.sun.value=solar;
    cabinLight.color.copy(cyan.color);cabinLight.intensity=78000+power*115000;
    rim.intensity=.65+solar*2.7;
    key.position.set(-.45+forward.x,.95,.4+forward.y*.3);
    const bearing=Math.round(T.MathUtils.radToDeg(Math.atan2(forward.x,-forward.z))+360)%360;
    const pitch=Math.round(elevation);
    const drive=Math.max(power,clamp(velocity/147,0,1));
    heading(g=>{
      text(g,"HDG",32,20,13,hue);text(g,String(bearing).padStart(3,"0")+"°",88,23,21,ink);
      text(g,"PITCH",169,20,13,hue);text(g,(pitch>0?"+":"")+pitch+"°",231,23,21,ink);
      for(let i=0;i<43;i++){
        g.fillStyle=i===21?warm:"#68859a";
        g.fillRect(13+i*6,32,2,i===21?15:(i+bearing)%5===0?11:5);
      }
    });
    speed(g=>gauge(g,velocity,"LY/S","VELOCITY",clamp(velocity/147,0,1),hue));
    shield(g=>gauge(g,health+"%","HULL","INTEGRITY",clamp(health/100,0,1),health<40?"#ff694f":"#65f0c1"));
    nav(g=>{
      const title=frames[config.frame].toUpperCase();
      if(compact){
        text(g,target.slice(0,22),148,29,21,ink,274);
        text(g,"LY/S",70,61,15,hue);
        text(g,"HULL",224,61,15,health<40?warm:"#65f0c1");
        text(g,velocity,70,94,30,ink,118);
        text(g,health+"%",224,94,30,ink);
        g.fillStyle="#346283";g.fillRect(148,46,1,54);
      }else{
      text(g,title+"   /   NAV",148,23,15,hue);
      g.fillStyle="#29506b";g.fillRect(12,32,273,1);
      text(g,target.slice(0,26),148,65,24,ink,275);
      text(g,power>.37?"TRANSIT":power>0?"BOOST":velocity>1?"CRUISE":"STANDBY",148,95,17,power?warm:hue);
      }
      for(let i=0;i<32;i++){
        g.fillStyle=i<2+drive*30?(i>24?warm:hue):"#244056";
        g.fillRect(21+i*8,109,6,11);
      }
    });
  }
  function render(renderer){
    if(!visible)return;
    const auto=renderer.autoClear;
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(scene,lens);
    renderer.autoClear=auto;
  }
  // Only test the interior after the galaxy ray has found a candidate.
  const probe=new T.Raycaster();
  function obscures(point){
    if(!visible || (Math.abs(point.x)<.52&&point.y>-.2&&point.y<.51))return false;
    probe.setFromCamera(point,lens);
    return probe.intersectObjects([shell,roof,dash],true).some(hit=>{
      for(let obj=hit.object;obj;obj=obj.parent)if(!obj.visible)return false;
      return true;
    });
  }
  return {tick,render,obscures};
}
