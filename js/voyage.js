export const cities={
  cantus:{name:"Cantus",world:"ai-hub",planet:"The AI Hub",color:0x60ffda,sky:0x144760,
    guide:"Lyra",guest:"Eli",title:"The missing note",
    lore:"Our towers hum when the wind turns. A machine learned our songs by listening to recordings, but it filled every pause. Sometimes silence belongs in the music.",
    request:"I found a lullaby with a hole in the middle. Will you take me to the glass vaults of Mirra to hear the original?",
    arrival:"Eli holds up the glass. That silence is the sound of a whole generation taking a breath. What should we do with it?",
    choices:["Keep the silence","Invite a new verse"],end:["The children learn to breathe together before the final note.","Each family adds one note. No two performances sound alike."]},
  mirra:{name:"Mirra",world:"cardano",planet:"Cardano",color:0xe3acff,sky:0x452d69,
    guide:"Oru",guest:"Ina",title:"The second copy",
    lore:"We keep copies of our records in different vaults. On Cardano, computers called nodes check transactions against shared rules. A single keeper cannot rewrite everyone's copy.",
    request:"The tide reached our lower archive. I saved one seed of memory. Can you carry me to the engineers in Kora before it dries?",
    arrival:"Ina's seed has split into a thousand glass threads. We can weave them into the square or send them out with our travelers.",
    choices:["Weave a public mural","Equip the caravans"],end:["At dusk the square fills with the faces of the lost archivists.","Each caravan carries a copy. The archive now travels farther than the flood."]},
  kora:{name:"Kora",world:"voi",planet:"VOI",color:0xffc472,sky:0x783b36,
    guide:"Tavi",guest:"Pax",title:"A road without stars",
    lore:"We ask several scouts to mark a route before we move. In a blockchain, consensus is how distributed computers agree on a history, even when messages arrive in different orders.",
    request:"Dust has hidden every star on the northern road. Fly me to Cantus. Their singers can guide the last caravan home.",
    arrival:"Pax brought a bell from the lead wagon. We can tune the towers to it or train a choir of riders. Who should lead the way?",
    choices:["Tune the towers","Teach the riders"],end:["One tower answers another until the caravan comes into view.","The riders sing their own map. The last wagon arrives at dawn."]}
};
export const stops=Object.keys(cities);
export const nextPort=id=>stops[(stops.indexOf(id)+1)%stops.length];
export const cycle=6*3600000;
export function festival(now=Date.now()){
  const epoch=Math.floor(now/cycle);
  return {epoch,host:stops[epoch%3],until:(epoch+1)*cycle};
}
export function restoreVoyage(raw){
  const endings={};
  for(const id of stops)if([0,1].includes(raw?.endings?.[id]))endings[id]=raw.endings[id];
  return {endings,passenger:stops.includes(raw?.passenger)&&endings[raw.passenger]===undefined?raw.passenger:null,
    last:Number.isSafeInteger(raw?.last)?raw.last:-1};
}
export function board(p,id){
  const v=p.voyage;
  if(!stops.includes(id)||v.passenger||v.endings[id]!==undefined)return false;
  v.passenger=id;p.save();return true;
}
export function arrive(p,id,choice){
  const v=p.voyage;
  if(!v.passenger||nextPort(v.passenger)!==id||![0,1].includes(choice))return false;
  v.endings[v.passenger]=choice;v.passenger=null;p.market.credits+=75;p.save();return true;
}
export function lightRelay(p,now=Date.now()){
  const {epoch}=festival(now);
  if(p.voyage.last>=epoch)return false;
  p.voyage.last=epoch;p.market.credits+=25;p.save();return true;
}
