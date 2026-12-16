import {shops} from "./bazaar.js";
import {cities,stops,nextPort,arrive,board,festival,lightRelay} from "./voyage.js";
import {nation} from "./council.js";
const $=id=>document.getElementById(id);
export function transit(state,enter,say){
  const v=state.voyage;
  const go=id=>()=>enter(id);
  function show(zone){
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
      say(city?city.name+" · "+cities[zone].title+". Meet "+city.guide+" in the plaza.": "Meet Nova under the gold diamond. Light the relay for 25 CR once per shift. Meet another pilot here for a starburst. Beyond Nova, visit the amber star atlas on the left and the travel log on the right.");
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
    reply(c.guide+" · "+c.lore,options);
  }
  function update(zone,linked){
    const {host,until,epoch}=festival();
    const minutes=Math.ceil((until-Date.now())/60000);
    const status=zone==="zenith"?(linked?"✦ Starburst · "+linked+" pilots":state.voyage.last>=epoch?"Relay lit":"Light the relay"):"Rendezvous at Zenith";
    const label=cities[host].name+" shift · "+Math.floor(minutes/60)+"h "+minutes%60+"m · "+status;
    if($("shift").textContent!==label)$("shift").textContent=label;
  }
  return {show,talk,update};
}
