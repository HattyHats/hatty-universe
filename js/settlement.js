import {terrainData,resources} from "./atlas.js";

export const modules=["Habitat","Harvester","Greenhouse","Observatory"];
export const colors=["#65fff1","#ffb456","#db93ff","#abff70"];
export const cycle=60000,capacity=6;
export const residents=b=>b?2+Number(!!b.mill)+3*Number(b.garden)+2*Number(b.tower)+4*(b.wings||0):0;

export function restoreBases(saved){
  const bases={};
  for(const [id,b] of Object.entries(saved||{})){
    if(!Object.hasOwn(terrainData,id)||!b||typeof b.name!=="string")continue;
    const cleanName=b.name.replace(/[\x00-\x1f]/g,"").trim().slice(0,26)||"Outpost";
    bases[id]={name:cleanName,color:Number.isInteger(b.color)&&colors[b.color]?b.color:0,
      dome:b.dome!==false,mill:Number.isSafeInteger(b.mill)&&b.mill>0?b.mill:0,
      garden:!!b.garden,tower:!!b.tower,...([1,2].includes(b.wings)?{wings:b.wings}:{})};
  }
  return bases;
}
export function built(base,index){
  return !!base&&[true,!!base.mill,base.garden,base.tower][index];
}
export function build(state,zone,index,key,now=Date.now()){
  const base=state.bases[zone];
  if(!Object.hasOwn(terrainData,zone)||!Number.isInteger(index)||!modules[index]||
    built(base,index)||(!base&&index!==0)||!resources.includes(key)||!(state.market.cargo[key]>0))return false;
  if(!--state.market.cargo[key])delete state.market.cargo[key];
  if(index===0)state.bases[zone]={name:terrainData[zone].name+" Station",color:0,dome:true,mill:0,garden:false,tower:false};
  if(index===1)base.mill=now;
  if(index===2)base.garden=true;
  if(index===3)base.tower=true;
  state.save();return true;
}
export function production(base,now=Date.now()){
  if(!base?.mill)return 0;
  return Math.min(capacity,Math.floor(Math.max(0,now-base.mill)/cycle));
}
export function unload(state,zone,now=Date.now()){
  const base=state.bases[zone],count=production(base,now);
  if(!count)return 0;
  const key=zone+"/1";
  state.market.cargo[key]=(state.market.cargo[key]||0)+count;
  base.mill=count===capacity?now:base.mill+count*cycle;
  state.save();return count;
}

// Share only appearance, never the pilot's save, production clock or balance.
export function invite(zone,base){
  const flags=[base.color,+base.dome,+!!base.mill,+base.garden,+base.tower,base.wings||""].join("");
  const raw=String(base.name||"Outpost").replace(/[\x00-\x1f]/g,"").trim().slice(0,26)||"Outpost";
  const safe=typeof raw.toWellFormed==="function"?raw.toWellFormed():raw.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,"\uFFFD");
  return "HU1:"+zone+":"+flags+":"+encodeURIComponent(safe);
}
export function readInvite(value){
  const parts=/^HU1:([a-z0-9-]+):([0-3][01]{4}[12]?):([^:]{1,320})$/.exec(value.trim());
  if(!parts||!Object.hasOwn(terrainData,parts[1]))return null;
  const [,zone,flags,text]=parts;
  let name;
  try{name=decodeURIComponent(text);}catch{return null;}
  if(!name.trim()||name.length>26||/[\x00-\x1f]/.test(name))return null;
  const [color,dome,mill,garden,tower,wings]=[...flags].map(Number);
  return {zone,base:{name,color,dome:!!dome,mill,garden:!!garden,tower:!!tower,...(wings?{wings}:{})}};
}
