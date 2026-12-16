import {terrainData} from "./atlas.js";
export const legacies=[
  ["The Aster Weavers","They grew bridges from living roots. A strand from each bridge was kept here, woven into a map."],
  ["The Nacre Assembly","They recorded the tides in rings of pearl. The smallest ring marks the last boat to return."],
  ["The Glass Nomads","They packed their homes into mirrored sails. At dawn the mirrors lit a road across the ice."],
  ["The Ember Court","They stored the songs of their dead in fired clay. Every kiln had a seat for a listener."],
  ["The Quiet Array","Their observatories shared one clock. When the last star vanished, the clock kept counting."],
  ["The Hollow Choir","They carved each chamber to hold a single note. Wind through the city played a chord."]
];
export const legacy=(id,wing)=>legacies[(terrainData[id].index*2+wing)%legacies.length];
export function restoreFinds(raw){
  const valid=new Set(Object.keys(terrainData).flatMap(id=>[id+"/0",id+"/1"]));
  return Array.isArray(raw)?[...new Set(raw.filter(x=>valid.has(x)))]:[];
}
export function recordFind(state,id,wing){
  if(!Object.hasOwn(terrainData,id)||![0,1].includes(wing)||!state.relics.includes(id))return false;
  const key=id+"/"+wing;
  if(state.finds.includes(key))return false;
  state.finds.push(key);state.market.credits+=35;state.save();return true;
}
export function drive(speed,input,dt){
  const target=input>0?16:input<0?-8:0;
  const change=dt*(target*speed<0||!target?36:19);
  return speed+Math.sign(target-speed)*Math.min(Math.abs(target-speed),change);
}

export function garage(raw){
  const option=(key,n)=>Number.isInteger(raw?.[key])&&raw[key]>=0&&raw[key]<n?raw[key]:0;
  return {paint:option("paint",4),light:option("light",3),tires:option("tires",2),chase:raw?.chase===true};
}

export function restoreRelays(raw){
  return Object.fromEntries(Object.keys(terrainData).filter(id=>[1,2].includes(raw?.[id])).map(id=>[id,raw[id]]));
}
export function recoverRelay(state,id,stage){
  if(!Object.hasOwn(terrainData,id)||![0,1].includes(stage)||(state.relays[id]||0)!==stage)return false;
  state.relays[id]=stage+1;
  if(stage===1)state.market.credits+=80;
  state.save();return true;
}
