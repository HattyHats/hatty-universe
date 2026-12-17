import * as T from "three";
import {terrainData} from "./atlas.js";
import {nation} from "./council.js";
import {goods,rawCargo,sampleDestination,startGathering} from "./market.js";
import {modules,colors,build,built,unload,production,capacity,cycle,invite,residents} from "./settlement.js";

const $=id=>document.getElementById(id);
const tau=Math.PI*2;

// Each material/geometry pair is one batch, including all window lights.
function architecture(root,base){
  const batches=new Map(),tmp=new T.Object3D();
  const cube=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,12);
  const dome=new T.SphereGeometry(1,24,12,0,tau,0,Math.PI/2);
  const ring=new T.TorusGeometry(1,.025,5,48).rotateX(Math.PI/2);
  const metal=c=>new T.MeshStandardMaterial({color:c,roughness:.36,metalness:.32,emissive:c,emissiveIntensity:.17});
  const lamp=c=>new T.MeshBasicMaterial({color:c});
  const chalk=metal(0xe4eaff),ink=metal(0x132034),slate=metal(0x476084),glass=metal(0x116481);
  const signal=lamp(colors[base?.color||0]),amber=lamp(0xffc665),leaf=metal(0x49ee96);
  function add(g,m,x,y,z,w,h,d,yaw=0,tilt=0){
    tmp.position.set(x,y,z);tmp.rotation.set(0,yaw,tilt);tmp.scale.set(w,h,d);tmp.updateMatrix();
    if(!batches.has(g))batches.set(g,new Map());
    const group=batches.get(g);
    if(!group.has(m))group.set(m,[]);
    group.get(m).push(tmp.matrix.clone());
  }
  function pad(x,z,r){
    add(drum,ink,x,.08,z,r,.25,r);
    add(ring,signal,x,.22,z,r*.93,.75,r*.93);
  }
  pad(0,0,3.6);
  for(let i=0;i<7;i++){
    add(cube,slate,0,.064,3.3+i*.92,2.1,.16,.83);
    for(const s of [-1,1])add(cube,signal,s,.16,3.3+i*.92,.055,.03,.53);
  }
  for(const [x,z] of [[-5,1],[5,1],[0,-5.2]])pad(x,z,1.82);
  const rotors=[];
  if(base){
    add(drum,chalk,0,1.43,0,2.75,2.4,2.75);
    add(drum,ink,0,1.62,0,2.82,1.15,2.82);
    add(drum,signal,0,2.3,0,2.8,.12,2.8);
    for(let i=0;i<12;i++){
      const a=tau*(i+.5)/12;
      add(cube,glass,2.73*Math.sin(a),1.64,2.73*Math.cos(a),1.22,.92,.09,a);
      add(cube,amber,2.79*Math.sin(a),1.94,2.79*Math.cos(a),1.04,.055,.06,a);
      add(cube,slate,2.85*Math.sin(a+tau/24),1.35,2.85*Math.cos(a+tau/24),.15,2.35,.26,a+tau/24);
    }
    add(cube,ink,0,1.23,2.83,1.54,2.2,.62);
    add(cube,signal,0,2.31,3.17,1.55,.1,.1);
    for(const s of [-1,1])add(cube,slate,s*.33,1.15,3.16,.59,1.91,.08);
    if(base.dome){
      add(dome,glass,0,2.6,0,2.71,2,2.71);
      for(let i=0;i<4;i++){
        const r=2.73*Math.sqrt(1-(i*.24)**2);
        add(ring,signal,0,2.62+i*.48,0,r,.56,r);
      }
    }else{
      for(let i=0;i<3;i++){
        add(drum,slate,0,2.86+i*.52,0,3-i*.57,.52,3-i*.57);
        add(drum,signal,0,3.12+i*.52,0,2.96-i*.57,.08,2.96-i*.57);
      }
    }
    add(drum,ink,0,4.88,0,.085,1.45,.085);
    add(drum,amber,0,5.64,0,.14,.22,.14);
    if(base.mill){
      add(drum,slate,-5,1.03,1,1.26,1.62,1.26);
      for(let j=0;j<4;j++)add(drum,signal,-5,.55+j*.35,1,1.28,.08,1.28);
      add(drum,chalk,-5,2.53,1,.2,2.5,.2);
      const fan=new T.Group();fan.position.set(-5,3.8,1.42);root.add(fan);
      for(let j=0;j<5;j++){
        const a=j*tau/5,blade=new T.Mesh(cube,j?chalk:signal);
        blade.scale.set(.24,1.47,.14);blade.rotation.z=a;
        blade.position.set(-.85*Math.sin(a),.85*Math.cos(a),0);fan.add(blade);
      }
      rotors.push(fan);
    }
    if(base.garden){
      add(drum,chalk,5,.46,1,1.55,.54,1.55);
      for(let j=0;j<9;j++){
        const a=j*tau/9;
        add(drum,leaf,5+Math.cos(a),1,1+Math.sin(a),.22,.94,.22);
        add(dome,amber,5+Math.cos(a),1.48,1+Math.sin(a),.28,.29,.28);
      }
      const shell=new T.Mesh(dome,new T.MeshStandardMaterial({color:0x6effd3,transparent:true,opacity:.31}));
      shell.scale.set(1.64,2,1.64);shell.position.set(5,.69,1);root.add(shell);
      for(let j=0;j<3;j++)add(ring,signal,5,.78+j*.61,1,1.65-j*j*.09,.75,1.65-j*j*.09);
    }
    for(let i=0;i<(base.wings||0);i++){
      const x=i?5:-5;
      pad(x,-4,2.5);
      for(let j=0;j<3;j++){
        add(drum,chalk,x,.87+j*1.42,-4,2,1.36,2);
        add(drum,glass,x,1.03+j*1.42,-4,2.04,.82,2.04);
        add(drum,signal,x,1.4+j*1.42,-4,2.08,.1,2.08);
      }
      add(dome,ink,x,4.42,-4,2,.85,2);
    }
    if(base.tower){
      add(drum,slate,0,3.6,-5.2,.8,7,.8);
      for(let j=0;j<4;j++)add(drum,signal,0,4+j*.72,-5.2,.83,.13,.83);
      add(drum,chalk,0,7,-5.2,1.64,.55,1.64);
      add(dome,glass,0,7.27,-5.2,1.52,1.57,1.52);
      add(ring,signal,0,7.36,-5.2,1.7,1,1.7);
    }
  }
  for(const [geometry,groups] of batches)for(const [mat,matrices] of groups){
    const obj=new T.InstancedMesh(geometry,mat,matrices.length);
    matrices.forEach((matrix,i)=>obj.setMatrixAt(i,matrix));root.add(obj);
  }
  const count=residents(base);
  const walkers=count?new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({roughness:.58}),count*10):null;
  if(walkers){walkers.frustumCulled=false;root.add(walkers);}
  const pivot=new T.Object3D(),matrix=new T.Matrix4(),tone=new T.Color();
  let index,paint=true;
  function part(c,x,y,z,w,h,d){
    tmp.rotation.set(0,0,0);tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.updateMatrix();
    walkers.setMatrixAt(index,matrix.multiplyMatrices(pivot.matrix,tmp.matrix));
    if(paint)walkers.setColorAt(index,tone.set(c));
    index++;
  }
  return (t,frame)=>{
    for(const rotor of rotors)rotor.rotation.z=t*1.46;
    if(!walkers)return;
    index=0;
    const outside=Math.max(1,Math.round(count*(1-.8*frame.shelter)));
    walkers.count=outside*10;
    for(let i=0;i<count;i++){
      const a=t*.22+tau*i/count,step=Math.sin(t*5+i);
      const coat=i%2?0xf7f4dc:colors[base.color];
      pivot.position.set((base.wings?9.3:8.1)*Math.sin(a),Math.abs(step)*.05,7.4*Math.cos(a));
      pivot.rotation.y=a+Math.PI/2;pivot.updateMatrix();
      part(coat,0,.92,0,.28,.39,.21);
      part(0x283555,0,.95,-.2,.24,.32,.13);
      part(0xeafaff,0,1.4,0,.27,.27,.27);
      part(0x13213c,0,1.4,.13,.27,.18,.19);
      for(const side of [-1,1]){
        part(coat,side*.31,.91,-step*side*.15,.11,.31,.11);
        part(0x536884,side*.14,.38,step*side*.14,.12,.32,.14);
        part(0x1b2544,side*.14,.1,step*side*.2+.04,.13,.1,.19);
      }
    }
    walkers.instanceMatrix.needsUpdate=true;
    if(paint)walkers.instanceColor.needsUpdate=true;
    paint=false;
  };
}
export function outpost({group,zone,state,cam,face,open,guest,onExit}){
  const root=new T.Group();root.position.set(15,0,14);group.add(root);
  const panel=$("base-console"),launch=$("base-open"),field=$("field");
  const current=()=>guest||state.bases[zone];
  const envoy=nation(zone);
  const visitor=new T.Group();group.add(visitor);
  const luminous=new T.MeshBasicMaterial({color:envoy.color});
  const suit=new T.MeshStandardMaterial({color:0x132336,metalness:.55,roughness:.22});
  function detail(geometry,material,x,y,z){
    const obj=new T.Mesh(geometry,material);obj.position.set(x,y,z);visitor.add(obj);return obj;
  }
  detail(new T.CylinderGeometry(.35,.56,1.12,8),suit,0,.96,0);
  detail(new T.OctahedronGeometry(.56),suit,0,1.96,0).scale.y=1.22;
  for(const s of [-1,1]){
    detail(new T.SphereGeometry(.08,8,6),luminous,s*.16,1.99,.37).scale.x=1.5;
    if(envoy.envoy==="Seli"){
      detail(new T.OctahedronGeometry(.36),luminous,s*.57,1.95,0).scale.set(.56,1.97,.36);
    }else if(envoy.envoy==="Oru"){
      detail(new T.ConeGeometry(.162,.92,5),luminous,s*.35,2.41,0).rotation.z=-s*.35;
    }else{
      detail(new T.TorusGeometry(.32,.063,6,22,Math.PI),luminous,s*.42,2.21,0).rotation.z=-s*1.13;
    }
  }
  for(const y of [.38,.53,1.48])detail(new T.TorusGeometry(y>1?.39:.57,.036,5,32),luminous,0,y,0).rotation.x=Math.PI/2;
  detail(new T.OctahedronGeometry(.145),luminous,0,1.16,.44);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let active=false,time=0,last=-1,animate,queue=false;
  function rebuild(){
    const disposed=new Set();
    root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      for(const r of [o.geometry,o.material])if(r&&!disposed.has(r)){r.dispose();disposed.add(r);}
    });
    root.clear();animate=architecture(root,current());
    launch.textContent=current()?"Manage base":"Build base";
  }
  function show(value){
    active=value;
    field.hidden=value;panel.hidden=!value;
    $("terminal").hidden=value;$("crew").hidden=value;
    if(value)render();
    panel.parentElement.scrollTop=0;
    cam.position.set(value?15:0,2.1,value?27:13);face(0);
    (value?$("base-heading"):launch)?.focus({preventScroll:true});
  }
  function meter(){
    const base=current(),el=$("base-stock");
    if(!el||!base?.mill||guest)return;
    const n=production(base);
    el.textContent=n+"/"+capacity+" "+terrainData[zone].samples[0]+(n===capacity?" · Full":" · Next in "+Math.ceil((cycle-Math.max(0,Date.now()-base.mill)%cycle)/1000)+"s");
    $("base-unload").disabled=!n;
  }
  function render(message=""){
    const keepAdvancedOpen=!!panel.querySelector("details[open]");
    panel.replaceChildren();
    const base=current();
    function el(tag,text,parent=panel,id=""){
      const node=document.createElement(tag);node.textContent=text;if(id)node.id=id;parent.append(node);return node;
    }
    function button(title,click,parent=panel,id=""){
      const b=el("button",title,parent,id);b.onclick=click;return b;
    }
    el("small",guest?"VISITOR  /  READ ONLY":"BASE CAMP  /  "+terrainData[zone].name.toUpperCase());
    const heading=el("h3",base?.name||"Build a habitat",panel,"base-heading");
    heading.tabIndex=-1;
    if(base)el("p",residents(base)+" residents · "+modules.filter((_,i)=>built(base,i)).join(" · "));
    else el("p","A habitat starts your base and houses two settlers. It costs one surface sample from your cargo, not credits.");
    const back=el("div","");back.className="base-row";
    button("Center view",()=>{cam.position.set(15,2.1,27);face(0);},back);
    button(guest?"End visit":"Explore world",()=>guest?onExit():show(false),back,"base-back");
    if(guest){el("p","Walk around this shared layout. Cargo and building controls stay with the owner.");return;}
    const status=el("p",message,panel,"base-status");status.setAttribute("role","status");status.tabIndex=-1;
    const announce=()=>{const message=$("base-status");if(message?.textContent)message.focus({preventScroll:true});};
    if(base?.mill){
      el("p","",panel,"base-stock");
      button("Move to cargo",()=>{
        const n=unload(state,zone);
        render(n?n+(n===1?" sample":" samples")+" moved to cargo. Use them to build or sell them in Market.":"The next sample is still processing.");
        announce();
      },panel,"base-unload");meter();
    }
    if(!base||!base.tower||!base.garden||!base.mill){
      const keys=rawCargo(state),qty=keys.reduce((sum,k)=>sum+state.market.cargo[k],0);
      const step=el("div","",panel,"base-build-options");
      el("h4",base?"Add to this base":"What you need",step);
      let material;
      if(keys.length){
        el("p",qty+" "+(qty===1?"sample":"samples")+" ready to use. Choose which sample each build will consume.",step);
        el("label","Building sample",step).htmlFor="base-material";
        material=el("select","",step,"base-material");
        for(const key of keys)material.append(new Option(goods.get(key).name+" × "+state.market.cargo[key],key));
      }else{
        el("p","No building samples in cargo. Collect a surface sample first. Relic shards can only be sold.",step);
        const next=sampleDestination(state,zone);
        button(next?"Track a sample on "+next.label:"Browse worlds",()=>{
          if(next?.id===zone){
            show(false);
            const target=field.querySelector(`[data-sample-slot="${next.slot}"]`);
            if(target&&!target.disabled){target.click();return;}
          }
          startGathering(state,open,next);
        },step,"base-gather");
      }
      const descriptions=["Houses two settlers and unlocks more buildings.","Makes one local sample per minute and holds up to six.","Adds three crew members.","Adds two researchers."];
      modules.forEach((name,i)=>{
        if(built(base,i)||(!base&&i))return;
        const card=el("article","",step);
        el("strong",name,card);el("p",descriptions[i],card);
        const action=button("Build "+name+" · 1 sample",()=>{
          const hadArchitect=Object.values(state.bases).some(b=>b.mill&&b.garden&&b.tower);
          if(!build(state,zone,i,material?.value)){render("Choose an available sample first.");announce();return;}
          rebuild();render(name+" built."+(!hadArchitect&&modules.every((_,j)=>built(current(),j))?" Frontier architect earned.":""));announce();
        },card,"build-"+i);
        action.disabled=!material;
      });
    }
    if(!base)return;
    const more=el("details","",panel,"base-more");
    more.open=keepAdvancedOpen;
    el("summary","Design, visits and colony council",more);
    button("Open colony council",()=>open("colonies",zone),more,"base-council");
    el("p","Meet "+envoy.envoy+" to discuss settlements and intercolony trade.",more);
    const title=el("input","",more,"base-name");title.setAttribute("aria-label","Base name");title.maxLength=26;title.value=base.name;
    const row=el("div","",more);row.className="base-design";
    const shape=el("select","",row,"base-shape");shape.setAttribute("aria-label","Habitat roof");
    shape.append(new Option("Glass dome"),new Option("Tiered roof"));shape.selectedIndex=base.dome?0:1;
    const tint=el("select","",row,"base-tint");tint.setAttribute("aria-label","Lighting");
    for(const c of ["Lagoon","Amber","Orchid","Lime"])tint.append(new Option(c));
    tint.selectedIndex=base.color;
    button("Save design",()=>{
      const cleanName=title.value.replace(/[\x00-\x1f]/g,"").trim().slice(0,26);
      base.name=cleanName||base.name;base.color=tint.selectedIndex;base.dome=!shape.selectedIndex;
      state.save();rebuild();render("Design saved.");announce();
    },more,"base-save");
    const code=el("input","",more,"base-code");code.readOnly=true;code.value=invite(zone,base);
    code.setAttribute("aria-label","Visit code");code.onclick=()=>code.select();
    button("Copy visit code",async()=>{
      try{await navigator.clipboard.writeText(code.value);status.textContent="Visit code copied.";}
      catch{code.select();status.textContent="Copy the selected visit code.";}
    },more);
    el("p","Share just the appearance of this base. Copy a new code after design changes.",more);
  }
  rebuild();launch.onclick=()=>{queue=true;};
  return {
    get active(){return active;},
    focus(){queue=true;},
    clear(){active=false;queue=false;launch.onclick=null;panel.replaceChildren();panel.hidden=true;$("crew").hidden=false;},
    tick(dt,landing,inside,frame){
      launch.hidden=inside||landing;
      if(queue&&!landing&&!inside){queue=false;show(true);}
      if(!inside)animate(time+=dt*(reduced.matches?.12:1),frame);
      const c=state.council[zone];
      visitor.visible=!guest&&!!current()&&(!c||Date.now()>=c.at);
      if(visitor.visible){
        visitor.position.set(17.48,.15+.12*Math.sin(time*1.8),17.52);
        visitor.rotation.y=Math.atan2(cam.position.x-visitor.position.x,cam.position.z-visitor.position.z);
      }
      const sec=Math.floor(Date.now()/1000);
      if(active&&last!==sec){last=sec;meter();}
    }
  };
}
