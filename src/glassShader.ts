// The reflection probe sits in the neck of the bottle. Its static view of the
// plaza is captured after loading and on quality changes.
export const glassLibrary = `
#if defined(GLASS) || (defined(TOWN) && !defined(REFLECTION_PASS))
 uniform samplerCube seafront;
#endif
#ifdef GLASS
 uniform sampler2D movingReflection;
 uniform float captureRange;
 vec4 actors(vec3 ray,vec3 p){
   // Correct the probe parallax on a sphere at the wearer's current radius.
   vec3 q=p-vec3(0.,2.38,3.);
   float b=dot(q,ray);
   float t=-b+sqrt(max(.0,b*b-dot(q,q)+captureRange*captureRange));
   vec3 d=normalize(q+max(.012,t)*ray);
   vec2 lookup=.5+d.xz*(.396*inversesqrt(max(.002,1.-d.y)));
   vec4 layer=texture2D(movingReflection,lookup);
   return layer*(1.-smoothstep(.37,.54,d.y));
 }
 vec3 seaProbe(vec3 dir,float bias){
   return textureCube(seafront,dir*vec3(1.,-1.,1.),bias).rgb;
 }
#endif
`
export const glassSurface = `
#ifdef GLASS
 {
  float facing=dot(n,v);
  if(facing<=.001)discard;
  float flare=pow(1.-facing,3.8);
  float thick=step(.51,surface);
  float pulse=pose.z;
  float tube=smoothstep(2.568,2.822,W.y);
  float wave=.011*sin(clock*1.963+W.x*2.39+W.z*2.61)+.0041*cos(clock*2.14-W.z*7.9);
  float waterLine=1.575+wave+pulse*(.063+.043*sin(clock*10.91+W.x*4.+W.z*2.));
  float wet=1.-smoothstep(waterLine-.014,waterLine+.014,W.y);
  vec2 cylinder=W.xz-vec2(0.,3.);
  vec3 ray=reflect(-v,n);
  vec3 glass=seaProbe(ray,1.3);
  vec3 refracted=refract(-v,n,1./mix(1.09,1.36,wet));
  vec3 inside=seaProbe(normalize(refracted+n*(.073+.25*wet)),2.31);
  vec3 edge=vec3(.093,.185,.127);
  vec3 shade=vec3(.538,.764,.605);
  vec4 motionLayer=vec4(0.);
  if(captureRange>0.){
    motionLayer=actors(ray,W);
    vec4 farSide=actors(refracted,W);
    inside=mix(inside,inside*(1.-farSide.a)+farSide.rgb,.55);
  }
  vec3 surfaceColor=mix(inside*shade,glass,.316+flare*.55);
  surfaceColor+=vec3(.058,.096,.073);
  // A cool streak of skylight through the clear neck balances the
  // warmer reflection of the plaza at sunset.
  surfaceColor+=vec3(.049,.161,.069)*(1.-wet*.891);
  float thickness=clamp(.318+.33*(1.-facing)+.32*thick+.148*wet,0.,1.);
  vec3 lower=vec3(.291,.578,.283);
  float depth=clamp((waterLine-W.y)*1.072,.0,1.);
  vec3 water=lower*mix(1.36,.63,depth)*(.716+.48*inside.g);
  float caustic=valueNoise(cylinder*9.24+clock*.41+sin(W.y*8.+clock));
  water+=vec3(.14,.125,.061)*pow(caustic,2.);
  surfaceColor=mix(surfaceColor,water+glass*.174,wet*.776);
  // A true ray intersection with the inside water plane retains the meniscus
  // when the camera travels from street level to the overhead photo position.
  float hit=(W.y-waterLine)/(abs(v.y)<.0001?.0001:v.y);
  vec2 evalAt=cylinder-hit*v.xz;
  float span=length(evalAt);
  float waterDisk=(1.-smoothstep(1.135,1.197,span))*step(.0,hit);
  surfaceColor=mix(surfaceColor,lower*.687+inside*.137+sky*.306,waterDisk*.786);
  surfaceColor+=waterDisk*vec3(.32,.276,.145)*smoothstep(1.003,1.189,span);
  thickness+=waterDisk*.17;
  float seam=exp(-abs(W.y-waterLine)*85.);
  surfaceColor+=vec3(.396,.372,.217)*seam;
  // Cylindrical glass catches long, vertical streaks of the bright sky.
  vec3 softbox=normalize(vec3(-.788,.391,-.47));
  float hotspot=pow(max(0.,dot(ray,softbox)),38.);
  float sharp=pow(max(0.,dot(ray,sun)),130.);
  float bars=.17*smoothstep(.991,.9998,dot(normalize(ray.xz),vec2(-.827,-.562)))+
              .11*smoothstep(.996,.9995,dot(normalize(ray.xz),vec2(.989,-.148)));
  float band=thick*.72+flare*(.823-.151*thick);
  surfaceColor=mix(surfaceColor,edge,clamp(band,0.,1.)*.769);
  float lip=thick*pow(max(0.,n.y),4.);
  vec3 shine=(.524*hotspot+sharp*1.22+bars+.032+lip*.486)*vec3(1.,.876,.669);
  shine+=max(vec3(0.),glass-.544)*(.35+flare*.998);
  shine+=vec3(.397,.464,.276)*exp(-abs(facing-.214)*30.);
  // Minified transparent texels already contain premultiplied colours.
  float reflection=.512+.271*flare-.093*wet;
  surfaceColor=surfaceColor*(1.-reflection*motionLayer.a)+motionLayer.rgb*reflection;
  thickness+=motionLayer.a*.226;
  surfaceColor+=shine+omen.x*vec3(.046,.145,.096)*(wet*.72+tube*.48+flare*1.14+thick*.57);
  thickness+=length(shine)*.344+flare*.537+seam*.33;
  if(W.y<2.1) {
   float froth=0.;
   for(int j=0;j<2;j++){
    float q=float(j);
    vec2 flow=vec2(atan(W.x,W.z-3.)*1.172,W.y)+v.xy*(.161+.207*q);
    flow.x+=.035*sin(flow.y*9.+clock*2.63+q);
    vec2 cells=flow*(8.+2.71*q);
    cells.y-=clock*(1.233+.381*q)+pose.y*9.6;
    float h=hash21(floor(cells));
    vec2 local=fract(cells)-.5+vec2(.142,.179)*sin(h*vec2(7.,23.));
    float size=.046+.121*h+.05*pulse;
    float line=1.-smoothstep(.007,.026+q*.029,abs(length(local)-size));
    float glint=1.-smoothstep(.012,.065,length(local+vec2(.066,-.04)));
    froth+=(.361*line+.441*glint)*step(.827-.547*pulse,h)*(.83-.297*q);
   }
   surfaceColor+=vec3(.69,.777,.7)*wet*froth;
   thickness+=wet*froth;
  }
  if(pose.y>0.){
    float vapour=smoothstep(.49,1.07,pose.y)*(1.-smoothstep(1.66,2.29,pose.y-.141*W.y));
    vec2 flow=vec2(atan(W.x,W.z-3.)*1.674,W.y*1.43-pose.y*2.58);
    flow.x+=.43*sin(flow.y*1.89+pose.y*2.5);
    float noise=valueNoise(flow+valueNoise(flow*2.3)*.65)*.69+.31*valueNoise(flow*3.9);
    float plume=smoothstep(.01,.53,pose.y*2.81-W.y*.565-.51*noise);
    surfaceColor=mix(surfaceColor,vec3(.822,.856,.771),vapour*(.29+noise*.83)*(1.-wet*.78)*plume);
    surfaceColor+=vec3(.097,.115,.073)*pulse*wet;
    thickness+=vapour*plume*.42;
  }
  lit=surfaceColor;
  opacity=clamp(thickness,.233,.968);
 }
#endif
`
