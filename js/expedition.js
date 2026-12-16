import {garage,restoreRelays,restoreFinds} from "./exploration.js";
import {restoreVoyage} from "./voyage.js";
import {restoreCouncil} from "./council.js";
import {restoreBases} from "./settlement.js";
import {wallet,reward} from "./market.js";
import {resources,fauna} from "./atlas.js";
import {sampleIds,habitats} from "./field-guide.js";
// Local calendar days, including DST changes. Passport and bonus progress are independent.
export function dayKey(now = new Date()) {
  return [now.getFullYear(), now.getMonth()+1, now.getDate()].join("-");
}
export const badges = [
  ["Echo hunter","Record both passages of one cave",p=>p.finds.some(k=>k.endsWith("/0")&&p.finds.includes(k.slice(0,-1)+"1"))?2:Math.min(p.finds.length,1),2],
  ["Star ferryman","Complete all three passenger stories",p=>Object.keys(p.voyage.endings).length,3],
  ["Star diplomat","Reach Allied standing with a delegation",p=>Math.max(0,...Object.values(p.council).map(c=>c.peak??c.rep)),60],
  ["Trade pioneer","Settle three intercolony deliveries",p=>Object.values(p.council).reduce((n,c)=>n+c.trips,0),3],
  ["Frontier architect","Complete all four structures at one base",p=>Math.max(0,...Object.values(p.bases).map(b=>1+Number(!!b.mill)+Number(b.garden)+Number(b.tower))),4],
  ["Deep explorer","Discover the relic in the three original caves",p=>p.relics.filter(id=>habitats[id]).length,3],
  ["Field naturalist","Collect the nine original research samples",p=>p.samples.filter(id=>sampleIds.includes(id)).length,sampleIds.length],
  ["First contact","Answer the song of the Vey at the Nexus",p=>+!!p.pact,1],
  ["Trade winds","Deliver cargo on three different days",p=>p.deliveries,3],
  ["Starfall","Scan three different survey beacons with a fleet",p=>p.surveys.length,3],
  ["Safe passage","Answer Wayfarer’s signal and return to Port Aurora",p=>p.rescue,3],
  ["First light", "Visit a world", p => p.worlds.length, 1],
  ["Sector scout", "Explore every sector", p => p.sectors.length, 9],
  ["Far traveller", "Chart 25 worlds", p => p.worlds.length, 25],
  ["Lab partner", "Open all four labs", p => p.labs.length, 4],
  ["Beyond the veil", "Find both hidden worlds", p => p.found.length, 2],
  ["Event horizon", "Ride the black hole slingshot", p => +p.sling, 1],
  ["Flight ace", "Complete a daily set", p => p.days, 1]
];
export class Expedition {
  constructor() {
    let state;
    try { state = JSON.parse(localStorage.getItem("hatty.flight.v1")); } catch {}
    for (const field of ["worlds","sectors","labs","found","visits","regions","actions"]) {
      const entries=Array.isArray(state?.[field])?state[field]:[];
      this[field]=[...new Set(entries.filter(id=>typeof id==="string"&&id&&id!=="slice"))];
    }
    this.relics=Object.keys(fauna).filter(id=>Array.isArray(state?.relics)&&state.relics.includes(id));
    this.samples=resources.filter(id=>Array.isArray(state?.samples)&&state.samples.includes(id));
    this.garage=garage(state?.garage);
    this.relays=restoreRelays(state?.relays);
    this.finds=restoreFinds(state?.finds);
    this.voyage=restoreVoyage(state?.voyage);
    this.bases=restoreBases(state?.bases);
    this.council=restoreCouncil(state?.council,this.bases);
    this.market=wallet(state?.market,this.samples,this.relics);
    this.contact=[1,2,3].includes(state?.contact)?state.contact:0;
    this.pact=this.contact===3&&["harbor","wild"].includes(state?.pact)?state.pact:null;
    if(this.contact===3&&!this.pact)this.contact=2;
    this.deliveries=Number.isSafeInteger(state?.deliveries)&&state.deliveries>0?state.deliveries:0;
    this.delivered=state?.delivered||"";
    this.surveys=[0,1,2].filter(i=>Array.isArray(state?.surveys)&&state.surveys.includes(i));
    this.rescue=[1,2,3].includes(state?.rescue)?state.rescue:0;
    this.days = Number(state?.days) || 0;
    this.sling = !!state?.sling;
    this.date = state?.date;
    this.complete = !!state?.complete;
    this.roll();
  }
  save() {
    try { localStorage.setItem("hatty.flight.v1", JSON.stringify(this)); } catch {}
  }
  roll(now = new Date()) {
    const date = dayKey(now);
    if (this.date === date) return false;
    this.date = date;
    this.market.picked=[];
    this.visits = [];
    this.regions = [];
    this.actions = [];
    this.complete = false;
    this.save();
    return true;
  }
  missions() {
    const challenge = [["lab","Launch a lab"],["gate","Travel through a wormhole"],["sling","Ride the black hole slingshot"]];
    const [key,name] = challenge[this.date.split("-").reduce((n,x)=>n+Number(x),0)%3];
    return [["Visit three different worlds",this.visits.length,3],["Visit two different sectors",this.regions.length,2],[name,+this.actions.includes(key),1]];
  }
  earned() { return badges.filter(([, , count, goal])=>count(this)>=goal).map(b=>b[0]); }
  visit(kind, id, sector) {
    this.roll();
    const before = this.earned();
    reward(this,kind,id);
    const add = (list,item) => { if (item && !list.includes(item)) list.push(item); };
    if (kind === "world") {
      add(this.worlds,id); add(this.sectors,sector);
      add(this.visits,id); add(this.regions,sector);
    }
    if (kind === "lab") add(this.labs,id);
    if (kind === "gate") add(this.found,id);
    if(kind==="relic"&&Object.hasOwn(fauna,id))add(this.relics,id);
    if(kind==="sample"&&resources.includes(id))add(this.samples,id);
    if(kind==="recorder"&&this.contact===0)this.contact=1;
    if(kind==="listen"&&this.contact===1)this.contact=2;
    if(kind==="answer"&&this.contact===2&&["harbor","wild"].includes(id)){
      this.pact=id;this.contact=3;
    }
    if(kind==="freight"&&id===this.date&&this.delivered!==id){
      this.delivered=id;this.deliveries++;
    }
    if(kind==="survey"&&[0,1,2].includes(id)&&!this.surveys.includes(id))this.surveys.push(id);
    if(kind==="dock"&&this.rescue===0)this.rescue=1;
    else if(kind==="recover"&&this.rescue===1)this.rescue=2;
    else if(kind==="dock"&&this.rescue===2)this.rescue=3;
    if (kind === "sling") this.sling = true;
    add(this.actions,kind);
    const done = !this.complete && this.missions().every(([,n,max])=>n>=max);
    if (done) { this.complete = true; this.days++; }
    this.save();
    const unlocked = this.earned().filter(name=>!before.includes(name));
    if (done) unlocked.unshift("Daily missions complete");
    return unlocked;
  }
}
