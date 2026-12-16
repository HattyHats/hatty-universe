import {terrainData} from "./atlas.js";
import {residents} from "./settlement.js";

export const nations=[
  {name:"Vey Choir",envoy:"Seli",color:"#64f5dc",culture:"Navigators who pass down star charts in song.",offer:"Our young can hear your lights from orbit. May we teach them your harbor song?",yes:"Host the choir",no:"License the recording"},
  {name:"Iri Archive",envoy:"Oru",color:"#d2a1ff",culture:"Historians who store memories in living glass.",offer:"One of our memory gardens has taken root here. Will you open it to all travelers?",yes:"Open the archive",no:"Sell exhibition rights"},
  {name:"Koru Caravan",envoy:"Tavi",color:"#ffc276",culture:"Nomadic engineers who measure distance in shared meals.",offer:"Our caravans need a place to rest. Could we share your landing field?",yes:"Welcome the caravan",no:"Charge landing fees"}
];
export const incidents=[
  ["Dust front","A wall of dust is closing in on the landing field. Families are waiting outside the gates.","Send a rescue shuttle","Shelter on site"],
  ["Signal blackout","A solar flare cut the link to the outer camps. Their last message asked for a relay.","Deploy a relay","Wait for daylight"],
  ["Water shortage","The condensers are frozen. A visiting ship has enough water for both communities.","Share the reserve","Ration supplies"],
  ["Festival of lights","Visitors brought lanterns to celebrate the first landing. They need a gathering place.","Sponsor the festival","Rent stalls"],
  ["Seed exchange","A botanist offers a crate of rare seedlings for the community garden.","Plant them together","Sell the seeds"]
];
export const interval=180000,flight=30000;
export const nation=id=>nations[terrainData[id].index%nations.length];
export const standing=n=>n>=60?"Allied":n>=20?"Friendly":n<0?"Strained":"Neutral";
const integer=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
export function restoreCouncil(saved,bases){
  const records={};
  for(const id of Object.keys(bases)){
    const x=saved?.[id];
    if(!x||!Number.isInteger(x.event)||x.event< -1||x.event>=incidents.length)continue;
    const port=x.port!==id&&Object.hasOwn(bases,x.port)?x.port:null;
    const rep=Math.max(-30,Math.min(100,Math.trunc(Number(x.rep)||0)));
    records[id]={event:x.event,at:integer(x.at),rep,peak:Math.max(rep,integer(x.peak,100)),
      port,arrival:port?integer(x.arrival):0,
      fee:port?integer(x.fee,100):0,trips:integer(x.trips),history:Array.isArray(x.history)?x.history.filter(s=>typeof s==="string").slice(0,5):[]};
  }
  return records;
}
export function contact(state,id){
  if(!Object.hasOwn(state.bases,id))return null;
  return state.council[id]??={event:-1,at:0,rep:0,peak:0,port:null,arrival:0,fee:0,trips:0,history:[]};
}
function log(state,c,text){
  c.history.unshift(text);c.history.length=Math.min(c.history.length,5);
  state.save();return true;
}
function adjust(c,n){c.rep=Math.max(-30,Math.min(100,c.rep+n));c.peak=Math.max(c.peak,c.rep);}
export function decide(state,id,choice,now=Date.now(),random=Math.random){
  const c=contact(state,id);
  if(!c||c.at>now||![0,1].includes(choice))return false;
  const initial=c.event===-1;
  const title=initial?nation(id).name:incidents[c.event][0];
  const delta=initial?(choice?5:25):(choice?-10:20);
  const credits=initial?(choice?65:0):(choice?40:-20);
  if(state.market.credits+credits<0)return false;
  state.market.credits+=credits;adjust(c,delta);
  const old=c.event;
  c.event=old<0?Math.floor(random()*incidents.length):(old+1+Math.floor(random()*(incidents.length-1)))%incidents.length;
  c.at=now+interval;
  return log(state,c,title+" · "+standing(c.rep)+" ("+c.rep+") · "+(credits>0?"+":"")+credits+" CR");
}
export function expand(state,id){
  const c=contact(state,id),base=state.bases[id];
  if(!c||c.rep<20||(base.wings||0)>=2||state.market.credits<60)return false;
  state.market.credits-=60;base.wings=(base.wings||0)+1;
  return log(state,c,"Housing wing opened · "+residents(base)+" residents");
}
export const payout=c=>c.rep>=60?80:c.rep>=20?60:45;
export function route(state,id,port){
  const c=contact(state,id);
  if(!c||c.arrival||id===port||!Object.hasOwn(state.bases,port))return false;
  c.port=port;
  return log(state,c,"Route opened to "+state.bases[port].name);
}
export function dispatch(state,id,now=Date.now()){
  const c=contact(state,id),key=id+"/1";
  if(!c?.port||c.arrival||!state.market.cargo[key])return false;
  if(!--state.market.cargo[key])delete state.market.cargo[key];
  c.arrival=now+flight;c.fee=payout(c);
  return log(state,c,"Freighter bound for "+state.bases[c.port].name);
}
export function settle(state,id,now=Date.now()){
  const c=contact(state,id);
  if(!c?.port||!c.arrival||c.arrival>now)return false;
  const fee=c.fee;
  state.market.credits+=fee;c.fee=0;c.arrival=0;c.trips++;adjust(c,10);
  const partner=contact(state,c.port);adjust(partner,5);
  return log(state,c,"Delivered to "+state.bases[c.port].name+" · +"+fee+" CR");
}
