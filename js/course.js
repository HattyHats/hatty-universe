export const course=[[0,0],[9,4],[16,-5],[3,-8],[-10,-3],[-14,7],[0,9],[13,2],[5,-9],[-10,-6],[-12,5],[0,0]];
export const spacing=96;
export function newRun(){
  return {x:0,y:0,vx:0,vy:0,distance:0,speed:0,next:0,hits:0,elapsed:0,penalty:0,done:false};
}
// Small integration steps keep a low frame rate from skipping a gate.
export function advance(r,dt,x,y,boost){
  while(dt>0&&!r.done){
    const h=Math.min(dt,1/100);

    r.speed=boost?72:48;
    const step=Math.min(h,((r.next+1)*spacing-r.distance)/r.speed);
    // Only consume the time actually flown. Carry the rest across a gate.
    dt-=step;
    r.elapsed+=step;
    r.vx+=(x*23-r.vx)*step*9;r.vy+=(y*19-r.vy)*step*9;
    r.x=Math.max(-23,Math.min(23,r.x+r.vx*step));
    r.y=Math.max(-16,Math.min(16,r.y+r.vy*step));
    r.distance+=step*r.speed;
    if(r.distance+1e-7>=(r.next+1)*spacing){
      const [gx,gy]=course[r.next++];
      if(Math.hypot(r.x-gx,r.y-gy)<=6)r.hits++;
      else r.penalty+=3;
      r.done=r.next===course.length;
    }
  }
}
