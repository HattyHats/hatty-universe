export const events=[
  {id:"nova",name:"Supernova",seconds:19,warning:"Stellar collapse ahead. Watch for the expanding shock wave.",live:"The star has erupted. The outer shell is cooling into a nebula."},
  {id:"veil",name:"Ion veil",seconds:21,warning:"Charged particles inbound. Look above the flight path.",live:"An aurora is rippling across the shipping lanes."},
  {id:"meteor",name:"Meteor stream",seconds:10,warning:"Ice fragments approaching from starboard.",live:"The stream is crossing the flight path."},
  {id:"solar",name:"Solar tide",seconds:10,warning:"Port Aurora reports a surge at the Hatty Sun.",live:"A wave of plasma is expanding from the Hatty Sun."}
];

export const stations=[
  {frequency:"91.7",name:"Aurora News",tag:"Station reports",color:"#69f5df"},
  {frequency:"98.4",name:"Orbit FM",tag:"Music",color:"#bf9aff"},
  {frequency:"107.3",name:"Deep Signal",tag:"Rescue traffic",color:"#ffbb75"}
];
const dispatches=[
  "Bay 07 requests a pilot. Dock at Port Aurora to receive the encrypted call.",
  "Wayfarer has lost navigation. Follow the signal from the galaxy map and transmit a route.",
  "Wayfarer confirms reception. Return to Bay 07 and dock to close the rescue.",
  "Wayfarer is home. Its crew sends thanks to the pilot who brought them through the storm."
];
const headlines=[
  "Port Aurora has cleared the outbound lane. Watch for cargo ships crossing above the arrival corridor.",
  "The Keepers’ signal is still repeating. Pilots are comparing fragments from Cardano, AI Hub and Privacy.",
  "Orbit Sprint is open. The pace ship is holding a twenty-second lap across all twelve gates.",
  "Observatory crews report bright city lights on the night side of Cardano Planet.",
  "Nexus control is looking for two pilots to light the Star Relay. Meet at the central ring."
];
export function bulletin(channel,index,rescue){
  return channel===2?dispatches[rescue]||dispatches[0]:headlines[index%headlines.length];
}

// Only time spent in free flight advances the local event schedule.
export class BroadcastClock{
  constructor(){this.next=32;this.cursor=0;this.current=null;this.age=0;}
  start(id){
    const event=events.find(e=>e.id===id);
    if(!event)return;
    this.current=event;this.age=-6;this.cursor=(events.indexOf(event)+1)%events.length;
    return "warning";
  }
  stop(){this.current=null;this.age=0;this.next=90;}
  tick(dt,automatic){
    if(!this.current){
      if(automatic&&(this.next-=dt)<=0)return this.start(events[this.cursor].id);
      return;
    }
    const before=this.age;
    this.age+=dt;
    if(this.age>=this.current.seconds){this.stop();return "end";}
    if(before<0&&this.age>=0)return "live";
  }
}
