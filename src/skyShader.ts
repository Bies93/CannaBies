import { airGLSL } from './surfaces'

// The same sky is used for distant reflection on the ocean and the curved glass.
export const skyFragment = `
precision highp float;
varying vec3 worldPos;
uniform vec3 eye;
uniform float clock;
uniform vec4 lighting;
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
 float night=lighting.x,day=lighting.y;
 vec3 r=normalize(worldPos-eye);
 vec3 sun=normalize(mix(vec3(-.847,.11,.526),vec3(.539,.234,.807),night));
 float clockAngle=.0053*sin(clock*.036);
 vec3 c;
 if(r.y>=0.){
   vec3 look=normalize(r+vec3(clockAngle,0.,.006*cos(clock*.032)));
   c=atmosphere(look,night,day);
   float d=distance(sun,look);
   if(night>.01){
    // Smooth moon halo in angular space instead of amplifying the last
    // few quantisation steps of the photograph around the lunar disc.
    float veil=.62*noise(look.xy*12.)+.29*noise(look.xy*28.+clock*.013)+.09*noise(look.xy*73.);
    c+=vec3(.11,.156,.246)*exp(-9.83*d)*(.886+.213*veil);
    c+=vec3(.035,.045,.066)*(veil-.4);
    float size=1.-smoothstep(.018,.021,d);
    vec3 surface=vec3(.886,.924,.963)*(.789+.192*noise(r.xy*220.)-.14*noise(r.xy*152.)+.13*noise(r.xy*85.));
    c=mix(c,surface,size)+vec3(.112,.127,.144)*exp(-d*16.);
    vec2 grid=look.xz/(1.+r.y)*480.;
    float dust=step(.994,hash(floor(grid)))*exp(-dot(fract(grid)-.5,fract(grid)-.5)*12.)*.37;
    c+=dust*smoothstep(.056,.57,r.y);
   } else if(day<.5)c+=vec3(.46,.305,.184)*exp(-d*24.)+.42*(1.-smoothstep(.011,.015,d));
 } else {
  float depth=(eye.y+.245)/max(.0001,-r.y);
  vec2 q=eye.xz+r.xz*depth;
  float fade=1.-smoothstep(24.,150.,depth);
  vec2 slope=current(q,clock*.63,fade);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 refl=reflect(r,n);
  refl.y=abs(refl.y)*.71;
  vec3 light=atmosphere(normalize(refl),night,day);
  vec3 deep=mix(vec3(.074,.262,.384),vec3(.225,.278,.303),day);
  deep=mix(deep,vec3(.034,.083,.117),night);
  float foam=noise(q*vec2(.21,1.33)+slope*1.37-clock*.184);
  float f=.048+.765*pow(1.-clamp(dot(n,-r),.0,1.),3.);
  vec3 crest=mix(vec3(.059,.631,.568),vec3(.53,.538,.571),day);
  vec3 water=mix(deep,crest,fade*foam*foam*(1.-night)*.59);
  c=mix(water,light*mix(vec3(.666,.838,.971),vec3(.72,.79,.87),day),f);
  c+=mix(vec3(1.,.648,.336),vec3(.39,.562,.69),night)*(1.-day)*pow(max(.0,dot(refl,sun)),256.)*1.41;
  c+=vec3(.782,.828,.74)*smoothstep(.788,.948,foam+dot(slope,slope))*fade*.48*(1.-night*.8);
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
    float glare=smoothstep(.086,.46,max(max(reflected.r,reflected.g),reflected.b));
    float strength=mix(.87,.833,night)*shore*(.69+.401*f);
    vec3 tint=mix(vec3(.647,.795,.871),vec3(.703,.831,.911),night);
    c=c*(1.-reflected.a*strength)+strength*tint*reflected.rgb;
    if(night>.5){
     vec3 under=texture2D(waterMirror,uv+wake*1.35+vec2(.0,-.021)).rgb;
     vec3 over=texture2D(waterMirror,uv+wake*.65+vec2(.0,.026)).rgb;
     vec3 glints=max(vec3(.0),max(under,over)-.152);
     c+=reflected.rgb*glare*(.33+.582*foam);
     c+=glints*(.08+.322*smoothstep(.241,.62,foam))*(.419+.62*f);
    }
  }else{
    c+=night*vec3(.247,.137,.081)*exp(-abs(r.x-.31)*10.)*foam;
  }
  vec3 edge=mix(mix(vec3(.471,.519,.599),vec3(.525,.563,.625),day),vec3(.078,.117,.164),night);
  c=mix(c,edge,exp(30.*r.y)*.754);
 }
 // Marine stratus just above the horizon. Sample azimuth on the sphere
 // so that no seam appears when the camera rotates across the edge.
 if(abs(r.y)<.12 && night<.5){
   vec2 coast=r.xz*4.3+vec2(.0046*clock,11.);
   float shelf=noise(coast)*.62+noise(2.78*coast)*.26+noise(8.71*coast)*.12;
   float deck=.006+.032*shelf;
   vec2 bank=coast*3.47+vec2(0.,r.y*95.);
   float cloud=noise(bank)*.69+noise(bank*3.16)*.31;
   float edge=deck+.015*(cloud-.5);
   vec3 tint=mix(vec3(.661,.533,.588),vec3(.57,.613,.691),day);
   float mass=1.-smoothstep(edge-.012,edge+.01,r.y);
   c=mix(c,tint,mass*(.332+.172*shelf)*smoothstep(-.001,.008,r.y));
   float nearLine=exp(-92.*abs(r.y));
   c=mix(c,tint,nearLine*mix(.438,.527,day));
   c+=vec3(.026,.017,.007)*exp(-202.*abs(edge-r.y))*cloud*(1.-day);
 }
 c+=(hash(gl_FragCoord.xy)-.5)*(.0053+.0079*night);
 gl_FragColor=vec4(c,1.);
}`
