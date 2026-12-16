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
  const accords={};
  for(const id of stops){
    const a=raw?.accords?.[id];
    if(missions[id].routes.some(r=>r.to===a?.to)&&[null,0,1].includes(a.choice))
      accords[id]={to:a.to,choice:a.choice};
  }
  return {accords,endings,passenger:stops.includes(raw?.passenger)&&endings[raw.passenger]===undefined?raw.passenger:null,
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

// Each city can sponsor one permanent accord. Only the chosen host can resolve it.
export const missions={
  cantus:{
    title:"The last whale song",
    call:"A sky whale sang over Cantus for the first time in eighty years. We caught one verse before the storm. Who should keep it?",
    routes:[
      {to:"mirra",label:"Grow a glass record",ask:"The glass sings back when a child touches it. Who gets a key to the listening room?",
       acts:["Open it to schools","Sell private auditions"],ends:["Children tap the glass in pairs. One morning a whale answers.","Velvet curtains surround the glass. Outside, children hum what slips through."]},
      {to:"kora",label:"Send it by caravan",ask:"The wagons can carry the call across the desert. Which road should they take?",
       acts:["Visit every camp","Play for the capital"],ends:["A hundred campfires answer the song. The herd follows the wagons home.","The capital gives a standing ovation. The outer camps hear only wheels."]}
    ],
    greetings:["Our choir still leaves your part silent.","Listen. The children know your landing tune.","We saved you a place in the dawn chorus. Start us off."]
  },
  mirra:{
    title:"Names under water",
    call:"The flood took the names off our oldest stones. We have their shadows on glass. How do we find the families?",
    routes:[
      {to:"kora",label:"Trace the old roads",ask:"We found the names on mileposts along a vanished road. Who gets the new map?",
       acts:["Give families copies","Auction the original"],ends:["Families lay flowers along the old road for the first time in generations.","One collector keeps the map. The families still walk the road guessing."]},
      {to:"cantus",label:"Rebuild the names in song",ask:"The shadows match the rhythm of a burial chant. Where should we sing it?",
       acts:["Sing at the river","Record for a patron"],ends:["At the river, elders supply the missing names between verses.","The patron locks the recording away. At the river the verses still have gaps."]}
    ],
    greetings:["The vault keepers have asked me to stay beside you.","The glass remembers your hand. Come in.","We etched your name beside the founders. The archive is yours to read."]
  },
  kora:{
    title:"The wandering well",
    call:"Our well moves under the dunes each night. The scouts have one vial left. Can your friends help us follow it?",
    routes:[
      {to:"cantus",label:"Listen for the aquifer",ask:"The vial hums above moving water. Where do we place our only sounding bell?",
       acts:["At the public crossing","At the toll gate"],ends:["Travelers stop at the crossing to refill their cups to the beat of the bell.","The toll gate has a long queue. Riders count coins before they drink."]},
      {to:"mirra",label:"Chart the currents",ask:"We can grow a compass from the last drop. Who should carry it?",
       acts:["Train the water scouts","Lease it to merchants"],ends:["Blue flags mark the well every morning. No camp wakes up thirsty.","Water wagons arrive on time, but the price doubles by noon."]}
    ],
    greetings:["The cooks counted the bowls twice when they saw your ship.","Pull up a stool. There is always stew for a friend.","We kept the first cup for you. Sit at the head of our table."]
  }
};
export const terms=[
  {credits:50,home:30,host:30},
  {credits:110,home:20,host:-10}
];
export function sendEnvoy(p,id,to){
  const a=p.voyage.accords;
  if(!stops.includes(id)||a[id]||!missions[id].routes.some(r=>r.to===to))return false;
  a[id]={to,choice:null};p.save();return true;
}
export function signAccord(p,id,host,choice){
  const a=p.voyage.accords[id];
  if(!a||a.to!==host||a.choice!==null||![0,1].includes(choice))return false;
  a.choice=choice;p.market.credits+=terms[choice].credits;p.save();return true;
}
export function reputation(v,city){
  let score=0;
  for(const [id,a] of Object.entries(v.accords)){
    if(a.choice===null)continue;
    const t=terms[a.choice];
    if(id===city)score+=t.home;
    if(a.to===city)score+=t.host;
  }
  return score;
}
