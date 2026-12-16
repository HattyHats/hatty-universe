import {stops,reputation} from "./voyage.js";
import {resources,terrainData,fauna,worlds} from "./atlas.js";

export const stock=[
  {id:"scanner",name:"Survey lens",price:80,info:"Collect surface samples within 7 m instead of 3.5 m."},
  {id:"extractor",name:"Twin extractor",price:220,info:"Each new harvest yields two units."},
  {id:"motor",name:"Trail motor",price:150,info:"Increase rover top speed from 58 to 72 km/h."},
  {id:"aurora",name:"Aurora",price:180,info:"Swept interceptor with forward fins.",slot:"frame",index:3},
  {id:"atlas",name:"Atlas",price:350,info:"Heavy explorer with twin cargo pods.",slot:"frame",index:4},
  {id:"gold",name:"Solar flare",price:95,info:"Rare molten gold engine glow.",slot:"jet",index:3},
  {id:"ice",name:"Polar pearl",price:125,info:"Rare iridescent white wing finish.",slot:"paint",index:6}
];
export const goods=new Map();
for(const {id,label} of worlds){
  terrainData[id].samples.forEach((name,i)=>goods.set(id+"/"+(i+1),{name,label,value:[30,45,65][i]}));
  goods.set(id+"/core",{name:fauna[id].relic+" shard",label,value:120});
}
const valid=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function wallet(saved,samples,relics){
  const cargo={};
  if(saved){
    for(const [key,n] of Object.entries(saved.cargo||{}))if(goods.has(key)&&valid(n))cargo[key]=n;
  }else{
    for(const key of samples)cargo[key]=1;
    for(const id of relics)cargo[id+"/core"]=1;
  }
  const has=(field,key)=>Array.isArray(saved?.[field])&&saved[field].includes(key);
  return {cargo,freight:restoreFreight(saved?.freight),credits:valid(saved?.credits),
    paid:worlds.map(w=>w.id).filter(id=>has("paid",id)),
    owned:stock.filter(item=>has("owned",item.id)).map(item=>item.id),
    picked:saved?resources.filter(key=>has("picked",key)):[...samples]};
}
export function reward(state,kind,id){
  const m=state.market;
  if(kind==="sample"&&resources.includes(id)&&!m.picked.includes(id)){
    m.picked.push(id);
    m.cargo[id]=(m.cargo[id]||0)+(m.owned.includes("extractor")?2:1);
  }
  if(kind==="relic"&&Object.hasOwn(fauna,id)&&!state.relics.includes(id))m.cargo[id+"/core"]=1;
  if(kind==="lesson"&&Object.hasOwn(fauna,id)&&!m.paid.includes(id)){m.paid.push(id);m.credits+=50;}
  if(kind==="freight"&&id===state.date&&state.delivered!==id)m.credits+=90;
}
export function sell(state,key){
  const m=state.market,item=goods.get(key);
  if(!item||!m.cargo[key])return false;
  m.credits+=item.value;
  if(!--m.cargo[key])delete m.cargo[key];
  state.save();return true;
}
export function buy(state,id){
  const m=state.market,item=stock.find(s=>s.id===id);
  if(!item||m.owned.includes(id)||m.credits<item.price)return false;
  m.credits-=item.price;m.owned.push(id);state.save();return true;
}
export function exchange(state,open,equip){
  const $=id=>document.getElementById(id),m=state.market;
  function row(parent,title,desc,label,disabled,action){
    const line=document.createElement("article"),name=document.createElement("strong"),detail=document.createElement("p"),btn=document.createElement("button");
    name.textContent=title;detail.textContent=desc;btn.textContent=label;btn.disabled=disabled;btn.onclick=action;
    line.append(name,detail,btn);parent.append(line);
  }
  function render(message=""){
    $("credit-total").textContent=m.credits.toLocaleString()+" CR";
    $("trade-result").textContent=message;
    const hold=$("cargo"),shop=$("outfitters");
    hold.replaceChildren();shop.replaceChildren();
    const keys=Object.keys(m.cargo);
    $("hold-count").textContent=keys.reduce((n,k)=>n+m.cargo[k],0)+" units stored";
    if(!keys.length)row(hold,"Your hold is empty","Land on a world and track a sample in the field guide.","Land on Cardano",false,()=>open("nexus","cardano"));
    for(const key of keys){
      const {name,label,value}=goods.get(key);
      row(hold,name+" × "+m.cargo[key],label,"Sell · "+value+" CR",false,()=>{
        if(sell(state,key))render("Sold "+name+" for "+value+" CR.");
      });
    }
    for(const item of stock){
      const owned=m.owned.includes(item.id);
      row(shop,item.name,item.info,owned?(item.slot?"Equip":"Installed"):"Buy · "+item.price+" CR",
        owned?!item.slot:m.credits<item.price,()=>{
          if(owned){equip(item);open("ship");return;}
          if(buy(state,item.id))render(item.name+(item.slot?" unlocked. Select Equip to try it in the Hangar.":" installed."));
        });
    }
  }
  return render;
}

// Each hourly lane starts with five orders. Scheduled carriers take one every 20 minutes.
export const manifests=["ai-hub/1","cardano/2","voi/3"];
function restoreFreight(raw){
  const record={hour:valid(raw?.hour),bought:{},sold:{}};
  for(const field of ["bought","sold"])for(const key of manifests){
    record[field][key]=Math.min(5,valid(raw?.[field]?.[key]));
  }
  return record;
}
export function lanes(state,now=Date.now()){
  const hour=Math.floor(now/3600000),carriers=Math.floor(now/1200000)%3;
  const ledger=state.market.freight?.hour===hour?state.market.freight:null;
  return manifests.map((key,i)=>{
    const from=stops[i],to=stops[(i+1+hour%2)%3],base=goods.get(key).value;
    const rep=reputation(state.voyage,from),reserve=rep>=60?0:rep>=20?1:2;
    const stockLeft=5-carriers-(ledger?.bought[key]||0);
    const demand=Math.max(0,5-carriers-(ledger?.sold[key]||0));
    const supply=Math.max(0,stockLeft-reserve);
    const ask=base+Math.max(0,5-stockLeft)*2;
    const bid=base+5+demand*5+(reputation(state.voyage,to)>=60?10:0);
    return {key,hour,from,to,supply,demand,ask,bid,reserved:Math.max(0,stockLeft-supply)};
  });
}
export function shipTrade(state,city,quote,side,now=Date.now()){
  const lane=lanes(state,now).find(l=>l.key===quote?.key);
  if(!lane||lane.hour!==quote.hour)return false;
  const {key,from,to,ask,bid,supply,demand,hour}=lane,m=state.market;
  if(side==="bought"){
    if(city!==from||!supply||ask!==quote.ask||m.credits<ask)return false;
    m.credits-=ask;m.cargo[key]=(m.cargo[key]||0)+1;
  }else if(side==="sold"){
    if(city!==to||!demand||bid!==quote.bid||!m.cargo[key])return false;
    m.credits+=bid;
    if(!--m.cargo[key])delete m.cargo[key];
  }else return false;
  if(m.freight?.hour!==hour)m.freight=restoreFreight({hour});
  m.freight[side][key]++;
  state.save();return true;
}
