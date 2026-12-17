import {regionalRelief} from "./biomes.js";
export const biomes={
  cardano:{name:"Meridian Vale",sky:0x183b93,haze:0xffcf9d,soil:0x285867,ridge:0x557592,leaf:0x28cca3,glow:0xffbb67,
    samples:["Amberite","Tide fern","Cloud opal"]},
  "ai-hub":{name:"Lattice Basin",sky:0x2c155f,haze:0xff9785,soil:0x66344c,ridge:0xbd6460,leaf:0xec72bb,glow:0x73fbff,
    samples:["Signal quartz","Ember bloom","Prism ore"]},
  "privacy-gadgets":{name:"Veil Highlands",sky:0x052541,haze:0x75e7c9,soil:0x194d42,ridge:0x347b77,leaf:0x76b1ff,glow:0xe9ff8c,
    samples:["Mirror salt","Veil moss","Jade glass"]}
};
export const SURFACE_LIMIT=146;
export const sites=[[0,0],[0,7],[12,-6],[-14,-13]];
export const sampleIds=Object.keys(biomes).flatMap(id=>[1,2,3].map(i=>id+"/"+i));
export function elevation(x,z,zone){
  const d=Math.hypot(x,z);
  const wave=Math.sin(x*.19+z*.07)*Math.cos(z*.16)+.32*Math.sin(x*.42-z*.34);
  const hills=Math.max(0,Math.min(1,(d-59)/37));
  const rim=Math.max(0,Math.min(1,(d-62)/28));
  const ridge=ri=>ri*ri*(3-2*ri);
  const apron=Math.max(0,Math.min(1,(Math.hypot(x-15,z-14)-10)/3));
  const pool=Math.max(0,Math.min(1,(Math.hypot(x+17,z-14)-5)/2));
  return regionalRelief(x,z,zone)-.22*(1-pool)+pool*apron*Math.min(1,Math.max(0,(d-6)/12))*wave*1.25+ hills*(15+8*wave+6*Math.cos(x*.33+z*.21)+4*Math.sin(z*.58)*(1-rim*.72))+ridge(rim)*(5*Math.sin(x*.042-z*.036)+4*Math.cos(x*.053+z*.023));
}

export const habitats={
  cardano:{herd:"Suncrest",storm:"Rain squall",cave:"Ember Hollow",relic:"Sunstone heart"},
  "ai-hub":{herd:"Prismback",storm:"Dust storm",cave:"Resonant Deep",relic:"Singing geode"},
  "privacy-gadgets":{herd:"Mistwalker",storm:"Snowfall",cave:"Frost Grotto",relic:"Frost pearl"}
};

// Four 25-second watches with smooth transitions between light levels.
export function climate(seconds){
  const t=seconds%100,phase=Math.floor(t/25);
  const ease=v=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,v)));
  return {phase,day:1-ease((t-36)/16)+ease((t-74)/18),
    storm:ease((t-20)/9)*(1-ease((t-41)/9)),sun:Math.cos((t-12)*Math.PI/50)};
}
