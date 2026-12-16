import {courses} from "./atlas.js";
import {copilot} from "./copilot.js";
import {SECTORS} from "./planets-data.js";
import {AudioEngine as audio} from "./audio.js";
export const lessons={
  cardano:{name:"Cardano",artifact:"Consensus prism",rune:"Tide",
    question:"A public ledger is copied across many nodes. What helps those nodes agree on the history?",
    choices:["A faster display","A consensus protocol","A private bookmark"],answer:1,
    fact:"Consensus rules let independent nodes agree on a valid history."},
  "ai-hub":{name:"The AI Hub",artifact:"Synaptic seed",rune:"Dawn",
    question:"A model sorts photos using patterns learned from examples. What is the learning step called?",
    choices:["Training","Rendering","Compression"],answer:0,
    fact:"Training adjusts a model using examples. Using the trained model for a new photo is inference."},
  "privacy-gadgets":{name:"Privacy Gadgets",artifact:"Mirror shard",rune:"Dusk",
    question:"Two copies of a picture look identical. What extra information could one still contain?",
    choices:["A second screen","A larger monitor","Location metadata"],answer:2,
    fact:"Metadata can describe a photo’s location and date separately from the visible pixels."}
};
export const curriculum={...courses,...lessons};
export function journal(){
  let saved;
  try{saved=JSON.parse(localStorage.getItem("hatty.nexus.v1"));}catch{}
  const fragments=Object.keys(lessons).filter(id=>Array.isArray(saved?.fragments)&&saved.fragments.includes(id));
  const completed=Array.isArray(saved?.completed)?saved.completed:fragments;
  const book={completed:Object.keys(curriculum).filter(id=>completed.includes(id)),fragments,
    best:Number.isFinite(saved?.best)&&saved.best>0?saved.best:0, ending:!!saved?.ending,light:[0,1,2].includes(saved?.light)?saved.light:0,
    display:saved?.display!==false,unlocked:!!saved?.unlocked,
    save(){try{localStorage.setItem("hatty.nexus.v1",JSON.stringify(this));}catch{}},
    learn(id){if(!Object.hasOwn(curriculum,id)||this.completed.includes(id))return false;this.completed.push(id);this.save();return true;},
    collect(id){if(!Object.hasOwn(lessons,id)||this.fragments.includes(id))return false;
      this.fragments.push(id);this.save();return true;},
    decode(code){if(this.fragments.length!==3||code!=="Dawn Tide Dusk")return false;
      this.unlocked=true;this.save();return true;}
  };
  return book;
}
export function guide(planets,book,travel,open){
  const $=id=>document.getElementById(id),search=$("guide-search"),host=$("guide-answer");
  const button=(title,action)=>{const b=document.createElement("button");b.textContent=title;b.onclick=action;return b;};
  copilot(planets,book,travel,open);
  function results(){
    host.replaceChildren();
    const q=search.value.trim().toLowerCase();
    const hits=planets.map(p=>p.userData).filter(u=>{
      const sector=SECTORS[u.sectorKey];
      return [u.label,u.desc,u.category,sector.name,sector.shortName,u.labId?"playable labs":""].join(" ").toLowerCase().includes(q);
    }).sort((a,b)=>Number(b.label.toLowerCase().includes(q))-Number(a.label.toLowerCase().includes(q)));
    if(!hits.length)host.textContent="No matching world. Try a sector or a shorter search.";
    for(const u of hits.slice(0,8)){
      const row=document.createElement("article"),name=document.createElement("strong"),text=document.createElement("p");
      name.textContent=u.label;text.textContent=u.desc;
      row.append(name,text,button("Plot course",()=>travel(planets.find(p=>p.userData.id===u.id))));
      if(u.url)row.append(button("Visit website",()=>window.open(u.url,"_blank","noopener,noreferrer")));
      if(curriculum[u.id])row.append(button(book.completed.includes(u.id)?"Land · Learned":"Land & learn",()=>open("nexus",u.id)));
      if(window.speechSynthesis && window.SpeechSynthesisUtterance){
        row.append(button("Read aloud",()=>{
          if(audio.muted||!audio.volume)return;
          speechSynthesis.cancel();
          const voice=new SpeechSynthesisUtterance(u.label+". "+u.desc);
          voice.volume=audio.volume;
          const local=speechSynthesis.getVoices().find(v=>v.localService&&/^en/i.test(v.lang));
          if(local)voice.voice=local;
          speechSynthesis.speak(voice);
        }));
      }
      host.append(row);
    }
  }
  for(const topic of ["AI Hub","Cardano","Privacy","Playable labs","Gaming"]){
    $("guide-topics").append(button(topic,()=>{search.value=topic;results();}));
  }
  search.oninput=results;
  $("guide-nexus").onclick=()=>open("nexus");
  return ()=>{
    results();
    $("story").textContent=book.ending?"The Keepers heard your reply. Their constellation now belongs to you.":
      book.unlocked?"The rift is open. Choose The Echo in the Nexus and approach the last beacon.":
      book.fragments.length===3?"Return to the Nexus beacon. The Keepers’ message reads from sunrise, through the ocean, to sunset.":
      "“You are not the first.” Land at the three research sites in the Nexus. Scan each beacon to recover a word from the Keepers.";
    const list=$("collection");list.replaceChildren();
    for(const [id,item] of Object.entries(lessons)){
      const line=document.createElement("article");
      line.textContent=book.fragments.includes(id)?item.artifact+" · "+item.rune:"◇ "+item.name+" · Missing";
      list.append(line);
    }
    const summary=document.createElement("div");
    summary.textContent="Lessons completed · "+book.completed.length+" / "+Object.keys(curriculum).length;
    list.append(summary);
    if(book.ending){
      const award=document.createElement("div");
      award.textContent="✦ Keeper’s constellation";
      list.append(award);
    }
  };
}
