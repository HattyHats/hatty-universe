import {shops} from "./bazaar.js";
import {missions,terms,reputation,sendEnvoy,signAccord,cities,stops,nextPort,arrive,board,festival,lightRelay} from "./voyage.js";
import {nation,standing} from "./council.js";
const $=id=>document.getElementById(id);
export function transit(state,enter,say){
  const v=state.voyage;
  const go=id=>()=>enter(id);
  function welcome(id){
    const score=reputation(v,id);
    if(!score)return "Meet "+cities[id].guide+" in the plaza.";
    return cities[id].guide+" / "+missions[id].greetings[score<0?0:score<60?1:2];
  }
  const boardUI=document.createElement("details");
  boardUI.className="accords";
  $("line-routes").before(boardUI);
  function renderBoard(zone){
    const signed=stops.filter(id=>v.accords[id]?.choice!=null).length;
    const summary=document.createElement("summary");
    summary.textContent="Diplomacy / "+signed+" of 3 accords";
    boardUI.replaceChildren(summary);
    for(const id of stops){
      const city=cities[id],n=nation(city.world),a=v.accords[id],m=missions[id];
      const score=reputation(v,id),target=a?.choice===null?a.to:id;
      const row=document.createElement("article");
      row.style.setProperty("--ink",n.color);
      const head=document.createElement("strong"),body=document.createElement("p");
      head.textContent=n.name+" / "+standing(score)+" ("+score+")";
      const route=m.routes.find(r=>r.to===a?.to);
      body.textContent=m.title+" / "+(!a?n.culture:a.choice===null?route.label+" in "+cities[target].name:route.ends[a.choice]);
      row.append(head,body);
      if(zone!==target){
        const fly=document.createElement("button");
        fly.textContent="Visit "+cities[target].name;fly.onclick=go(target);row.append(fly);
      }else if(a?.choice==null)row.append("Talk to "+cities[target].guide+" in the plaza.");
      boardUI.append(row);
    }
  }
  let rank="Neutral";
  function show(zone){
    rank=standing(reputation(v,zone));
    renderBoard(zone);
    const city=cities[zone],living=!!city||zone==="zenith";
    $("transit").hidden=!living&&zone!=="hub"&&!stops.some(id=>cities[id].world===zone);
    if($("transit").hidden)return;
    const stop=stops.find(id=>cities[id].world===zone);
    const dest=v.passenger&&nextPort(v.passenger);
    $("transit").style.setProperty("--line",city?nation(city.world).color:"#80ecff");
    $("line-title").textContent=city?nation(city.world).name+" / "+city.planet:"ZENITH  /  PASSENGER LINE";
    $("line-status").textContent=dest?cities[v.passenger].guest+" aboard → "+cities[dest].name+(dest===zone?" · Talk to "+city.guide+" to finish.":""):
      living?"Walk toward the gold diamond and press E or tap Talk.":"Three cities · "+Object.keys(v.endings).length+"/3 stories complete";
    const routes=$("line-routes");routes.replaceChildren();
    function button(id,label){
      const b=document.createElement("button");b.textContent=label;b.onclick=go(id);
      if(dest===id)b.className="next-stop";routes.append(b);
    }
    if(city)button("shop-"+zone,"Shop · "+shops["shop-"+zone].name);
    if(stop)button(stop,"Visit "+cities[stop].name);
    if(zone!=="zenith")button("zenith","Orbital station");
    if(living){
      for(const id of stops)if(id!==zone)button(id,(id===dest?"→ ":"")+cities[id].name+(v.endings[id]!==undefined?" ✓":""));
      if(city)button(city.world,"Land · "+city.planet);
      button("hub","Nexus");
      say(city?city.name+" / "+welcome(zone): "Meet Nova under the gold diamond. Light the relay for 25 CR once per shift. Meet another pilot here for a starburst. Beyond Nova, visit the amber star atlas on the left and the travel log on the right.");
    }
  }
  function talk(zone,exhibit){
    const c=cities[zone],origin=v.passenger,guest=cities[origin];
    const reply=(text,options=[])=>{
      say(text,options);
      $("terminal").scrollIntoView({block:"nearest"});
    };
    if(exhibit<0){
      reply("Star atlas · Select a city to hear its guide before you travel.",stops.map(id=>[cities[id].name,()=>{
        const city=cities[id];
        reply(city.guide+" · "+city.lore,[["Fly to "+city.name,go(id)],["Atlas",()=>talk(zone,-1)]]);
      }]));return;
    }
    if(exhibit>0){
      reply("Travel log · "+Object.keys(v.endings).length+" of 3 stories complete. Select a story to recall its ending or find your next passenger.",stops.map(id=>[cities[id].title,()=>{
        const city=cities[id],dest=origin===id?nextPort(id):id;
        reply(city.end[v.endings[id]]??(origin===id?city.guest+" is aboard.":city.guest+" is waiting in "+city.name+"."),
          [["Fly to "+cities[dest].name,go(dest)],["Travel log",()=>talk(zone,1)]]);
      }]));return;
    }
    if(!c){
      const bonus=lightRelay(state);
      reply("Nova · "+(bonus?"Relay online! +25 CR. ":"Your signal is already shining. ")+
        "Each shift lasts six hours. Pilots across the galaxy see the same host. Meet here online to combine your signals.",
        stops.map(id=>["Fly to "+cities[id].name+" · "+cities[id].planet,go(id)]));return;
    }
    if(origin&&nextPort(origin)===zone){
      reply(c.guide+" · "+guest.arrival,guest.choices.map((choice,i)=>[choice,()=>{
        if(!arrive(state,zone,i))return;
        show(zone);reply(guest.end[i]+" +75 CR.",[["Meet "+c.guide,()=>talk(zone)]]);
      }]));return;
    }
    const options=[];
    for(const id of stops){
      const a=v.accords[id];
      if(a?.to!==zone||a.choice!==null)continue;
      const mission=missions[id],route=mission.routes.find(r=>r.to===zone);
      options.push(["Resolve / "+mission.title,()=>reply(route.ask+" This decision is permanent.",[
        ...route.acts.map((act,i)=>{
          const t=terms[i];
          const changes=cities[id].name+" +"+t.home+", "+c.name+" "+(t.host>0?"+":"")+t.host;
          return [act+" / "+t.credits+" CR / "+changes,()=>{
            if(!signAccord(state,id,zone,i))return;
            show(zone);reply(route.ends[i]+" +"+t.credits+" CR. "+changes+".",[["Back",()=>talk(zone)]]);
          }];
        }),["Decide later",()=>talk(zone)]
      ])]);
    }
    const m=missions[zone],active=v.accords[zone];
    if(!active)options.push(["Diplomacy / "+m.title,()=>reply(m.call+" Choose one permanent route.",[
      ...m.routes.map(r=>[r.label+" / "+cities[r.to].name,()=>{
        if(!sendEnvoy(state,zone,r.to))return;
        show(zone);boardUI.open=false;
        reply("Meet "+cities[r.to].guide+" in "+cities[r.to].name+" to decide the outcome.",[["Fly to "+cities[r.to].name,go(r.to)]]);
      }]),["Maybe later",()=>talk(zone)]
    ])]);
    else if(active.choice===null)options.push([m.title+" / Fly to "+cities[active.to].name,go(active.to)]);

    if(!origin&&v.endings[zone]===undefined)options.push(["Hear "+c.guest+"'s request",()=>reply(c.guest+" · "+c.request,[
      ["Take aboard",()=>{
        if(!board(state,zone))return;
        show(zone);const dest=nextPort(zone);
        reply(c.guest+" is aboard. Find "+cities[dest].guide+" in "+cities[dest].name+".",[["Fly to "+cities[dest].name,go(dest)]]);
      }],["Maybe later",()=>talk(zone)]
    ])]);
    if(origin)options.push(["Continue to "+cities[nextPort(origin)].name,go(nextPort(origin))]);
    if(v.endings[zone]!==undefined)options.push(["Read the ending",()=>reply(c.end[v.endings[zone]],[["Back",()=>talk(zone)]] )]);
    options.push(["Explore "+c.planet,go(c.world)]);
    reply((reputation(v,zone)?welcome(zone)+" ":c.guide+" / ")+c.lore,options);
  }
  function update(zone,linked){
    const {host,until,epoch}=festival();
    const minutes=Math.ceil((until-Date.now())/60000);
    const status=zone==="zenith"?(linked?"✦ Starburst · "+linked+" pilots":state.voyage.last>=epoch?"Relay lit":"Light the relay"):"Rendezvous at Zenith";
    const label=cities[host].name+" shift · "+Math.floor(minutes/60)+"h "+minutes%60+"m · "+status;
    if($("shift").textContent!==label)$("shift").textContent=label;
  }
  return {show,talk,update,rank:()=>rank};
}
