import {worlds} from "./atlas.js";
import {curriculum} from "./guide.js";
import {fieldRegions,worldHash} from "./biomes.js";
import {signalPoint,hasSiteSignal} from "./website-beacons.js";
import {sites,SURFACE_LIMIT} from "./field-guide.js";

const entries=new Map(worlds.map(world=>[world.id,world]));
const networkNotes={
  "learn-with-hatty":[
    ["The source trail","A primary source is the original evidence, not a summary of it. If five articles all point to the same report, they’re five retellings, not five independent confirmations."],
    ["Teach it back","After a tutorial, try explaining the idea in plain words without looking at your notes. The part you can’t explain yet tells you what to review."],
    ["A fair test","Change just one thing at a time. If a new setting and a new device both enter the test together, it’s hard to tell which one changed the result."],
  ],
  "hattys-news":[
    ["Two clocks","Publication time and event time describe different things. A story posted today may explain something that happened years ago. Check both dates before treating it as breaking news."],
    ["One wire, many headlines","Several outlets may publish the same wire report. Look for independently gathered evidence before counting those headlines as separate confirmations."],
    ["Fact or forecast?","An earnings figure reports what happened; a target price estimates what might happen. Watch for terms like ‘expects’ and ‘could’ when comparing stories."],
  ],
  "token-tokens":[
    ["Reading the wick","A candle’s body spans the opening and closing prices. Its wicks extend to the high and low. The full candle describes one interval, not what will happen next."],
    ["The spread","The spread is the gap between the highest bid and the lowest ask. A chart’s last traded price doesn’t guarantee the price of your next trade."],
    ["Market-cap arithmetic","Market cap is typically the current price multiplied by circulating supply. It is not the total amount of money people have put into a token."],
  ],
  "hattys-gif-maker":[
    ["Timing the joke","Frame delay controls how long each frame stays on screen. Hold the reaction frame a little longer and the joke can land differently without adding new artwork."],
    ["The color budget","Each GIF color table can hold up to 256 entries. Gradients may show bands or a speckled pattern as the encoder approximates colors outside that table."],
    ["A seamless loop","The movement from the last frame to the first matters as much as movement between adjacent frames. Compare those two frames to spot an abrupt jump."],
  ],
  openfocus:[
    ["A transparent pixel","A pixel can carry color and a separate opacity value. PNG can preserve partial transparency, which helps keep soft edges around a cutout."],
    ["Look at the edges","A background remover has to guess which pixels belong to the subject. Zoom in on hair or translucent edges, where the removed background and subject can blend together."],
    ["Crop or resize?","Cropping removes the area outside your selection. Resizing changes the pixel dimensions of the entire image you kept."],
  ],
  "quick-pad":[
    ["Why plain text travels well","Plain text stores characters without a font or a layout. That makes one note easy to reuse in a browser, an editor, or a script."],
    ["A backup is a second copy","Saving a note keeps it where you’re working. A backup is a separate copy you can use after the first one is lost or accidentally overwritten."],
    ["Search-friendly notes","The future you will remember the project name more easily than the day you wrote the note. Add that name to your heading so search can find it."],
  ],
  "local-cast":[
    ["Peers and signaling","Before devices can share directly, they need to find each other and agree how to connect. The messages that set up that connection are called signaling."],
    ["Lag versus throughput","Throughput tells you how much data moves per second. Latency is the wait for data to arrive. Screen sharing can feel delayed even when a big file copies quickly."],
    ["Copy or live stream?","A file transfer aims to deliver a complete copy. A live stream needs its next moment to arrive on time, so it may lower quality rather than pause for every late part."],
  ],
};
const sectorNotes={
  CREATOR:["Show the whole process","Keep an original before editing. Compare it side by side with the result to see what changed and what the tool chose for you."],
  BLOCKCHAIN:["Read-only first","A public explorer lets you follow a transaction without signing anything. Inspect patterns there before trying to move funds."],
  AI:["Compare, don’t just repeat","Keep the same input when testing two tools. Compare what each got right, what it missed, and how you checked the answer."],
  EDUCATION:["One claim, one check","Pick one claim to test rather than judging the whole explanation at once. Ask what you would expect to see if that claim were wrong."],
  PRIVACY:["Share the minimum","Check both the visible content and the metadata before sending a file. Share a test copy with only the information the recipient needs."],
  SOCIAL_MEDIA:["Track the original","A clip can hide what came before and after it. Find the original recording before using the clip as evidence of what someone meant."],
  GAMING:["Change one rule","Compare two runs with the same level and controls, changing just one rule. That helps show whether the rule or your own practice affected the outcome."],
  REWARDS:["Read the conditions","Compare time and limits as well as the payout headline. A reward you cannot withdraw is different from money already in your hands."],
  LABS:["Try a known sample","Start a tool test with a small input whose result you already know. It gives you a baseline before you try something unfamiliar."],
};
const reads=new Set(),storageKey="hatty.hidden-signals.v1";
try{
  const data=JSON.parse(localStorage.getItem(storageKey)??"[]");
  if(Array.isArray(data))for(const value of data)if(typeof value==="string"&&value.length<90)reads.add(value);
}catch{}
const key=(id,i)=>id+"/"+i;
export const hasReadSignal=(id,i)=>reads.has(key(id,i));
const nearRange=5.5;
export const SIGNAL_SCAN_RANGE=nearRange;
export function signalNotes(id){
  const world=entries.get(id);
  if(!world)return [];
  if(Object.hasOwn(networkNotes,id))return networkNotes[id];
  const course=curriculum[id];
  return [
    [course?.choices?.[course.answer]??world.label,course?.fact??world.desc??"Look at the visible clues before drawing a conclusion."],
    sectorNotes[world.sector]??["Compare two accounts","Look for the original source and compare what each account says happened."],
    fieldRegions(id).map(({name,note})=>[name,note])[worldHash(id)%3],
  ];
}
export function hiddenSignalSites(id){
  const hash=worldHash(id),regions=fieldRegions(id);
  const avoid=[...sites.map(([x,z])=>({x,z})),{x:-6,z:9},{x:0,z:13},{x:15,z:14},{x:-17,z:14},{x:0,z:-23},...regions];
  if(hasSiteSignal(id))avoid.push(signalPoint(id));
  for(const [i,d] of [43,55].entries()){
    const a=worlds.findIndex(w=>w.id===id)*2.4+i*1.24;
    avoid.push({x:Math.sin(a)*d,z:-Math.cos(a)*d});
  }
  return signalNotes(id).map(([title,note],i)=>{
    const r=[28,74,114][i]+((hash>>>(i*6))&3);
    let angle=((hash>>>(i*7))&511)*Math.PI/256;
    const pos=()=>({x:r*Math.sin(angle),z:-r*Math.cos(angle)});
    let p=pos();
    for(let n=0;n<24&&avoid.some(a=>Math.hypot(p.x-a.x,p.z-a.z)<11);n++){angle+=Math.PI/12;p=pos();}
    if(r>=SURFACE_LIMIT-nearRange||avoid.some(a=>Math.hypot(p.x-a.x,p.z-a.z)<9))throw new RangeError("Signal placement on "+id);
    avoid.push(p);
    return {...p,title,note,i};
  });
}
export function surfaceSignalBriefings({restoreFocus}){
  const $=id=>document.getElementById(id);
  const dialog=$("hidden-signal-dialog");
  let visibleRestore=true;
  dialog.addEventListener("close",()=>{if(visibleRestore&&!dialog.open)restoreFocus();});
  return {
    show(id,site){
      if(dialog.open)return;
      const before=hasReadSignal(id,site.i);
      reads.add(key(id,site.i));
      let saved=true;
      try{localStorage.setItem(storageKey,JSON.stringify([...reads]));}catch{saved=false;}
      $("hidden-signal-kicker").textContent=before?"SIGNAL ARCHIVE":"HIDDEN SIGNAL DECODED";
      $("hidden-signal-title").textContent=site.title;
      $("hidden-signal-copy").textContent=site.note;
      $("hidden-signal-count").textContent=entries.get(id)?.label+" · "+signalNotes(id).filter((_,i)=>hasReadSignal(id,i)).length+"/3 signals decoded"+(saved?"":" · Saved for this visit only");
      visibleRestore=true;dialog.showModal();
    },
    close(){if(dialog.open){visibleRestore=false;dialog.close();}}
  };
}
