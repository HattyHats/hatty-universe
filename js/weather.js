import * as T from "three";
import {fauna} from "./atlas.js";
const tau=Math.PI*2;
export function makeSky(group,b){
  // The sky stays centered on the viewer as the lander passes through cloud cover.
  const sky=new T.Mesh(new T.SphereGeometry(290,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{east:{value:0},warm:{value:0},sun:{value:1},day:{value:1},zenith:{value:new T.Color(b.sky)},haze:{value:new T.Color(b.haze)}},
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform vec3 zenith,haze;uniform float sun,day,east,warm;
    void main(){
      vec3 d=normalize(dir);
      vec3 c=mix(haze,zenith,smoothstep(-.05,.66,d.y));
      float s=max(0.,dot(d,normalize(vec3(.18*east,.16+.49*sun,-1.))));
      c+=max(day,warm)*mix(vec3(1.,.76,.48),vec3(1.,.26,.06),warm)*(.55*pow(s,14.)+1.3*pow(s,220.)+2.*smoothstep(.997,.9974,s));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.renderOrder=-5;group.add(sky);return sky;
}
export function atmosphere({scene,group,b,zone,cam,sky,clouds=[],light,ambient,rnd=Math.random}){
  const habitat=fauna[zone],reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const coral=new T.Color(0xff7742),twilight=new T.Color(0x512059);
  const bolt=new T.Line(new T.BufferGeometry().setFromPoints(
    [[-12,34],[-9,27],[-11,26],[-6,19],[-8,18],[-3,9]].map(([x,y])=>new T.Vector3(x,y,-29))
  ),new T.LineBasicMaterial({color:0xeafaff,transparent:true,fog:false}));
  group.add(bolt);
  const snow=habitat.storm==="Snowfall",dust=habitat.storm==="Dust storm";
  const drops=new T.BufferGeometry(),verts=new T.Float32BufferAttribute(new Float32Array(900*6),3);
  drops.setAttribute("position",verts);
  const rain=new T.LineSegments(drops,new T.LineBasicMaterial({transparent:true,depthWrite:false,color:dust?0xffbc86:0xcbfaff}));
  rain.frustumCulled=false;group.add(rain);
  const stars=new T.BufferGeometry(),points=[];
  for(let i=0;i<1300;i++){
    const theta=tau*rnd(),y=rnd(),r=Math.sqrt(1-y*y);
    points.push(178*r*Math.sin(theta),178*y,178*r*Math.cos(theta));
  }
  stars.setAttribute("position",new T.Float32BufferAttribute(points,3));
  const field=new T.Points(stars,new T.PointsMaterial({color:0xe9faff,fog:false,size:.5,transparent:true,depthWrite:false}));
  group.add(field);
  const daylight=new T.Color(b.sky),horizon=new T.Color(b.haze),overcast=new T.Color(dust?0xa85e45:0x637794);
  const uniform=sky.material.uniforms;

  return {
    reset(){
      light.color.setHex(0xffe9cc);light.position.set(8,16,10);
      light.intensity=2.2;ambient.intensity=1.65;
    },
    update({t,storm,day,sun,east,warmth},time,landing=false){
      sky.position.copy(cam.position);
      const flash=!reduced.matches&&!dust&&!snow?storm*Math.pow(Math.max(0,Math.cos((t-32)*Math.PI/4)),90):0;
      const brightness=day*(1-storm*.68);
      uniform.zenith.value.setHex(0x020626).lerp(daylight,day).lerp(overcast,storm*.69);
      uniform.haze.value.setHex(0x232253).lerp(horizon,day).lerp(overcast,storm*.85);
      uniform.haze.value.lerp(coral,warmth*.89);
      uniform.zenith.value.lerp(twilight,warmth*.6);
      uniform.east.value=east;uniform.warm.value=warmth;
      bolt.visible=flash>.18;bolt.material.opacity=flash;
      uniform.sun.value=sun;uniform.day.value=brightness*(1-.9*storm);
      scene.fog.color.copy(uniform.haze.value);scene.fog.density=.011+.028*storm;
      light.intensity=.21+2*brightness+flash*1.5;
      ambient.intensity=.49+1.16*brightness+flash*.66;
      light.position.set(14*east,3+14*Math.max(0,sun),8);
      light.color.setHex(0xffe9cc).lerp(coral,warmth*.65);
      field.position.copy(cam.position);field.material.opacity=1-day;field.visible=day<.99;
      for(const cloud of clouds){
        cloud.visible=day>.04;
        cloud.position.x=Math.sin(time*.09+cloud.position.y)*16;
        cloud.material.uniforms.mist.value.copy(uniform.haze.value);
        cloud.material.uniforms.cover.value=day*(.65+.35*storm);
      }
      rain.visible=storm>.01&&!landing;
      if(!rain.visible)return;
      rain.position.copy(cam.position);rain.material.opacity=storm*(reduced.matches?.17:.56);
      for(let i=0;i<900;i++){
        const x=(i*13.723+time*(dust?7:1.35))%24-12+(snow?Math.sin(i+time*1.7)*.6:0);
        const y=11-(i*9.14+time*(snow?2:dust?.8:17))%18;
        const z=i*17.349%24-12;
        verts.setXYZ(2*i,x,y,z);
        verts.setXYZ(2*i+1,x+(dust?.33:.035),y-(snow?.12:dust?.07:.65),z);
      }
      verts.needsUpdate=true;
    }
  };
}
