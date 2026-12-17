import {rawCargo,startBuilding,startGathering} from "./market.js";
import {worlds,terrainData} from "./atlas.js";
import {residents,production,unload} from "./settlement.js";
import {contact,nation,standing,incidents,decide,expand,route,dispatch,settle,payout} from "./council.js";

const $=id=>document.getElementById(id);
const plural=(n,one,many)=>n+" "+(n===1?one:many);
const label=id=>worlds.find(w=>w.id===id).label;
const remaining=ms=>Math.max(0,Math.ceil((ms-Date.now())/1000));
const timer=ms=>Math.floor(remaining(ms)/60)+"m "+String(remaining(ms)%60).padStart(2,"0")+"s";
function node(parent,tag,text="",id=""){
  const el=document.createElement(tag);
  if(id)el.id=id;el.textContent=text;parent.append(el);return el;
}
function button(parent,text,fn,id="",disabled=false){
  const el=node(parent,"button",text,id);el.onclick=fn;el.disabled=disabled;return el;
}
function portrait(parent,n){
  const art=node(parent,"div");art.className="envoy";
  art.innerHTML=`<svg viewBox="0 0 160 170" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
    <circle cx="80" cy="80" r="73" opacity=".25" stroke-dasharray="4 5"/>
    <circle cx="80" cy="80" r="63" opacity=".4"/>
    <path fill="#122137" d="M12 158Q19 129 61 117L80 135L99 117Q141 129 148 158L80 166Z"/>
    <path fill="currentColor" opacity=".4" d="M31 145L61 129L80 150L99 129L129 145L80 161Z"/>
    ${[1,-1].map(s=>`<g transform="translate(80 0) scale(${s} 1)">
    ${n.envoy==="Seli"?`<path fill="#0c535f" d="M21 57Q61 49 72 25Q67 72 35 87Q66 97 57 139Q44 111 18 108Z"/>
       <path d="M28 76Q54 61 64 43M34 93Q50 106 55 124"/>`:n.envoy==="Oru"?`<path fill="#4e357c" d="M13 53L26 8L37 47L62 29L44 97L30 117Z"/><path d="M29 28L25 73L49 56L39 90"/>`:`<path fill="#673c31" d="M22 62Q65 51 49 6Q89 63 33 85L46 117L19 100Z"/><path d="M34 67Q63 54 59 29"/>`}
    </g>`).join("")}
    <path fill="#0c1d32" d="M80 29 Q132 38 115 92L103 115L80 133L57 115L45 92Q28 38 80 29Z"/>
    <path fill="currentColor" opacity=".3" d="M80 31L116 57L80 75L44 57Z"/>
    <path fill="currentColor" d="M51 74Q69 73 73 88Q56 93 51 74ZM109 74Q91 73 87 88Q104 93 109 74ZM80 42L85 53L80 64L75 53Z"/>
    <path d="M67 106L80 112L93 106M64 96L80 101L96 96" opacity=".8"/>
    </svg>`;
}

export function colonies(state,open,visit){
  let id=null,last=0,wasDue=false,arrived=false,stored=0;
  const bases=state.bases,market=state.market;
  const ids=()=>Object.keys(bases);
  function status(k){
    const c=state.council[k];
    const due=!c||!remaining(c.at),ready=c?.arrival&&!remaining(c.arrival);
    return label(k)+(ready?" · Delivery ready":"")+(due?" · Envoy waiting":"");
  }
  function render(){
    const list=$("col-worlds"),main=$("col-main"),keys=ids();
    const keepLogOpen=!!main.querySelector("details[open]");
    list.replaceChildren();main.replaceChildren();
    $("col-balance").textContent=market.credits+" CR";
    $("col-stats").textContent=plural(keys.length,"colony","colonies")+"   /   "+keys.reduce((s,k)=>s+residents(bases[k]),0)+" residents   /   "+plural(keys.filter(k=>state.council[k]?.port).length,"route","routes");
    node(list,"small","SETTLEMENTS");
    if(!keys.length){
      node(list,"p","Your first settlement will appear here.");
      node(main,"small","FIRST LANDING");
      node(main,"h2","Found a colony");
      node(main,"p","Gather one surface sample, then use it to build a habitat. Your base and its first envoy will appear here after that.");
      if(rawCargo(state).length)button(main,"Open the starter base site",()=>startBuilding(open),"col-start");
      else button(main,"Track your first sample",()=>startGathering(state,open),"col-start");
      button(main,"Browse other worlds",()=>open("guide"));
      return;
    }
    for(const k of keys){
      const btn=button(list,bases[k].name,()=>{id=k;render();});
      btn.setAttribute("aria-pressed",String(k===id));
      btn.dataset.colony=k;
      node(btn,"small",status(k));
    }
    const active=list.querySelector('[aria-pressed="true"]');
    if(active){
      if(list.scrollWidth>list.clientWidth)list.scrollLeft=active.offsetLeft-list.offsetLeft;
      else if(list.scrollHeight>list.clientHeight)list.scrollTop=active.offsetTop-list.offsetTop;
    }
    const b=bases[id],n=nation(id),c=contact(state,id);
    main.style.setProperty("--envoy",n.color);
    const title=node(main,"div");title.className="col-heading";
    node(title,"h2",b.name);button(title,"Visit base",()=>visit(id),"col-visit");
    const audience=node(main,"div");audience.className="audience";
    portrait(audience,n);
    const speech=node(audience,"div");
    node(speech,"small",n.name.toUpperCase()+"   /   "+standing(c.rep).toUpperCase()+" "+c.rep);
    node(speech,"h3",n.envoy+" · Ambassador");
    node(speech,"p",n.culture);
    const gauge=node(speech,"meter");gauge.min=-30;gauge.max=100;gauge.value=c.rep;gauge.setAttribute("aria-label","Reputation");
    const council=node(main,"div");council.className="col-card";
    wasDue=!remaining(c.at);
    if(wasDue){
      const first=c.event===-1;
      const [event,request,yes,no]=first?["First contact",n.offer,n.yes,n.no]:incidents[c.event];
      node(council,"small",event.toUpperCase());
      node(council,"p",request);
      const respond=choice=>{if(decide(state,id,choice))render();};
      button(council,yes+(first?" · +25 trust":" · −20 CR, +20 trust"),()=>respond(0),"col-yes",!first&&market.credits<20);
      button(council,no+(first?" · +65 CR, +5 trust":" · +40 CR, −10 trust"),()=>respond(1),"col-no");
    }else{
      node(council,"small","COUNCIL LOG");
      node(council,"p",c.history[0]||"Standing by");
      node(council,"small","Next dispatch in "+timer(c.at),"col-clock");
    }
    const grid=node(main,"div");grid.className="col-grid";
    const housing=node(grid,"div");housing.className="col-card";
    node(housing,"small","POPULATION");
    node(housing,"h3",residents(b)+" residents");
    const wings=b.wings||0;
    node(housing,"p",wings+" / 2 housing wings. Each wing welcomes four residents. Requires 20 trust.");
    button(housing,wings===2?"Fully expanded":"Build wing · 60 CR",()=>{if(expand(state,id))render();},"col-expand",wings===2||c.rep<20||market.credits<60);
    stored=production(b);
    if(b.mill)button(housing,"Unload harvester · "+stored+"/6",()=>{unload(state,id);render();},"col-storage",!stored);
    const trade=node(grid,"div");trade.className="col-card";
    node(trade,"small","INTERCOLONY TRADE");
    node(trade,"h3",plural(c.trips,"delivery","deliveries"));
    arrived=!!c.arrival&&!remaining(c.arrival);
    if(c.arrival){
      node(trade,"p",terrainData[id].samples[0]+" → "+bases[c.port].name);
      button(trade,arrived?"Settle · +"+c.fee+" CR":"In transit · "+timer(c.arrival),()=>{if(settle(state,id))render();},"col-settle",!arrived);
    }else if(keys.length<2){
      node(trade,"p","Build a second habitat to trade. Send one local resource to earn credits and trust at both ends.");
      const next=worlds.find(w=>w.id!==id&&nation(w.id)!==n);
      button(trade,"Land · "+next.label,()=>open("nexus",next.id));
    }else{
      const select=node(trade,"select","","col-port");select.setAttribute("aria-label","Trading partner");
      select.append(new Option("Select destination",""));
      for(const k of keys)if(k!==id)select.append(new Option(bases[k].name+" · "+label(k),k));
      select.value=c.port||"";
      select.onchange=()=>{if(select.value&&route(state,id,select.value))render();};
      select.options[0].disabled=true;
      const qty=market.cargo[id+"/1"]||0;
      node(trade,"p",terrainData[id].samples[0]+" in cargo · "+qty+". Send one for "+payout(c)+" CR in 30s. Friendly and Allied routes pay more.");
      button(trade,"Dispatch freighter",()=>{if(dispatch(state,id))render();},"col-send",!qty||!c.port);
      if(!qty)button(trade,"Gather on "+label(id),()=>open("nexus",id));
    }
    if(c.history.length>1){
      const log=node(main,"details");if(keepLogOpen)log.open=true;
      node(log,"summary","Recent decisions & deliveries");
      for(const entry of c.history)node(log,"p",entry);
    }
  }
  return {
    enter(zone){id=Object.hasOwn(bases,zone)?zone:Object.hasOwn(bases,id)?id:ids()[0];render();},
    tick(){
      if(!id||Date.now()<last+500)return;
      last=Date.now();
      for(const btn of $("col-worlds").querySelectorAll("[data-colony]")){
        const text=status(btn.dataset.colony);
        if(btn.lastElementChild.textContent!==text)btn.lastElementChild.textContent=text;
      }
      const c=state.council[id];
      const nextStored=production(bases[id]);
      if(nextStored!==stored){
        stored=nextStored;
        const btn=$("col-storage");
        if(btn){btn.textContent="Unload harvester · "+stored+"/6";btn.disabled=!stored;}
      }
      if(wasDue!==!remaining(c.at)||arrived!==(!!c.arrival&&!remaining(c.arrival))){render();return;}
      const clockEl=$("col-clock"),settleEl=$("col-settle");
      if(!wasDue&&clockEl)clockEl.textContent="Next dispatch in "+timer(c.at);
      if(c.arrival&&!arrived&&settleEl)settleEl.textContent="In transit · "+timer(c.arrival);
    }
  };
}
