import { skylineSurface } from './skyline'
import { airGLSL } from './surfaces'
import { districtLibrary, districtSurface } from './districtShader'
import { Vector4 } from '@babylonjs/core/Maths/math.vector'
/** night weight, noon weight, quality setting, shadow texel pitch */
export const light = new Vector4(0, 0, 1, 1 / 2048)
export const sunProject = `
vec2 sunOffset() {return mix(vec2(1.587,-.458),vec2(.72,-.505),lighting.y);}
vec2 shadowUV(vec3 xyz){return (xyz.xz+sunOffset()*xyz.y)/48.+.5;}
`
export const lightingLibrary = `
uniform vec4 lighting;
uniform sampler2D sundial,architecture;
${districtLibrary}
#ifdef TOWN
${airGLSL}
#endif
varying float surface;
${sunProject}
float hash21(vec2 v){
 vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float valueNoise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
}
float shadowTap(sampler2D source,vec2 p,float h){
 vec2 rg=texture2D(source,p).rg;
 float blocker=dot(rg,vec2(24.,24./255.));
 #ifdef FLOOR
 return smoothstep(.003,.026,blocker-h);
 #else
 return smoothstep(.013,.072,blocker-h);
 #endif
}
#ifdef FLOOR
// Paving is a flat receiver and is excluded from both caster lists. There
// is no need to lift the receiver away from the shoes. Reconstruction over
// the actual texel grid keeps the long sunset shadows continuous in motion.
float groundOcclusion(sampler2D source,vec2 p){
 vec2 center=lighting.w*(floor(p/lighting.w)+.5);
 vec2 f=(p-center)/lighting.w;
 vec2 stepX=vec2(lighting.w,0.),stepY=stepX.yx;
 vec2 neg=.5*(.5-f)*(.5-f);
 vec2 pos=.5*(.5+f)*(.5+f);
 vec2 mid=1.-neg-pos;
 float c=shadowTap(source,center,0.);
 float l=shadowTap(source,center-stepX,0.),r=shadowTap(source,center+stepX,0.);
 float b=shadowTap(source,center-stepY,0.),t=shadowTap(source,center+stepY,0.);
 float quick=c+l+r+b+t;
 if(quick<.001||quick>4.999)return c;
 float edge=neg.y*(neg.x*shadowTap(source,center-stepY-stepX,0.)+pos.x*shadowTap(source,center-stepY+stepX,0.));
 edge+=pos.y*(neg.x*shadowTap(source,center+stepY-stepX,0.)+pos.x*shadowTap(source,center+stepY+stepX,0.));
 return edge+mid.y*(l*neg.x+mid.x*c+r*pos.x)+mid.x*(neg.y*b+pos.y*t);
}
#endif
float solar(vec3 position,vec3 norm){
 if(lighting.z<1.5)return 1.;
 #ifdef FLOOR
 if(lighting.z>2.5){
   vec2 receiver=shadowUV(position);
   float solid=groundOcclusion(architecture,receiver);
   if(solid>.999)return 0.;
   return (1.-solid)*(1.-groundOcclusion(sundial,receiver));
 }
 float bias=0.;
 #else
 float bias=lighting.w*48.;
 #endif
 vec3 offset=position+norm*(bias*1.52);
 vec2 p=shadowUV(offset);
 if(max(abs(p.x-.5),abs(p.y-.5))>.498)return 1.;
 vec2 s=vec2(1.185,.514)*lighting.w*(1.+lighting.y*.38);
 float h=offset.y+bias*.84;
 vec2 crossTap=vec2(s.y,-s.x);
 // Static architecture and outlying foliage are redrawn only when light or LOD changes.
 float a=shadowTap(architecture,p+s,h)+shadowTap(architecture,p-s,h)+shadowTap(architecture,p+crossTap,h)+shadowTap(architecture,p-crossTap,h);
 if(a>3.997)return 0.;
 #if defined(ACTOR) && !defined(HERO)
 // A single shadow texel can span a guest's whole cheek. Use the
 // precomputed ambient occlusion on faces and the architecture pass.
 if(abs(surface)>3.5 && (abs(surface)<5.5 || abs(surface)>8.5))return 1.-.25*a;
 #endif
 vec2 f=.72*s;
 float b=shadowTap(sundial,p+f,h)+shadowTap(sundial,p-f,h)+shadowTap(sundial,p+vec2(f.y,-f.x),h)+shadowTap(sundial,p+vec2(-f.y,f.x),h);
 #if defined(ACTOR) && !defined(HERO)
 b*=.63;
 #endif
 return (1.-.25*a)*(1.-.25*b);
}
vec3 skyRef(vec3 ray,float night,float day) {
 vec3 upper=mix(mix(vec3(.25,.419,.642),vec3(.511,.566,.667),day),vec3(.037,.062,.141),night);
 vec3 lower=mix(mix(vec3(.986,.772,.626),vec3(.818,.817,.848),day),vec3(.454,.297,.243),night);
 vec3 base=mix(lower,upper,smoothstep(.02,.73,ray.y));
 vec3 ground=mix(vec3(.25,.209,.179),vec3(.048,.051,.056),night);
 return mix(ground,base,smoothstep(-.171,.119,ray.y));
}
vec3 streetGlow(vec3 p){
 float r=length(p.xz-vec2(0.,3.));
 float edge=abs(p.x)-14.85;
 vec2 nearestSign=vec2(edge,mod(p.z+18.19,7.55)-3.775);
 float side=step(0.,p.x);
 vec3 wall=mix(vec3(.976,.453,.214),vec3(1.,.693,.384),step(.5,fract((p.z+18.19)*.066225+side*.5)));
 vec3 halo=.94*wall/(1.+.282*dot(nearestSign,nearestSign)+.27*(p.y-2.14)*(p.y-2.14));
 vec2 band=vec2(p.x,17.1+p.z);
 band.x=mod(band.x+4.,8.)-4.;
 halo+=vec3(.983,.592,.347)*.87/(1.+.314*dot(band,band)+.34*abs(2.-p.y));
 vec2 lamp=vec2(abs(p.x)-4.61,min(abs(p.z-11.45),abs(p.z+15.4)));
 vec2 lane=vec2(abs(p.x)-mix(3.528,5.518,side),abs(p.z+.28));
 vec2 lampB=vec2(abs(p.x)-13.63,min(abs(p.z+.83),abs(p.z+10.7)));
 halo+=vec3(1.,.637,.296)*(1.36/(1.+.337*min(dot(lane,lane),min(dot(lamp,lamp),dot(lampB,lampB)))+.17*abs(p.y-2.)));
 return halo+vec3(.234,.797,.59)*.91/(1.+.622*pow(abs(r-1.6),2.)+.23*p.y*p.y);
}
`
export const surfaceLighting = `
 vec3 n=normalize(N),v=normalize(eye-W);
 float night=lighting.x,day=lighting.y,detail=lighting.z;
 ${districtSurface}
 vec3 sun=normalize(vec3(-sunOffset().x,1.,-sunOffset().y));
 float key=max(0.,dot(n,sun)),lum=.5+.5*n.y;
 #if defined(ACTOR) && !defined(HERO)
 key=smoothstep(-.26,.98,dot(n,sun))*.842;
 #endif
 float mask=1.;
 float fres=pow(max(0.,1.-abs(dot(v,n))),3.);
 vec3 sky=skyRef(reflect(-v,n),night,day);
 vec3 spill=vec3(0.);
 if(night>.001)spill=streetGlow(W);
 #if defined(FLOOR) || defined(ACTOR)
 vec3 shadeRead=texture2D(shade,W.xz/64.+.5).rgb;
 float baked=shadeRead.r;
 mask=baked;
 #ifdef ACTOR
 mask=mix(mask,1.,min(W.y*.25,.55));
 #endif
 #ifdef FLOOR
 floorAO=shadeRead.g;
 #endif
 #endif
 #if defined(TOWN) || defined(ACTOR) || defined(FLOOR) || defined(PROP) || defined(PRINT) || defined(BOWL)
 if(detail>1.5)mask=solar(W,trueN);
 #endif
 vec3 amb=mix(vec3(.483,.418,.403),vec3(.647,.648,.703),lum);
 amb=mix(amb,mix(vec3(.481,.455,.442),vec3(.803,.817,.848),lum),day);
 vec3 sunTint=mix(vec3(1.,.813,.577),vec3(.988,.961,.911),day);
 vec3 direct=sunTint*sunTint*(1.79-1.433*day);
 vec3 illumination=sqrt(amb*amb+direct*key*mask);
 vec3 lit=col*illumination;
 vec3 evening=col*(vec3(.249,.312,.433)*(.64+.46*lum)+vec3(.156,.18,.218)*key*mask+spill*.84);
 lit=mix(lit,evening,night);
 #if defined(TOWN) || defined(FLOOR)
 vec3 mirrorRay=reflect(-v,n);
 float exponent=mix(127.,9.,finishRough*finishRough);
 float spec=pow(max(0.,dot(mirrorRay,sun)),exponent)*mask*(1.-day*.78)*(1.-night);
 float gloss=(1.-finishRough);
 lit+=sunTint*spec*(.026+.085*gloss)+fres*gloss*.081*sky;
 #endif
 #ifdef TOWN
 {
 // Diffuse bounce from the plaza opens up the timber in shadow. Date
 // petioles and coconut bark have a paler, weathered face to the sky.
 float shadeWood=(1.-smoothstep(.09,.53,key*mask))*(1.-night);
 if(abs(surface-16.)<.48||abs(surface-22.)<.48){
   lit+=col*mix(vec3(.109,.13,.149),vec3(.113,.14,.186),day)*(1.-night);
   lit+=vec3(.011,.013,.017)*shadeWood;
 }else if(abs(surface-5.)<.48||abs(surface-8.)<.48||abs(surface-13.)<.48||abs(surface-14.)<.48){
   lit+=col*shadeWood*mix(vec3(.197,.181,.17),vec3(.071,.061,.055),day);
 }else if(abs(surface-7.)<.48){
   lit+=col*shadeWood*vec3(.053,.046,.048);
 }
 float bottom=smoothstep(.015,.462,W.y);
 lit*=mix(vec3(.68,.613,.553),vec3(1.),bottom);
 float street=max(abs(W.x),-W.z+2.);
 lit*=1.-.145*smoothstep(14.55,15.78,street)*(1.-smoothstep(1.67,2.94,W.y));
 if((surface>.5&&surface<1.5)||abs(surface-23.)<.48){
  lit=mix(lit,sky,.053+fres*.359)+spec*sunTint*.71;
  lit+=.057*sky*pow(abs(n.y),5.);
 }else if(surface>1.5&&surface<2.5){
  float glossStripe=smoothstep(.072,.144,mirrorRay.y)-smoothstep(.404,.612,mirrorRay.y);
  lit=mix(lit,sky*.78+.23*col,.68)+spec*1.14+fres*vec3(.12,.148,.176);
  lit+=vec3(.143,.126,.107)*glossStripe;
 }else if(surface>2.5&&surface<3.5){
  lit=col*(1.04+.39*night)+vec3(.085,.044,.017);
 }else if(surface>3.5&&surface<4.5){
  // Project rays against the approximate shop frontage and paving instead
  // of pinning reflections to the sky at infinity. Share the plaza probe
  // with the bong. Its own render pass uses plain, darkened panes.
  #ifndef REFLECTION_PASS
  if(detail>1.5){
    vec3 reach=vec3(16.2,9.3,17.4);
    vec3 travel=(reach-sign(mirrorRay)*(W-vec3(0.,0.,.39)))/max(vec3(.0001),abs(mirrorRay));
    float t=min(min(travel.x,travel.z),travel.y);
    if(mirrorRay.y<-.01)t=min(t,-W.y/mirrorRay.y);
    vec3 hit=W+max(t,.003)*mirrorRay-vec3(0.,2.38,3.);
    vec3 aimed=normalize(mix(mirrorRay,normalize(hit),.69*smoothstep(.35,6.1,t)));
    vec3 pane=textureCube(seafront,aimed*vec3(1.,-1.,1.),.61).rgb;
    float bright=smoothstep(.05,.46,0.64*pane.g+.36*pane.r);
    float dust=valueNoise(W.xy*17.6+W.z*vec2(12.,.9));
    vec3 window=mix(lit*.72+vec3(.012,.009,.009),pane*vec3(.776,.805,.863),.465+.155*bright+.29*fres);
    lit=window*(.958+dust*.086);
  }else
  #endif
  {
    float sliver=smoothstep(-.05,.21,mirrorRay.y);
    lit=mix(lit,mix(col*.77,sky*.749,sliver),.42+.409*fres);
  }
  lit+=spec*.78+night*spill*.119;
 }else if((surface>5.5&&surface<6.5)||(surface>39.5&&surface<40.5)){
  if(surface>39.5)lit=mix(lit,vec3(.385,.31,.211)*(.47+lit.g*1.52),urbanLook*.34);
  float translucency=pow(max(0.,-dot(n,sun)),.84)*(.45+.55*mask);
  float backlight=pow(max(0.,dot(-v,sun)),3.);
  lit+=col*vec3(.78,.596,.114)*(translucency*.7+.62*backlight)*(1.-night)*(1.-.58*day);
  lit+=fres*vec3(.071,.058,.018)*(1.-night);
 }
 }
 #endif
 #ifdef FLOOR
 vec2 city=W.xz;
 float road=step(9.745,abs(W.x))*step(abs(W.x),13.11)*step(W.z,12.722);
 float wood=step(12.722,W.z);
 float wet=road*mix(.061,.34,night)+wood*.107+.034;
 float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.84,.251+.32*day,.51)))),17.);
 vec3 reflected=vec3(0.);
 if(detail>1.5){
  float patina=valueNoise(city*1.9);
  float wave=(valueNoise(vec2(1.3*W.x,15.*W.z))-.5);
  vec2 rp=city-v.xz*(2.9/max(v.y,.22))*.63+vec2(wave,patina)*.38;
  if(night>.25)reflected=streetGlow(vec3(rp.x,1.5,rp.y))*night*.548;
  wet+=smoothstep(.48,.75,patina)*(.164*road+.08)*(1.+wave*.47);
 }
 lit+=sunTint*.246*glint*mask*col.g*(1.-night)*(1.-day*.72);
 lit+=wet*(.21+fres)*(.26*sky+reflected);
 // Matte flagstones absorb more of the warm key than the mosaic or
 // the wet timber of the pier, particularly when viewed against the sun.
 float stone=smoothstep(3.92,4.04,length(city-vec2(0.,3.)))*(1.-wood)*(1.-road);
 lit*=mix(vec3(1.),mix(vec3(.928,.898,.923),vec3(.922,.909,.909),day),stone*(1.-night));
 lit*=.321+.679*floorAO;
 #endif
 #ifdef PRINT
 lit=mix(col*(illumination*.827+.14),col*(vec3(.345,.34,.352)+.59*spill),night);
 lit+=max(col-.18,vec3(.0))*.16*(1.-night)*(1.-.61*key*mask);
 #endif
 #ifdef ACTOR
 lit+=col*(.073+.182*night)+(.066+.087*night)*fres*mix(vec3(1.,.845,.53),vec3(.612,.763,1.),night);
 #endif
 #ifdef COAST
${skylineSurface}
 if((surface>1.5&&surface<3.5)||(surface>8.5&&surface<9.5)){
  float flash=surface>8.5?sin(clock*3.-W.y*.76):0.;
  lit=mix(lit*.646,col*(1.+night*(.57+.323*flash))+vec3(.053,.081,.099),night);
 }
 if(surface>9.5&&surface<24.5)lit=mix(lit,col*(.76+.18*sin(clock*2.+W.y*1.6)),night);
 if(surface>10.5 && surface<24.5){
   float enamel=clamp(max(col.r,col.b)-min(col.r,col.b),0.,1.);
   lit+=col*(.24*enamel+.083)*(.97-day*.55)*(1.-night);
   lit+=fres*sky*.121;
 }
 if(surface>40.5)lit+=col*night*.31*vec3(.48,.27,.12);
 #endif
`
export const lightFinish = `
 float d=length(W-eye);
 float fog=1.-exp(-max(0.,d-5.)*(.0052+day*.0022)-max(0.,d-33.)*.0075);
 vec3 mist=mix(mix(vec3(.868,.731,.661),vec3(.758,.761,.802),day),vec3(.113,.133,.206),night);
 #ifdef COAST
 if((surface>1.5&&surface<3.5)||(surface>8.5&&surface<9.5))fog*=1.-.79*night;
 else if(surface>10.5&&surface<24.5)fog*=.361+.218*day;
 else if(surface>40.5)fog*=.74;
 else if(W.z>41.&&W.x>7.5)fog*=.642;
 #endif
 lit=mix(lit,mist,fog);
 #if defined(TOWN) || defined(PRINT) || defined(ACTOR) || defined(FLOOR) || defined(COAST) || defined(HAND) || defined(PROP)
 float luminance=dot(lit,vec3(.26,.61,.13));
 lit=mix(vec3(luminance),lit,.923-.107*day);
 #ifdef COAST
 lit=mix(vec3(luminance),lit,surface>10.5&&surface<24.5?1.27-.37*day:.802+.17*night);
 #endif
 #endif
 gl_FragColor=vec4(lit,opacity);
`
