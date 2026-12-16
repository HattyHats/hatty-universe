import {legacy} from "./exploration.js";
import {fauna,worlds} from "./atlas.js";
const store="hatty.album.v1",limit=12,maxBytes=1400000;
const $=id=>document.getElementById(id);
function add(parent,type,text){
  const el=document.createElement(type);el.textContent=text;parent.append(el);return el;
}
export function journal(state,canvas,location){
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
    if(encoded.length>maxBytes){
      status.textContent="Album storage limit reached. Download and remove a photo to protect flight saves.";
      return false;
    }
    try{localStorage.setItem(store,encoded);photos=next;return true;}
    catch{status.textContent="No space to save. Download a photo and remove it to free space.";return false;}
  }
  function render(){
    panel.replaceChildren();
    add(panel,"small","FIELD JOURNAL   /   "+state.finds.length+" DISCOVERIES");
    if(!state.finds.length)add(panel,"p","Study a cave relic to open two passages. Record what you find at each end.");
    for(const key of [...state.finds].reverse()){
      const [id,n]=key.split("/"),[name,lore]=legacy(id,+n);
      const entry=add(panel,"details","");
      add(entry,"summary",name+" · "+worlds.find(w=>w.id===id).label);
      add(entry,"p",fauna[id].cave+" · "+lore);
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
