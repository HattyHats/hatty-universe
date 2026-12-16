export function photoMode({camera,renderer,reset,ready}){
  const $=id=>document.getElementById(id),controls=$("photo-panel");
  let active=false,save=false;
  function lens(){
    camera.fov=active?Number($("lens-fov").value):75;
    camera.updateProjectionMatrix();
    renderer.domElement.style.filter=active?$("photo-grade").value:"";
  }
  function toggle(){
    if(!active&&!ready()) return;
    reset();active=!active;
    document.body.classList.toggle("taking-photo",active);
    controls.hidden=!active;
    lens();
    if(active)$("photo-save")?.focus();
  }
  function applyGradeFallback(ctx,w,h,grade){
    if(!grade||grade==="none")return;
    const img=ctx.getImageData(0,0,w,h),d=img.data;
    const clamp=v=>v<0?0:v>255?255:v;
    for(let i=0;i<d.length;i+=4){
      let r=d[i],g=d[i+1],b=d[i+2];
      if(grade.startsWith("grayscale")){
        const y=.2126*r+.7152*g+.0722*b;
        r=g=b=clamp((y-128)*1.25+128);
      }else if(grade.startsWith("sepia")){
        const sr=r*.393+g*.769+b*.189,sg=r*.349+g*.686+b*.168,sb=r*.272+g*.534+b*.131;
        r=r*.5+sr*.5;g=g*.5+sg*.5;b=b*.5+sb*.5;
        const y=.2126*r+.7152*g+.0722*b;
        r=clamp(y+(r-y)*1.4);g=clamp(y+(g-y)*1.4);b=clamp(y+(b-y)*1.4);
      }else if(grade.startsWith("saturate")){
        const y=.2126*r+.7152*g+.0722*b;
        r=clamp((y+(r-y)*1.55-128)*1.1+128);
        g=clamp((y+(g-y)*1.55-128)*1.1+128);
        b=clamp((y+(b-y)*1.55-128)*1.1+128);
      }
      d[i]=r;d[i+1]=g;d[i+2]=b;
    }
    ctx.putImageData(img,0,0);
  }
  $("lens-fov").oninput=lens;$("photo-grade").onchange=lens;
  $("photo-save").onclick=()=>{save=true;};
  $("photo-end").onclick=toggle;
  for(const id of ["guide-photo","ship-photo"])$(id).onclick=()=>{$("deck").close();toggle();};
  return {toggle,active:()=>active,capture(){
    if(!save)return;
    save=false;
    const shot=document.createElement("canvas"),src=renderer.domElement;
    shot.width=src.width;shot.height=src.height;
    const ctx=shot.getContext("2d"),grade=$("photo-grade").value;
    const nativeFilter=typeof ctx.filter==="string";
    if(nativeFilter)ctx.filter=grade;
    ctx.drawImage(src,0,0);
    if(!nativeFilter)applyGradeFallback(ctx,shot.width,shot.height,grade);
    if($("photo-brand").checked){
      if(nativeFilter)ctx.filter="none";
      ctx.fillStyle="white";ctx.shadowBlur=6;ctx.shadowColor="black";
      ctx.font="700 "+Math.max(14,Math.round(shot.width/55))+"px Orbitron";
      ctx.fillText("Hatty’s Universe",shot.width*.04,shot.height*.94);
    }
    shot.toBlob(blob=>{
      if(!blob)return;
      const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Hatty-Universe-"+Date.now()+".png";a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
    });
  }};
}
