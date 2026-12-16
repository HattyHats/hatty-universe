export function advice(input,book,worlds,previous){
  const q=input.toLowerCase(),words=q.match(/[a-z0-9]+/g)||[];
  if(/rover|driving|drive on/.test(q))return {page:"nexus",zone:"cardano",text:"After touchdown select Drive rover or press R. W and S drive forward and reverse, A and D steer. Release to brake. Pick a sample or cave to track."};
  if(/passenger|star ferryman|zenith|cantus|mirra|kora/.test(q)&&!/shop|merchant/.test(q))return {page:"nexus",zone:"zenith",text:"Visit Zenith and choose a city. Approach the gold diamond, talk to the guide and accept a passenger. Take them to the highlighted city and speak to its guide."};
  if(/shop|shopkeeper|merchant/.test(q)&&!/freight/.test(q))return {page:"nexus",zone:"mirra",text:"In Mirra, choose Shop or approach the gold doorway on the right. Walk to Mara and press E to sell samples or buy equipment."};
  if(/journal|photo album|field note/.test(q))return {page:"nexus",text:"Use Photo in Nexus, then open Journal to add notes or download your pictures. Your album holds 12 photos on this browser."};
  if(/echo hunter|passage|seal|archive/.test(q))return {page:"nexus",zone:"cardano",text:"Study a cave relic, then select each passage in turn. Move forward through the junction and press E at each seal. Record both seals in one cave to earn Echo hunter."};
  if(/colony council|diploma|ambassador|trade route|housing wing|intercolony|colonies/.test(q))return {page:"colonies",text:"Choose a settlement in Colonies to meet its ambassador. Reach 20 trust to build housing. With two settlements, send a local sample and settle the delivery after 30 seconds."};
  if(/base camp|build a base|settlement|habitat|harvester|visit code/.test(q))return {page:"nexus",text:"Land on any world and collect a sample. Open Build base and spend one sample per structure. Your bases and the visit code box are at the top of Nexus."};
  if(/market|cargo|galactic credits|outfitter|extractor|survey lens/.test(q))return {page:"market",text:"Sell samples and relic shards in the Market. First-time lesson answers earn 50 CR, daily freight pays 90 CR and surface samples regrow at midnight. Buy and equip new ships at Outfitters."};
  if(/cave|deep explorer|relic|wildlife|herd|weather|snowfall/.test(q))return {page:"nexus",text:"Land on a research world. Use Spot to face the herd or Wait to change the weather. Select the cave, walk beyond the ruins and press E at the entrance. Study the relics on Cardano, The AI Hub and Privacy Gadgets for Deep explorer."};
  if(/field naturalist|sample|landing|surface|ruins/.test(q))return {page:"nexus",text:"Choose Land in the Nexus destination menu. Track samples in the field guide, follow the white ring, then press E or tap Collect. Ancient ruins leads back to the beacon."};
  if(/alien|first contact|\bvey\b|freight|merchant|derelict|kestrel/.test(q))return {page:"nexus",text:"Open the Nexus concourse. Follow First contact to the Kestrel and press R near its recorder. Freight offers one merchant delivery each day."};
  if(/fleet|starfall|formation|survey beacon/.test(q))return {page:"fleet",text:"Press L to create a fleet or join with a six-character code. Warp to the selected beacon and scan with another pilot. Survey all three sites to earn Starfall."};
  if(/radio|supernova|ion veil|meteor|sky event|solar tide/.test(q))return {page:"radio",text:"Press G in flight for Galactic Radio. Tune news, music or rescue broadcasts. Choose a sky event for a six-second countdown."};
  if(/aurora|wayfarer|distress|dock|rescue|safe passage/.test(q))return {page:"nexus",text:"Check Channel 07 at the Nexus. Approach Port Aurora and use R or tap the docking prompt. Follow Wayfarer’s signal, send a route and dock again to earn Safe passage."};
  if(/race|racing|sprint|boost/.test(q))return {page:"orbit",text:"Orbit Sprint has 12 gates. Steer with WASD or drag. Hold Space or Boost on straight stretches. A missed gate adds three seconds."};
  if(/echo|hidden realm|fragment|rune|signal|mystery|artifact|keeper|what next/.test(q)){
    const left=["cardano","ai-hub","privacy-gadgets"].filter(id=>!book.fragments.includes(id));
    return {page:"nexus",zone:left[0]||(book.unlocked?"echo":"hub"),text:left.length?
      "You have "+book.fragments.length+" of 3 words. Land on "+({"cardano":"Cardano","ai-hub":"AI Hub","privacy-gadgets":"Privacy"})[left[0]]+", walk to the ring and press E or Scan.":book.ending?
      "Your observatory displays the Keepers’ constellation. You can revisit The Echo.":book.unlocked?
      "Scan the beacon under the twin suns of The Echo.":"Go to the Nexus ring. Read your three words in the order sunrise, ocean, sunset."};
  }
  if(/cockpit|paint|hangar|customiz|view|intro|my ship/.test(q))return {page:"ship",text:"Drag your ship to rotate it in the Hangar. Choose a frame, paint and exhaust. Press V in flight to cycle camera views."};
  if(/controls|how (do i|to) fly|photo/.test(q))return {page:"ship",text:"Move with WASD in flight. Press V for cameras, P for Photo mode and M for the Flight deck."};
  if(/station|nexus|prism run|star relay/.test(q))return {page:"nexus",text:"Choose a destination in the Nexus. Two connected pilots at its central ring activate Star Relay. Your observatory is private."};
  const terms=words.filter(w=>w.length>=2&&!"the tell about me how are what where can you find and that for is to with world more want take go show".split(" ").includes(w));
  const ranked=worlds.map(p=>{
    const name=p.label.toLowerCase(),desc=(p.desc||"").toLowerCase();
    const score=terms.reduce((s,w)=>s+(name.split(/[^a-z0-9]+/).includes(w)?10:name.includes(w)?4:desc.split(/[^a-z0-9]+/).includes(w)?1:0),0);
    return {p,score:score+(terms.includes(p.id)?7:0)};
  }).sort((a,b)=>b.score-a.score);
  const world=/take me there|go there|more about (it|that)/.test(q)?previous:ranked[0]?.score?ranked[0].p:null;
  return world?{world,text:world.label+" · "+world.desc}:{text:"Try asking about Cardano, camera views, racing or the lost signal."};
}

export async function bitcoin(fetcher=fetch){
  const get=async path=>{
    const ctrl=typeof AbortController==="function"?new AbortController():null;
    const timer=ctrl?setTimeout(()=>ctrl.abort(),8500):null;
    try{
      const response=await fetcher("https://mempool.space/api/"+path,{...(ctrl?{signal:ctrl.signal}:{}),cache:"no-store",referrerPolicy:"no-referrer"});
      if(!response.ok)throw Error("Feed unavailable");
      return await response.json();
    }finally{if(timer)clearTimeout(timer);}
  };
  const [height,fees]=await Promise.all([get("blocks/tip/height"),get("v1/fees/recommended")]);
  if(!Number.isSafeInteger(height)||height<1||!Number.isFinite(fees?.halfHourFee)||fees.halfHourFee<0)throw Error("Missing data");
  return "Block "+height.toLocaleString("en-US")+" · 30 min estimate "+fees.halfHourFee+" sat/vB";
}

export function copilot(worlds,book,travel,open){
  const $=id=>document.getElementById(id),reply=$("pilot-reply"),input=$("pilot-query");
  let previous,session,turns=0;
  const model=globalThis.LanguageModel;
  if(model?.availability)model.availability().then(status=>{
    $("pilot-opt").hidden=status!=="available";
  }).catch(()=>{});
  $("pilot-ask").onsubmit=async e=>{
    e.preventDefault();
    const q=input.value.trim();if(!q)return;
    const result=advice(q,book,worlds.map(p=>p.userData),previous);
    previous=result.world||previous;
    let answer=result.text;
    const submit=e.currentTarget.querySelector("button");
    if($("pilot-ai").checked){
      submit.disabled=true;reply.textContent="Thinking on this device…";
      try{
        if(session&&turns>=4){session.destroy?.();session=null;turns=0;}
        session??=await model.create();
        turns++;
        const response=await session.prompt("You are Hatty’s Universe flight guide. Give two short plain-text sentences using only these flight notes. If unsure suggest another topic. Notes: "+answer+" Question: "+q);
        if(response.trim())answer="On-device AI · "+response.trim();
      }catch{session?.destroy?.();session=null;turns=0;answer="AI unavailable. "+answer;}
      finally{submit.disabled=false;}
    }
    reply.textContent=answer;
    if(result.page||result.world){
      const b=document.createElement("button");b.type="button";
      b.textContent=result.world?"Plot course":"Open "+({orbit:"Race",ship:"Hangar",nexus:"Nexus",radio:"Radio",fleet:"Fleet",market:"Market",colonies:"Colonies"})[result.page];
      b.onclick=()=>result.world?travel(worlds.find(p=>p.userData===result.world)):open(result.page,result.zone);
      reply.append(b);
    }
  };
  $("chain-read").onclick=async e=>{
    const b=e.currentTarget,out=$("chain-result");
    b.disabled=true;out.textContent="Contacting mempool.space…";
    try{out.textContent=await bitcoin()+" · mempool.space · "+new Date().toLocaleTimeString();}
    catch{out.textContent="Network data unavailable. Try again when connected.";}
    finally{b.disabled=false;}
  };
}
