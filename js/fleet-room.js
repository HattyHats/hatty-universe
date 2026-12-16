// The relay and the offline tab host use identical survey and event rules.
export const sites=[
  {name:"Saffron Reach",point:[-144,86,370],event:"nova",label:"Supernova",color:"#ffac69"},
  {name:"Mirage Drift",point:[362,179,48],event:"veil",label:"Ion veil",color:"#60f4df"},
  {name:"Glass Passage",point:[-236,145,-155],event:"meteor",label:"Meteor stream",color:"#c3a2ff"}
];
export function fleetCode(){
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({length:6},()=>alphabet[Math.floor(Math.random()*alphabet.length)]).join("");
}
export function inRange(pos,index){
  const site=sites[index];
  if(!site)return false;
  const [x,y,z]=site.point;
  return !!pos&&[pos.x,pos.y,pos.z].every(Number.isFinite)&&!pos.nexus&&!pos.combat&&
    Math.hypot(pos.x-x,pos.y-y,pos.z-z)<=72;
}
export function fleetService(send,now=Date.now){
  const rooms=new Map(),membership=new Map();
  const fail=(peer,error)=>send(peer,{type:"fleet",error});
  function snapshot(room){
    const {code,index,completed,show}=room;
    const members=Array.from(room.members.values(),m=>({id:m.id,name:m.name,slot:m.slot,here:m.here,scan:m.scan,credited:!!m.credited}));
    const state={type:"fleet",code,index,completed:[...completed],members,show,stamp:now()};
    for(const peer of room.members.keys())send(peer,state);
  }
  function leave(peer){
    const room=membership.get(peer);
    if(!room)return;
    membership.delete(peer);room.members.delete(peer);
    if(room.members.size)snapshot(room);
    else rooms.delete(room.code);
  }
  function presence(peer,p){
    const room=membership.get(peer);
    if(!room)return;
    const member=room.members.get(peer),here=inRange(p,room.index);
    const name=String(p.name||member.name).slice(0,20);
    member.pos=p;member.seen=now();
    if(here===member.here&&name===member.name)return;
    member.name=name;member.here=here;
    if(!here)member.scan=false;
    snapshot(room);
  }
  function handle(peer,msg){
    let room=membership.get(peer);
    const {action}=msg;
    if(action==="hello"){send(peer,{type:"fleet",ready:true,stamp:now(),sent:msg.sent});return;}
    if(action==="leave"){leave(peer);send(peer,{type:"fleet",left:true});return;}
    if(action==="create"||action==="join"){
      if(room)return fail(peer,"Leave your current fleet first.");
      if(typeof msg.id!=="string"||!msg.id||msg.id.length>32)return fail(peer,"Pilot unavailable.");
      let code=String(msg.code||"").toUpperCase().trim();
      if(action==="create"){
        if(!/^[A-Z2-9]{6}$/.test(code))code=fleetCode();
        if(rooms.has(code))return fail(peer,"That code is in use. Try again.");
        room={code,index:0,completed:[],show:null,members:new Map()};rooms.set(code,room);
      }else room=rooms.get(code);
      if(!room)return fail(peer,"Fleet not found. Check your code and connection.");
      const people=[...room.members.values()];
      if(people.length>=6)return fail(peer,"Fleet full. Six pilots maximum.");
      if(people.some(m=>m.id===msg.id))return fail(peer,"Pilot already in this fleet.");
      const slot=[0,1,2,3,4,5].find(n=>!people.some(m=>m.slot===n));
      room.members.set(peer,{slot,id:msg.id,name:String(msg.name||"Explorer").slice(0,20),scan:false,here:false});
      membership.set(peer,room);snapshot(room);return;
    }
    if(!room)return fail(peer,"Join a fleet first.");
    const pilot=room.members.get(peer),lead=room.members.keys().next().value===peer;
    const launch=()=>{
      const site=sites[room.index];
      room.show={id:site.event,at:now()+6000,point:[...site.point],index:room.index};
    };
    if(action==="scan"){
      if(msg.index!==room.index||!pilot.here||now()-pilot.seen>6000)return fail(peer,"Fly to the active survey beacon first.");
      if(pilot.scan)return;
      pilot.scan=true;
      let count=0;
      for(const m of room.members.values()){
        if(now()-m.seen>6000)m.scan=m.here=false;
        if(m.scan)count++;
      }
      if(count>=2){
        for(const m of room.members.values())if(m.scan)m.credited=true;
        if(!room.completed.includes(room.index)){room.completed.push(room.index);launch();}
      }
    }else if(action==="route"){
      if(!lead)return fail(peer,"Only the captain can set a course.");
      if(!Number.isInteger(msg.index)||!sites[msg.index]||room.index===msg.index)return;
      room.index=msg.index;room.show=null;
      for(const m of room.members.values()){
        m.scan=false;m.credited=false;m.here=inRange(m.pos,room.index)&&now()-m.seen<=6000;
      }
    }else if(action==="replay"){
      if(!lead||!room.completed.includes(room.index))return fail(peer,"Complete this survey before replaying.");
      if(room.show&&now()<room.show.at+22000)return fail(peer,"Wait for the current event to finish.");
      launch();
    }else return;
    snapshot(room);
  }
  return {handle,presence,leave};
}
