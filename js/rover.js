import {drive} from "./exploration.js";
import {elevation} from "./field-guide.js";

// Paint in viewport coordinates after the world pass. The windshield stays attached
// to the edges even when a narrow display changes the camera's field of view.
export function rover(boost=false,zone){
  let active=false,velocity=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  return {
    get active(){return active;},
    toggle(on){active=on;velocity=0;},
    get velocity(){return velocity;},
    step(input,dt){const ratio=boost&&input>0?1.25:1;velocity=drive(velocity/ratio,input,dt)*ratio;return velocity;},
    brake(){velocity=0;},
    get speed(){return Math.round(Math.abs(velocity)*3.6)+" km/h"+(velocity<0?" REV":"");},
    draw(ctx,w,h,heading,{x,z}){
      const slope=elevation(x-Math.sin(heading),z-Math.cos(heading),zone)-elevation(x,z,zone);
      const flex=reduced.matches?0:Math.max(-1,Math.min(1,slope))*Math.abs(velocity)/16;
      drawCab(ctx,w,h,velocity,heading,flex);
    }
  };
}
export function drawCab(c,w,h,v,yaw,flex){
  const ink="#060e18",ice="#80f9ff",gold="#ffb352",speed=Math.abs(v);
  const bearing=(Math.round(-yaw*180/Math.PI)%360+360)%360;
  const H=Math.min(h*.29,w*.32,255),W=Math.min(w*.57,H*2.2);
  function shade(y,d,...colors){
    const g=c.createLinearGradient(0,y,0,y+d);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function plate(color,...coords){
    c.beginPath();c.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function text(label,x,y,size,color=ice){
    c.fillStyle=color;c.textAlign="center";c.font="bold "+size+"px monospace";c.fillText(label,x,y);
  }
  c.save();
  const u=Math.min(w*.047,h*.083);
  // Brushed canopy struts and inset running lights.
  for(const side of [1,-1]){
    c.save();if(side<0){c.translate(w,0);c.scale(-1,1);}
    const rail=c.createLinearGradient(0,0,u,0);
    ["#030710","#334d63","#0d1d30","#5e7885",ink].forEach((s,i)=>rail.addColorStop(i/4,s));
    plate(rail,0,0,2*u,0,u,h*.38,u*.53,h*.64,2*u,h,0,h);
    plate(ink,0,0,1.58*u,0,.54*u,h*.4,.18*u,h*.65,0,h*.6);
    plate(ice,.36*u,.54*h,.47*u,.54*h,.35*u,.62*h,.24*u,.62*h);
    c.restore();
  }
  const y=h-H+flex*H*.04;
  c.translate(w/2,y);
  const shell=shade(0,H,"#a5bfce","#405c70","#1d3044","#0b1725",ink);
  const trim=shade(0,H*.43,"#fff3ba","#f69938","#954320");
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    const e=w*.5;
    // Raised wheel arches, armor seams and recessed intake vanes.
    plate(ink,0,H*.43,e*.59,H*.05,e,H*.24,e,H*1.2,0,H*1.2);
    plate(shell,0,H*.49,e*.59,H*.08,e,H*.27,e,H*.86,0,H*.83);
    plate(trim,e*.59,H*.08,e*.7,H*.13,e*.9,H*.65,e*.72,H*.6);
    plate("#142537",e*.27,H*.4,e*.53,H*.15,e*.65,H*.52,e*.45,H*.64);
    for(let i=0;i<5;i++){
      const x=e*(.38+i*.026),a=H*(.35-i*.028);
      plate("#688193",x,a,x+e*.016,a-H*.017,x+e*.12,H*.52,x+e*.10,H*.535);
    }
    plate(ink,0,H*.74,e*.69,H*.46,e,H*.31,e,H*1.2,0,H*1.2);
    plate("#385062",0,H*.74,e*.69,H*.46,e,H*.31,e,H*.35,e*.69,H*.5,0,H*.78);
    plate(ice,e*.64,H*.55,e*.96,H*.393,e*.96,H*.411,e*.64,H*.57);
    c.restore();
  }
  c.translate(0,h-y-H);c.scale(W/400,H/200);
  plate("#668296",-296,208,-210,104,-157,45,157,45,210,104,296,208);
  plate(shade(50,150,"#263d54",ink,"#19283a"),-295,210,-156,50,156,50,295,210);
  plate(ink,-233,194,-146,62,146,62,233,194);
  plate(shade(64,125,"#0e3644","#05121f"),-225,190,-143,66,143,66,225,190);
  for(let i=0;i<25;i++){
    c.fillStyle=i<Math.ceil(speed/16*25)?(i>18?gold:ice):"#274955";
    c.fillRect(-177+i*14.3,167,11,12);
  }
  text(String(Math.round(speed*3.6)).padStart(2,"0"),0,150,78,"#efffff");
  text(v<0?"REV":speed?"DRV":"P", -120,133,30,gold);
  text("KM/H",120,132,23);
  text("HDG  "+String(bearing).padStart(3,"0")+"°",0,88,20);
  c.restore();
}
