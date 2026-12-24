// Across a connected strip U.y is its local width, fx.z is continuous
// along the path. World-space decals use fx.z for the per-impact seed.
export const ribbons = `
 if(fx.x>27.5){
   float x=U.x+.21*sin(worldPos.y*12.+fx.z);
   float runoff=abs(x)*1.55;
   float gap=vapor(vec2(fx.z,worldPos.y*23.));
   a=(1.-smoothstep(.48,.84,runoff+gap*.39))*(1.-smoothstep(.93,1.,abs(U.y)));
   c+=vec3(.46,.22,.21)*exp(-abs(x-.18)*22.);
 }else if(fx.x>26.5){
   vec2 shoe=U+vec2(.09*sin(U.y*3.),0.);
   float toe=length((shoe-vec2(0.,.39))*vec2(1.48,1.97));
   float heel=length((shoe-vec2(.094,-.49))*vec2(1.76,2.77));
   float tread=smoothstep(.04,.17,abs(sin(U.y*24.+abs(U.x)*2.7)));
   float dirt=vapor(16.*U+fx.z);
   a=(1.-smoothstep(.76,1.,min(toe,heel)+.19*dirt))*(.36+.64*tread)*(.53+.59*dirt);
   if(c.b>.24){
     float border=min(toe,heel);
     c=mix(c,vec3(.959,.972,1.),smoothstep(.549,.81,border)*(.5+.48*U.y));
     a*=.923;
   }else c*=.81+.21*dirt-.024*fx.y;
 }else if (fx.x>25.5) {
   // Coiling briar with a twisted bark ridge and gold capillaries.
   float u=fx.z,y=U.y;
   float t=u*47.+fx.y*5.;
   float vein=abs(y+.37*sin(t));
   float bark=vapor(vec2(u*62.,y*4.+sin(t)));
   float envelope=smoothstep(0.,.09,u)*(1.-smoothstep(.88,1.,u));
   a=envelope*(1.-smoothstep(.54,.88,abs(y)+.28*bark));
   c=c*(.13+.42*bark+.29*(1.-abs(y)))+vec3(.99,.88,.34)*exp(-vein*23.);
 }else if (fx.x>24.5){
   vec2 st=U*2.7+vec2(fx.z,-.81*fx.y);
   float cloud=.56*vapor(st)+.26*vapor(st*2.83)+.18*vapor(st*8.14);
   float edge=cloud+.21-.61*d;
   a=smoothstep(.18,.67,edge)*(1.-smoothstep(.58,.98,d));
   c*=.39+cloud+.27*U.y;
 }else if (fx.x>23.5){
   // Branching fracture with a cooling centre and splinters of pavement.
   float r=length(U);
   vec2 q=U*(1.+.034*vapor(U*27.+fx.z));
   float k=vapor(q*9.+fx.z);
   float dir=atan(q.y,q.x);
   float fault=abs(sin(dir*7.+k*3.+.54*vapor(q*34.)));
   float branch=abs(sin(dir*13.+k*5.+.58*r));
   float split=min(fault,.44+branch-.56*k);
   float line=(1.-smoothstep(.015,.154,split*r))*(1.-smoothstep(.54,1.,r+.18*k));
   float heat=exp(-fx.y*2.9);
   a=(.92*line+.42*exp(-r*r*6.))*smoothstep(-.05,.17,1.-r);
   c=vec3(.067,.038,.053)+heat*c*(2.2*line+.26)*(.44+k);
 }else if(fx.x>22.5){
   // A liquid ligament thins, beads and breaks as it stretches.
   float t=fx.z;
   float noise=vapor(vec2(19.*t,fx.y*2.45));
   float r=.18+.51*noise+.21*sin(27.*t+fx.y*4.);
   float y=U.y+.13*(noise-.4);
   float width=r*sqrt(max(.0,t))+.3*exp(-419.*(t-.91)*(t-.91));
   a=(1.-smoothstep(width-.09,width+.03,abs(y)))*smoothstep(.0,.13,t)*(1.-smoothstep(.94,1.,t));
   c=c*(.48+.65*noise+.29*abs(y))+vec3(.82,.46,.35)*exp(-72.*abs(y+.36*width))*smoothstep(.32,.68,noise);
 }else if(fx.x>21.5){
   float t=fx.z;
   vec2 q=vec2(t*26.-fx.y*6.,U.y*2.);
   float flame=.56*vapor(q)+.29*vapor(q*2.41)+.15*vapor(q*5.7);
   float y=U.y+.16*(flame-.51);
   float core=exp(-34.*abs(y));
   float edge=1.-smoothstep(.04,.93,abs(y)+.36*(.51-flame));
   float filaments=exp(-41.*abs(y-.26*flame))+.48*exp(-57.*abs(y+.67*flame));
   float envelope=smoothstep(0.,.068,t)*(1.-smoothstep(.932,1.,t));
   a=clamp(core*1.6+edge*edge*(flame+.15)+filaments*.42,0.,1.)*envelope;
   c=mix(c*(1.12+.55*flame),vec3(1.,.98,.82),clamp(1.7*core+.59*filaments,0.,1.));
`

export const wetSurface = `
   vec2 q=U-vec2(0.,.052);
   float r=length(q);
   vec2 radial=q/max(.001,r);
   float seed=fx.z;
   float flow=1.-exp(-fx.y*3.2);
   float tides=vapor(q*4.6+seed)+.32*vapor(q*17.+seed);
   // Let the film form offset lobes, with small detached beads downrange.
   float forward=smoothstep(-.4,.84,radial.y);
   float rim=.164+tides*.35+.084*flow+.085*vapor(q*29.+seed);
   rim+=(.094+.164*forward)*(vapor(radial*3.8+seed)-.35);
   rim+=.154*smoothstep(.55,.88,vapor(q*vec2(12.,5.)+seed))*(.34+forward);
   float pool=r-rim;
   float mask=1.-smoothstep(-.016,.016,pool);
   float wet=exp(-.058*fx.y);
   vec2 cells=q*vec2(16.,12.);
   vec2 id=floor(cells);
   vec2 v=fract(cells)-.5;
   float beadSeed=hash(id+seed);
   v+=vec2(beadSeed-.5,hash(id-seed)-.5)*.51;
   float bead=length(v)-(.05+.18*pow(beadSeed,4.));
   float spray=step(.816-.14*forward,beadSeed)*(1.-smoothstep(-.018,.027,bead));
   if(fx.x>11.5) {
     float lane=q.x*29.;
     float f=hash(vec2(floor(lane),seed));
     float w=fract(lane)-.5+.064*sin(q.y*13.+seed);
     float reach=.37+(.22+.39*f)*(1.-exp(-fx.y*(.69+.66*f)));
     float trail=(1.-smoothstep(.036,.104,abs(w)))*step(-reach,q.y)*step(q.y,-.24);
     float tip=1.-smoothstep(.083,.138,length(vec2(w,(q.y+reach)*22.)));
     mask=max(mask,max(tip,trail)*step(.46,f)*step(abs(q.x),.4));
   }
   a=max(mask,spray)*(1.-smoothstep(.91,.995,r));
   if(a<.009)discard;
   // Warm sunset reflection at a grazing angle and brighter meniscus.
   vec3 viewDir=normalize(eye-worldPos);
   float grazing=fx.x>11.5?.22:pow(1.-abs(viewDir.y),3.);
   float grain=vapor(worldPos.xz*87.+worldPos.y*53.);
   float ridge=vapor(q*29.+seed)*.52+grain*.19+tides*.29;
   float crease=vapor(worldPos.xz*vec2(4.,14.)+worldPos.y*12.);
   float gloss=smoothstep(.706,.886,.55*crease+.45*ridge);
   float edge=exp(-abs(pool+.022)*94.);
   vec3 dark=vec3(.125,.013,.028);
   vec3 red=mix(dark,c*(.36+.56*ridge),.21+.69*wet);
   c=red*(.84+.24*grain+.22*spray)+wet*vec3(.95,.61,.46)*(.01+.173*grazing+.296*gloss+.141*edge)*ridge;
   c+=vec3(.175,.081,.063)*wet*spray*exp(-abs(bead+.048)*40.);
`
