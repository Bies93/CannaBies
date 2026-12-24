import { airGLSL } from './surfaces'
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
void main(){
 vec3 r=normalize(worldPos-eye);
 vec3 sun=normalize(vec3(-.847,.11,.526));
 float clockAngle=.0053*sin(clock*.036);
 vec3 c;
 if(r.y>=0.){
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
  vec3 light=atmosphere(normalize(refl));
  vec3 deep=vec3(.074,.262,.384);
  float foam=noise(q*vec2(.21,1.33)+slope*1.37-clock*.184);
  float f=.048+.765*pow(1.-clamp(dot(n,-r),.0,1.),3.);
  vec3 crest=vec3(.059,.631,.568);
  vec3 water=mix(deep,crest,fade*foam*foam*.59);
  c=mix(water,light*vec3(.666,.838,.971),f);
  float path=max(0.,dot(refl,sun));
  float sunGlitter=pow(path,214.)*(.46+.76*smoothstep(.39,.79,foam));
  c+=vec3(1.,.64,.321)*(sunGlitter+.149*pow(path,43.));
  c+=vec3(.782,.828,.74)*smoothstep(.788,.948,foam+dot(slope,slope))*fade*.48;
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
  vec3 edge=vec3(.471,.519,.599);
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
   vec3 tint=vec3(.661,.533,.588);
   float mass=1.-smoothstep(edge-.012,edge+.01,r.y);
   c=mix(c,tint,mass*(.332+.172*shelf)*smoothstep(-.001,.008,r.y));
   float nearLine=exp(-92.*abs(r.y));
   c=mix(c,tint,nearLine*.438);
   c+=vec3(.026,.017,.007)*exp(-202.*abs(edge-r.y))*cloud;
 }
 if(omen.w>.5){
   float blue=smoothstep(.02,.58,abs(r.y));
   float luma=dot(c,vec3(.3,.56,.14));
   c=c*mix(vec3(.82,.77,.876),vec3(.28,.365,.552),blue)+vec3(.04,.032,.082)*luma;
   c+=vec3(.137,.042,.019)*exp(-abs(r.y-.11)*12.)*luma;
   if(r.y>.135){
     vec2 sky=r.xz*145./(1.+r.y);
     vec2 cell=floor(sky);
     float star=hash(cell);
     float pulse=.69+.31*sin(clock*1.49+star*780.);
     c+=vec3(.9,.91,1.)*pulse*step(.987,star)*smoothstep(.135,.43,r.y)*(1.-smoothstep(.045,.15,length(fract(sky)-.5)));
   }
 }
${eclipseSky}
 c+=(hash(gl_FragCoord.xy)-.5)*.0053;
 gl_FragColor=vec4(c,1.);
}`
