import {legacy} from "./exploration.js";
import {fauna,worlds} from "./atlas.js";
const store="hatty.album.v1",limit=12,maxBytes=1400000;
const $=id=>document.getElementById(id);
function add(parent,type,text){
  const el=document.createElement(type);el.textContent=text;parent.append(el);return el;
}

export function survey(state,current){
  const found=new Set(state.finds),known=new Set(state.relics);
  const rows=worlds.map(({id,label})=>{
    const seals=[0,1].map(n=>found.has(id+"/"+n));
    const count=seals.filter(Boolean).length,relic=known.has(id);
    return {id,label,seals,count,relic,priority:count===2?3:count?0:relic?1:2};
  }).sort((a,b)=>a.priority-b.priority||a.label.localeCompare(b.label));
  return {rows,focus:rows.find(w=>w.id===current)||rows[0]};
}

export function journal(state,canvas,location,current,land){
  const panel=$("travel-journal"),button=$("open-log"),status=$("snap-status");
  let photos=[];
  try{
    const raw=JSON.parse(localStorage.getItem(store));
    if(Array.isArray(raw))photos=raw
      .filter(p=>typeof p?.src==="string"&&p.src.startsWith("data:image/jpeg;base64,")&&typeof p.title==="string")
      .slice(0,limit)
      .map(p=>({title:p.title.slice(0,80),at:Number.isFinite(p.at)?p.at:Date.now(),src:p.src,note:typeof p.note==="string"?p.note.slice(0,120):""}));
  }catch{}
  function save(next){
    const encoded=JSON.stringify(next);
    // Older albums may already exceed the new limit. Allow incremental cleanup.
    if(encoded.length>maxBytes&&next.length>=photos.length){
      status.textContent="Album storage limit reached. Download and remove a photo to protect flight saves.";
      return false;
    }
    try{localStorage.setItem(store,encoded);photos=next;return true;}
    catch{status.textContent="No space to save. Download a photo and remove it to free space.";return false;}
  }
  function render(){
    panel.replaceChildren();

    const {rows,focus}=survey(state,current());
    const tracker=add(panel,"section","");
    tracker.className="seal-tracker";
    const total=rows.length*2;
    add(tracker,"small","CAVE SURVEY   /   "+state.finds.length+" OF "+total+" SEALS");
    const meter=add(tracker,"progress","");
    meter.max=total;meter.value=state.finds.length;
    meter.setAttribute("aria-label","Seals recorded across all worlds");
    const select=add(tracker,"select","");
    select.setAttribute("aria-label","Browse world discoveries");
    for(const row of rows){
      add(select,"option",row.label+" / "+row.count+" of 2"+(row.id===current()?" (here)":"")).value=row.id;
    }
    select.value=focus.id;
    const detail=add(tracker,"div","");
    function show(){
      detail.replaceChildren();
      const row=rows.find(w=>w.id===select.value);
      const {id,count,relic,seals}=row;
      add(detail,"strong",fauna[id].cave);
      add(detail,"p",count===2?"Both seals recorded.":!relic?"Enter the cave and study the central relic to unlock both passages.":
        "Read the "+(seals[0]?"Jade":seals[1]?"Amber":"Amber or Jade")+" seal for 35 CR.");
      seals.forEach((done,n)=>{
        const title=n?"Jade":"Amber";
        if(!done){add(detail,"div",title+" / "+(relic?"Unexplored":"Locked"));return;}
        const [name,lore]=legacy(id,n),entry=add(detail,"details","");
        add(entry,"summary",title+" / "+name);
        add(entry,"p",lore);
      });
      if(id!==current()){
        const go=add(detail,"button","Land on "+row.label);
        go.type="button";
        go.onclick=()=>{button.click();land(id);};
      }
    }
    select.onchange=show;show();
    if(state.finds.length){
      const log=add(panel,"details","");
      add(log,"summary","Discovery history ("+state.finds.length+")");
      for(const key of [...state.finds].reverse()){
        const [id,n]=key.split("/"),[name,lore]=legacy(id,+n);
        const entry=add(log,"details","");
        add(entry,"summary",name+" / "+rows.find(w=>w.id===id).label);
        add(entry,"p",fauna[id].cave+" / "+lore);
      }
    }
    add(panel,"small","PHOTO ALBUM   /   "+photos.length+" OF "+limit);
    for(const p of photos){
      const card=add(panel,"article",""),img=add(card,"img","");
      img.src=p.src;img.alt=p.title;add(card,"strong",p.title);
      const note=add(card,"input","");note.placeholder="Add a field note";note.maxLength=120;
      note.value=p.note||"";note.setAttribute("aria-label","Note for "+p.title);
      note.onchange=()=>{const old=p.note;p.note=note.value.slice(0,120);if(!save(photos)){p.note=old;note.value=old||"";}};
      const link=add(card,"a","Download");link.href=p.src;link.download="Hatty-"+(p.at||Date.now())+".jpg";
      const del=add(card,"button","Remove");del.type="button";
      del.onclick=()=>{if(del.textContent==="Remove"){del.textContent="Confirm removal";return;}
        if(save(photos.filter(x=>x!==p))){render();status.textContent="Photo removed.";}};
    }
  }
  button.onclick=()=>{panel.hidden=!panel.hidden;button.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden)render();};
  $("capture-trip").onclick=()=>{
    if(photos.length>=limit){status.textContent="Album full. Download and remove a photo to make room.";return;}
    if(!canvas.width||!canvas.height){status.textContent="Scene still loading. Try again in a moment.";return;}
    const pic=document.createElement("canvas"),scale=Math.min(1,640/canvas.width,640/canvas.height);
    pic.width=Math.max(1,Math.round(canvas.width*scale));pic.height=Math.max(1,Math.round(canvas.height*scale));
    pic.getContext("2d").drawImage(canvas,0,0,pic.width,pic.height);
    const photo={title:location(),at:Date.now(),src:pic.toDataURL("image/jpeg",.72),note:""};
    if(save([photo,...photos])){
      status.textContent="Photo saved · "+photos.length+"/"+limit;
      if(!panel.hidden)render();
    }
  };
  return ()=>{status.textContent="";if(!panel.hidden&&!(document.activeElement?.tagName==="INPUT"&&panel.contains(document.activeElement)))render();};
}
