import * as T from "three";
import {cities,stops} from "./voyage.js";
import {stock,buy,sell,goods,lanes,shipTrade} from "./market.js";

export const shops=Object.fromEntries(stops.map((id,i)=>["shop-"+id,{
  city:id,owner:["Pip","Mara","Kes"][i],name:["Harmonic Supply","The Glass Exchange","Caravan Outfitters"][i],
  welcome:["Bring me a sample. I can tell what it is by its hum.","The glass keeps a record of every trade.","Travel light, pilot. Sell what you can spare." ][i]
}]));
export function counter(shop,state,say,enter){
  const m=state.market;
  function freight(message=""){
    const now=Date.now(),routes=lanes(state,now);
    const options=[];
    say(shop.owner+" / "+m.credits+" CR. "+message,options);
    const panel=document.getElementById("terminal");
    const board=document.createElement("div");board.className="freight-board";
    const add=(parent,tag,text)=>{
      const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
    };
    const next=new Date((Math.floor(now/1200000)+1)*1200000);
    add(board,"small","NEXT CONVOY / "+next.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}));
    add(board,"p","Carriers move one unit every 20 min. Routes reset hourly. Friendly and Allied pilots unlock extra stock. Allies earn 10 CR more on deliveries.");
    for(const lane of routes){
      const {from,to,key,ask,bid,supply,demand,reserved}=lane;
      const name=goods.get(key).name,held=m.cargo[key]||0;
      const row=add(board,"article","");
      add(row,"strong",name+" / "+held+" aboard");
      add(row,"p",cities[from].name+" to "+cities[to].name);
      add(row,"small",(supply?supply+" at "+ask+" CR":"Sold out")+(reserved?" + "+reserved+" reserved":"")+" / "+(demand?demand+" needed at "+bid+" CR":"Order filled"));
      const trade=(side,price)=>()=>{
        const ok=shipTrade(state,shop.city,lane,side);
        freight(ok?(side==="bought"?"Loaded ":"Delivered ")+name+" for "+price+" CR.":"Quote changed. Check the updated board.");
      };
      if(shop.city===from&&supply&&demand){
        const b=add(row,"button",m.credits<ask?"Need "+(ask-m.credits)+" more CR":"Buy 1 / "+ask+" CR");
        b.disabled=m.credits<ask;b.onclick=trade("bought",ask);
      }
      if(shop.city===to&&held&&demand)add(row,"button","Deliver 1 / "+bid+" CR").onclick=trade("sold",bid);
      const dest=held&&demand?to:from;
      if(dest!==shop.city&&demand&&(held||supply))add(row,"button","Visit "+cities[dest].name+" shop").onclick=()=>enter("shop-"+dest);
    }
    add(board,"button","Refresh prices").onclick=()=>freight();
    add(board,"button","Back to counter").onclick=()=>show();
    panel.append(board);panel.scrollIntoView({block:"start"});
  }
  function show(message){
    const options=[["Freight exchange",()=>freight()]];
    for(const item of stock.slice(0,2)){
      if(!m.owned.includes(item.id))options.push([item.name+" · "+item.price+" CR",()=>{
        const ok=buy(state,item.id);
        show(ok?item.name+" equipped. "+item.info:"You need "+(item.price-m.credits)+" more credits.");
      }]);
    }
    for(const [key,count] of Object.entries(m.cargo)){
      const item=goods.get(key);
      if(item&&count)options.push(["Sell 1 "+item.name+" ("+count+") · +"+item.value+" CR",()=>{
        if(sell(state,key))show("Sold "+item.name+" for "+item.value+" CR.");
      }]);
    }
    options.push(["Return to "+cities[shop.city].name,()=>enter(shop.city)]);
    say(shop.owner+" · "+m.credits+" CR — "+(message||shop.welcome+" Buy equipment or sell one cargo unit at a time."),options);
    document.getElementById("terminal").scrollIntoView({block:"nearest"});
  }
  show();
}
export function bazaar(shop,group,mesh){
  const city=cities[shop.city],color=city.color;
  const lit=c=>new T.MeshBasicMaterial({color:c}),metal=c=>new T.MeshStandardMaterial({color:c,metalness:.3});
  const lamp=lit(color),gold=lit(0xffcd79),white=lit(0xe2ffff),ink=metal(0x111c34),steel=metal(0x405372);
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,18,12),gem=new T.OctahedronGeometry();
  function put(g,m,x,y,z,w,h=w,d=w){
    const o=mesh(g,m,x,y,z);o.scale.set(w,h,d);return o;
  }
  const box=(...a)=>put(cube,...a);
  box(steel,0,-.2,5,16,.4,24);box(ink,0,8,5,16,.5,24);
  for(const z of [-6,16])box(ink,0,4,z,16,8,.4);
  for(const s of [-1,1]){
    box(ink,s*7,4,5,.6,8,24);box(lamp,s*2,.02,7,.05,.03,18);
    for(let z=-4;z<16;z+=4){
      box(steel,s*6.5,4,z,.6,8,.56);box(lamp,s*6.15,4,z,.05,6,.16);
      box(white,s*2,7.6,z,3,.15,.24);
    }
    for(let i=0;i<3;i++){
      box(steel,s*4,1+i*1.5,-4,4.6,.18,1.2);
      for(let j=0;j<5;j++)put(i===1?ball:gem,[lamp,gold,white][(i+j)%3],s*(2.4+j*.8),1.56+i*1.5,-4,.29,.42,.29);
    }
  }
  mesh(new T.TorusGeometry(2.4,.09,8,56),lamp,0,3.6,-5);
  box(ink,0,.67,0,7,1.34,1.6);box(steel,0,1.36,0,7.2,.17,1.8);
  box(lamp,0,1.18,.83,6.9,.09,.05);
  const head=new T.Group();group.add(head);
  function part(m,x,y,z,w,h,d){const o=mesh(ball,m,x,y,z,head);o.scale.set(w,h,d);}
  part(ink,0,0,0,.86,.75,.71);part(lamp,0,-.7,0,.78,.18,.65);
  for(const s of [-1,1]){
    part(white,s*.31,.06,.66,.1,.16,.07);
    part(gold,s*.82,.09,0,.16,.32,.33);
    put(gem,lamp,s*2.5,1.96,0,.26,.48,.26);
  }
  put(ball,ink,0,1.6,-1.3,.66,.97,.5);
  const sign=put(gem,gold,0,4.4,-1.3,.24,.42,.24);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  return (time,pos)=>{
    const t=reduced.matches?0:time;
    head.position.set(0,2.88+.07*Math.sin(t*2),-1.3);
    head.rotation.y=Math.atan2(pos.x,pos.z+1.3);sign.rotation.y=t;
  };
}
