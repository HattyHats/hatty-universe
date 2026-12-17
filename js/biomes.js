// Authored landscapes for the Hatty Network, with seeded families elsewhere.
// Geography is kept independent from orbit artwork and the UI.
const network={
  "learn-with-hatty":["Lanternwood",0x244772,0xffc79c,0x294c31,0x799e57,0x80be45,0xffdc90,0,0,"Lanternback","grove"],
  "local-cast":["Signal Coast",0x16577c,0x97daf1,0x386d84,0x6eb4bf,0x52d1ae,0x9dffff,1,1,"Tide Skimmer","coast"],
  "hattys-news":["Dispatch Badlands",0x522e62,0xffb08a,0x76433b,0xd18157,0xe9ab76,0xffe09c,2,2,"Courier Kite","canyon"],
  openfocus:["Prism Gardens",0x44267c,0xffadc9,0x3c375d,0xb07bd2,0xe587ba,0xb9ffe8,3,3,"Prism Moth","garden"],
  "hattys-gif-maker":["Flipbook Dunes",0x422066,0xfca2bd,0x85315e,0xdc5985,0xffbc58,0x9ffff6,4,4,"Frame Hopper","dune"],
  "quick-pad":["Inkstone Tundra",0x202f61,0xc5dfff,0x7589a2,0xb6d3e7,0x94e1ff,0xecffff,5,5,"Ink Shell","tundra"],
  "token-tokens":["Ledger Caldera",0x3b1d41,0xf6b672,0x3a3035,0x876246,0xe09848,0xffd778,6,6,"Ledger Crawler","caldera"]
};

export function worldHash(id){
  let n=2166136261;
  for(const ch of id)n=Math.imul(n^ch.charCodeAt(0),16777619);
  return n>>>0;
}
const catalog=new Map();
export function geography(id=""){
  if(!catalog.has(id)){
    const hash=worldHash(id),a=network[id];
    const native={
      cardano:[0,0], "ai-hub":[3,3], "privacy-gadgets":[5,5]
    }[id];
    const [terrain,body]=a?a.slice(7,9):native||[hash%7,(hash>>>8)%7];
    catalog.set(id,Object.freeze({hash,terrain,body,origin:a?.[10],species:a?.[9],name:a?.[0],variant:((hash>>>16)%19)/18,
      palette:a&&{sky:a[1],haze:a[2],soil:a[3],ridge:a[4],leaf:a[5],glow:a[6]}}));
  }
  return catalog.get(id);
}
const edge=(n,lo,hi)=>{
  const u=Math.max(0,Math.min(1,(n-lo)/(hi-lo)));
  return u*u*(3-2*u);
};
// Smooth playable relief, retaining the landing path and old objectives.
export function regionalRelief(x,z,id){
  if(!id)return 0;
  const {terrain,variant,hash}=geography(id);
  const angle=(hash%6283)/1000,c=Math.cos(angle),s=Math.sin(angle);
  const u=x*c-z*s,v=z*c+x*s,d=Math.hypot(x,z);
  let h;
  switch(terrain){
    case 0: h=1.8*Math.sin(u*.10)*Math.cos(v*.15)+3.4*Math.sin(u*.046+v*.069);break;
    case 1: h=-3.7*Math.exp(-(((u-8*Math.sin(v*.10))/7)**2))+.8*Math.sin(v*.16);break;
    case 2: h=7.3*Math.tanh((Math.abs(u-6*Math.sin(v*.065))-13)*.115)+1.6*Math.sin(v*.14);break;
    case 3: h=2.1*Math.atan(Math.sin(v*.27)*2.4)+1.35*Math.cos(u*.21);break;
    case 4: h=3.7*Math.sin(u*.19+Math.sin(v*.12)*1.2)+1.1*Math.cos(u*.07-v*.28);break;
    case 5: h=2.4*Math.sin(u*.068+v*.08)+.78*Math.sin(u*.41+v*.17);break;
    default: h=8*Math.exp(-(((d-47+4*Math.sin(u*.13))/9)**2))-2.4*Math.cos(v*.18);break;
  }
  const anchors=[[0,0,5],[-6,9,5],[0,13,4],[0,7,1.7],[12,-6,2],[-14,-13,2],[-17,14,6],[15,14,11],[0,-23,4]];
  let mask=1;
  for(const [a,b,r] of anchors)mask=Math.min(mask,edge(Math.hypot(x-a,z-b),r,r+5));
  return h*mask*edge(d,10,25)*(.77+variant*.43);
}

// Each landing valley opens into a ring of larger, discoverable habitats.
const habitatZones=[
  [["Lantern Canopy","Tall lantern trees shade the grazers. Watch the light move through their leaves."],
   ["Fern Hollow","Young grazers gather beside the soft fern beds while the adults feed nearby."],
   ["Old-Growth Ridge","On this high ridge, seed-lights make the tree line visible even after sunset."]],
  [["Tidal Inlet","Tide skimmers bank low over the channels where ripples reveal small prey."],
   ["Shellbank","The sheltered bank gives smaller skimmers a place to turn out of the wind."],
   ["Sea-Stack Rookery","Skimmers ride air rising past these rock stacks before gliding low again."]],
  [["Windgate Mesa","Courier kites climb on rising air alongside the flat-topped stone towers."],
   ["Ochre Canyon","Layers in the canyon walls hold a record of older, buried dunes."],
   ["Blue Echo Pass","Kites turn across the gap on the currents funneling through these cliffs."]],
  [["Glassflower Meadow","Prism moths circle the light-catching blossoms in short, fluttering flights."],
   ["Mirror Terraces","Over time, crystalline layers grew into a stair-step of colorful terraces."],
   ["Prism Bowl","The sheltered bowl keeps the moths close to the flowers when the wind rises."]],
  [["Ribbon Dunes","Frame hoppers spring between coral fans rather than walking through loose sand."],
   ["Coral Flats","The fan-shaped growths slow the wind and shelter small hoppers."],
   ["Sunset Arches","The tall arches throw patches of shade across this far windward slope."]],
  [["Frost Shelf","Ink shells stay low, walking slowly as they cross the exposed ice."],
   ["Snowglass Basin","Thin ice needles stand out where the snow was cleared away by wind."],
   ["Blue-Ice Ridge","Packed blue ice holds the oldest layers on the high side of the ridge."]],
  [["Basalt Crown","Ledged basalt columns offer cover to the six-legged crawlers."],
   ["Ember Vents","The crawlers cluster around warm fissures when the rest of the plain cools."],
   ["Golden Rift","Mineral crystals mark a broken line across the caldera wall."]]
];
export function fieldRegions(id){
  const {terrain,hash}=geography(id);
  const heading=(hash%1801)/1000-.9;
  return habitatZones[terrain].map(([name,note],i)=>{
    const angle=heading+[-.68,.79,.13][i],r=[82,106,129][i]+((hash>>>(i*5))&3);
    return {name,note,x:r*Math.sin(angle),z:-r*Math.cos(angle)};
  });
}
