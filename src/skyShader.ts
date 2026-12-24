import { airGLSL } from './surfaces'
import { moonDirection } from './lighting'
import { eclipseSky } from './eventLight'

// The same sky is used for distant reflection on the ocean and the curved glass.
export const skyFragment = `
precision highp float;
varying vec3 worldPos;
uniform vec3 eye;
uniform float clock;
uniform vec4 lighting;
uniform vec4 omen;
uniform sampler2D waterMirror;
uniform mat4 viewProjection;
${airGLSL}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec2 current(vec2 p,float t,float fade){
 mat2 wind=mat2(.84,.542,-.542,.84);
 vec2 f=p*vec2(.749,1.568);
 vec2 swell=vec2(noise(f+vec2(t*.48,-.41*t)),noise(wind*f+vec2(-t,.31*t)));
 vec2 chop=vec2(noise(f*3.1+t*1.11+swell),noise(f*5.2-t*1.43+swell));
 vec2 slope=(swell-.5)*vec2(.18,.263)+(chop-.5)*fade*vec2(.27,.36);
 if(lighting.z>1.5){
  vec2 ripples=vec2(noise(f*11.7+chop-t*1.7),noise(wind*f*16.1+swell+t*1.93));
  slope+=(ripples-.5)*.198*fade;
 }
 return slope;
}
// Shared bearing for the moon, its halo and the broken reflection at sea.
const vec3 moonDir=${moonDirection};
vec3 winterSky(vec3 ray,vec3 moon) {
 float elevation=max(0.,ray.y);
 float arc=length(ray-moon);
 float az=atan(ray.x,ray.z)*.15915494;
 vec3 cloud=texture2D(dusk,vec2(az+.807,1.-pow(asin(min(.9999,elevation))*.63661977,.538))).rgb;
 float wisps=smoothstep(-.21,.062,cloud.r-cloud.b);
 float veil=wisps*smoothstep(.02,.13,elevation);
 float haze=exp(-elevation*8.);
 vec3 sky=mix(vec3(.019,.032,.105),vec3(.067,.141,.32),exp(-elevation*2.7));
 sky+=vec3(.28,.101,.17)*haze+vec3(.115,.062,.021)*haze*haze;
 sky+=veil*vec3(.119,.118,.185)*cloud;
 vec2 grid=ray.xz/(1.+elevation)*131.;
 vec2 cell=floor(grid);
 float star=hash(cell);
 float radius=length(fract(grid)-.5);
 float pulse=.79+.21*sin(clock*1.14+star*780.);
 float spark=step(.987,star)*(1.-smoothstep(.0,.159,radius));
 spark+=step(.998,star)*.28*(1.-smoothstep(.04,.44,radius));
 sky+=mix(vec3(.65,.83,1.),vec3(1.,.912,.734),hash(cell+7.))*pulse*spark*
   smoothstep(.042,.23,elevation)*(1.-.86*veil);
 float halo=exp(-arc*9.4);
 sky+=vec3(.175,.338,.49)*halo+vec3(.26,.26,.29)*exp(-abs(arc-.037)*83.);
 // The lunar surface stays fixed in world space while the sky is sampled
 // by the main view, the water mirror and the central glass probe.
 if(arc<.045){
   vec3 tangent=normalize(cross(vec3(0.,1.,0.),moon));
   vec2 q=vec2(dot(ray,tangent),dot(ray,cross(moon,tangent)))/.038;
   float z=sqrt(max(0.,1.-dot(q,q)));
   vec2 p=q/(.64+.36*z)+3.78;
   float rock=noise(p*3.1)*.52+noise(p*8.2)*.28+noise(p*23.)*.2;
   float maria=smoothstep(.415,.718,rock);
   vec3 disk=mix(vec3(1.,.978,.846),vec3(.61,.71,.769),maria*.74);
   disk*=.845+.148*z-.092*q.x+.062*q.y;
   sky=mix(sky,disk+vec3(.047,.046,.054),1.-smoothstep(.036,.039,arc));
 }
 return sky;
}
void main(){
 vec3 r=normalize(worldPos-eye);
 bool night=omen.w>.5;
 vec3 moon=normalize(moonDir);
 vec3 sun=normalize(vec3(-.847,.11,.526));
 float clockAngle=.0053*sin(clock*.036);
 vec3 c;
 if(r.y>=0. && night){
   c=winterSky(r,moon);
 }else if(r.y>=0.){
   vec3 look=normalize(r+vec3(clockAngle,0.,.006*cos(clock*.032)));
   c=atmosphere(look);
   float d=distance(sun,look);
   float halo=exp(-d*17.);
   c+=vec3(.24,.148,.055)*halo+vec3(.241,.184,.103)*halo*halo;
   c+=vec3(.421,.481,.467)*(1.-smoothstep(.010,.014,d));
 } else {
  float depth=(eye.y+.245)/max(.0001,-r.y);
  vec2 q=eye.xz+r.xz*depth;
  float fade=1.-smoothstep(24.,150.,depth);
  vec2 slope=current(q,clock*.63,fade);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 refl=reflect(r,n);
  refl.y=abs(refl.y)*.71;
  vec3 light=night?mix(vec3(.221,.237,.41),vec3(.037,.099,.206),smoothstep(.01,.34,refl.y)):atmosphere(normalize(refl));
  vec3 deep=vec3(.074,.262,.384);
  float foam=noise(q*vec2(.21,1.33)+slope*1.37-clock*.184);
  float f=.048+.765*pow(1.-clamp(dot(n,-r),.0,1.),3.);
  vec3 crest=vec3(.059,.631,.568);
  vec3 water=mix(deep,crest,fade*foam*foam*.59);
  if(night)water*=vec3(.327,.29,.444);
  c=mix(water,light*vec3(.666,.838,.971),f);
  float path=max(0.,dot(refl,sun));
  float sunGlitter=pow(path,214.)*(.46+.76*smoothstep(.39,.79,foam));
  if(night){
    float glitter=max(0.,dot(normalize(refl),moon));
    float streak=pow(glitter,294.)*smoothstep(.27,.71,foam);
    c+=vec3(.729,.894,1.)*(streak+.129*pow(glitter,48.));
  }else c+=vec3(1.,.64,.321)*(sunGlitter+.149*pow(path,43.));
  c+=vec3(.782,.828,.74)*smoothstep(.788,.948,foam+dot(slope,slope))*fade*(night?.131:.48);
  // Evaluate the reflector at the undisturbed sea plane. Horizontal motion
  // is small. Vertical ripples scatter the wheel lights along the swell.
  if(lighting.z>2.5 && depth<159. && length(eye-vec3(0.,2.38,3.))>.27){
    vec4 clip=viewProjection*vec4(worldPos,1.);
    vec2 uv=clip.xy/clip.w*.5+.5;
    float shore=1.-smoothstep(54.,128.,depth);
    vec2 wake=slope*vec2(.057,.216)*(.44+.68*shore);
    wake.y+=(foam-.5)*.034;
    vec4 reflected=texture2D(waterMirror,uv+wake);
    reflected+=texture2D(waterMirror,uv+wake*.79+vec2(.002,-.009));
    reflected+=texture2D(waterMirror,uv+wake*1.12+vec2(-.001,.005));
    reflected*=.33333;
    float strength=.87*shore*(.69+.401*f);
    vec3 tint=vec3(.647,.795,.871);
    c=c*(1.-reflected.a*strength)+strength*tint*reflected.rgb;
  }
  vec3 edge=night?vec3(.142,.162,.286):vec3(.471,.519,.599);
  c=mix(c,edge,exp(30.*r.y)*.754);
 }
 // Marine stratus just above the horizon. Sample azimuth on the sphere
 // so that no seam appears when the camera rotates across the edge.
 if(abs(r.y)<.12){
   vec2 coast=r.xz*4.3+vec2(.0046*clock,11.);
   float shelf=noise(coast)*.62+noise(2.78*coast)*.26+noise(8.71*coast)*.12;
   float deck=.006+.032*shelf;
   vec2 bank=coast*3.47+vec2(0.,r.y*95.);
   float cloud=noise(bank)*.69+noise(bank*3.16)*.31;
   float edge=deck+.015*(cloud-.5);
   vec3 tint=night?vec3(.245,.173,.314):vec3(.661,.533,.588);
   float mass=1.-smoothstep(edge-.012,edge+.01,r.y);
   c=mix(c,tint,mass*(.332+.172*shelf)*smoothstep(-.001,.008,r.y));
   float nearLine=exp(-92.*abs(r.y));
   c=mix(c,tint,nearLine*.438);
   c+=vec3(.026,.017,.007)*exp(-202.*abs(edge-r.y))*cloud;
 }
${eclipseSky}
 c+=(hash(gl_FragCoord.xy)-.5)*.0053;
 gl_FragColor=vec4(c,1.);
}`
