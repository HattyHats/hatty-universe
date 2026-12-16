import {climate} from "./field-guide.js";

// Shared wall time keeps each city in step with its valley. Wait changes only this pilot's view.
const offsets=new Map();
export function skyClock(index,now=Date.now()){
  return ((now/1000+index*37+(offsets.get(index)||0))%100+100)%100;
}
export function waitForSky(index,now=Date.now()){
  const {next}=conditions(skyClock(index,now));
  offsets.set(index,(offsets.get(index)||0)+next-skyClock(index,now));
}
export function conditions(t){
  const {day,storm}=climate(t);
  const stage=t<23?0:t<41?1:t<50?2:t<76?3:4;
  // Lengthen the daylight arc so the sun meets both twilight watches.
  const angle=(t-12.5-5.5*Math.cos((t-39)*Math.PI/50))*Math.PI/50;
  const sun=Math.cos(angle);
  const warmth=Math.max(0,1-Math.abs(sun)*2.4);
  const shelter=Math.max(storm,1-day);
  return {t,day,storm,stage,sun,warmth,shelter,east:-Math.sin(angle),
    next:[32,44,62,82,9][stage]};
}
export function traffic(t){
  const u=t%25;
  const ease=x=>x*x*(3-2*x);
  const height=u<8?ease(1-u/8):u<16?0:ease((u-16)/9);
  return {height,depart:u>=16,docked:u>=8&&u<16};
}
