import {PLANETS_DATA,MOONS_DATA} from "./planets-data.js";

export const HATTY_NETWORK_ROUTE=Object.freeze([
  "learn-with-hatty","hattys-news","token-tokens","hattys-gif-maker","openfocus","quick-pad","local-cast",
]);
const briefings={
  "learn-with-hatty":["Start here for Hatty’s explainers and guides on technology, AI and crypto. It’s also the home base for the tools and websites Hatty builds.","Try this: pick a topic you’ve been curious about and start with a beginner guide."],
  "hattys-news":["A news dashboard for crypto, world news, and AI and tech. Browse the feed, open a story brief, and compare coverage from different sources.","Try this: open a story and compare its original sources before deciding what matters."],
  "token-tokens":["A crypto market dashboard with token prices, interactive charts, and market tools. A beginner view helps you get oriented before you dig into the details.","Try this: compare two time ranges on the same chart to see how the story changes."],
  "hattys-gif-maker":["Make and edit animated GIFs in your browser. Use video or images, adjust timing, then preview the loop before exporting.","Try this: make a tiny reaction GIF and change the frame delay to give it a better rhythm."],
  openfocus:["Hatty Focus is a browser-based photo editor. Use it to crop, adjust, or remove a background without opening a full desktop editor.","Try this: isolate a subject with background removal, then export a transparent image."],
  "quick-pad":["A lightweight browser notepad for quick thoughts, logs, and snippets. Back up your notes so you can take them with you.","Try this: jot down three things to explore next and export a backup."],
  "local-cast":["Share files, a screen, or media directly between connected devices using your browser. One device sends and the other receives.","Try this: connect two of your own devices and send a small test file."],
};
const websites=new Map();
for(const world of [...PLANETS_DATA,...MOONS_DATA]){
  if(!world.url||world.isSun)continue;
  try{
    const url=new URL(world.url);
    if(url.protocol==="https:")websites.set(world.id,{label:world.label,url:url.href,brief:briefings[world.id]?.[0]??world.desc??"",tip:briefings[world.id]?.[1]??""});
  }catch{}
}

export const hasSiteSignal=id=>websites.has(id);
// Reachable just beyond the landing site, but not in the same direction on every world.
export function signalPoint(id){
  let seed=0;
  for(const ch of id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
  const x=(seed%2===0?-1:1)*(6+((seed>>>3)%10)),z=-10-((seed>>>9)%10);
  return {x,z};
}

export function websiteHunt({enter,orbit,restoreFocus}){
  const key="hatty.website-beacons.v1";
  let found=new Set();
  try{
    const saved=JSON.parse(localStorage.getItem(key)??"[]");
    if(Array.isArray(saved))found=new Set(saved.filter(hasSiteSignal));
  }catch{}
  const $=id=>document.getElementById(id);
  const modal=$("website-beacon-dialog"),next=$("website-beacon-next"),lift=$("website-beacon-orbit"),lesson=$("website-beacon-lesson");
  let restore=true;
  const close=()=>{
    if(!modal.open)return;
    restore=false;modal.close();
  };
  modal.addEventListener("close",()=>{
    if(restore&&!modal.open)restoreFocus();
  });
  const count=()=>HATTY_NETWORK_ROUTE.filter(id=>found.has(id)).length;
  return {
    count,
    found:id=>found.has(id),
    close,
    scan(id,learn){
      const site=websites.get(id);
      if(!site||modal.open)return;
      const first=!found.has(id);
      found.add(id);
      let saved=true;
      try{localStorage.setItem(key,JSON.stringify([...found]));}catch{saved=false;}
      const network=HATTY_NETWORK_ROUTE.includes(id),total=HATTY_NETWORK_ROUTE.length;
      $("website-beacon-kicker").textContent=first?"SIGNAL FOUND":"SIGNAL ARCHIVE";
      $("website-beacon-title").textContent=site.label;
      $("website-beacon-brief").textContent=site.brief;
      $("website-beacon-tip").hidden=!site.tip;
      $("website-beacon-tip").textContent=site.tip;
      $("website-beacon-progress").textContent=(network
        ?(count()===total?"Hatty Network hunt complete · ":"Hatty Network beacons · ")+count()+"/"+total
        :"Website beacon recorded")+(saved?"":" · Saved for this visit only");
      const link=$("website-beacon-link");link.href=site.url;
      link.textContent="Visit "+site.label;
      const i=HATTY_NETWORK_ROUTE.indexOf(id);
      const remaining=HATTY_NETWORK_ROUTE.slice(i+1).concat(HATTY_NETWORK_ROUTE.slice(0,i+1));
      const nextId=remaining.find(id=>!found.has(id));
      next.hidden=!nextId;
      next.textContent=nextId?"Find next · "+websites.get(nextId).label:"";
      next.onclick=()=>{if(nextId){close();enter(nextId);}};
      lesson.hidden=!learn;
      lesson.onclick=()=>{if(learn){close();learn();}};
      lift.onclick=()=>{close();orbit(id);};
      restore=true;modal.showModal();
    },
  };
}
