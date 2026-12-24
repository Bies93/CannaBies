import { atlasSpan, atlasZ } from './layout'
import { skylineSurface } from './skyline'
import { districtLibrary, districtSurface } from './districtShader'
import { Vector4 } from '@babylonjs/core/Maths/math.vector'
/** Sun projection on the paving, quality setting, shadow texel pitch */
export const light = new Vector4(1.587, -0.458, 1, 1 / 2048)
export const sunProject = `
vec2 sunOffset() {return lighting.xy;}
const float shadowSpan=${atlasSpan.toFixed(1)};
vec2 groundUV(vec2 p){return (p-vec2(0.,${atlasZ.toFixed(1)}))/shadowSpan+.5;}
vec2 shadowUV(vec3 xyz){return groundUV(xyz.xz+sunOffset()*xyz.y);}
`
export const lightingLibrary = `
uniform vec4 lighting;
uniform sampler2D sundial,architecture;
#ifdef FLOOR
uniform sampler2D filmMap;
#endif
${districtLibrary}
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
 float bias=lighting.w*shadowSpan;
 #endif
 vec3 offset=position+norm*(bias*1.52);
 vec2 p=shadowUV(offset);
 if(max(abs(p.x-.5),abs(p.y-.5))>.498)return 1.;
 vec2 s=vec2(1.185,.514)*lighting.w;
 float h=offset.y+bias*.84;
 vec2 crossTap=vec2(s.y,-s.x);
 // Static architecture and outlying foliage are redrawn only when quality changes.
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
vec3 skyRef(vec3 ray) {
 vec3 base=mix(vec3(.986,.772,.626),vec3(.25,.419,.642),smoothstep(.02,.73,ray.y));
 return mix(vec3(.25,.209,.179),base,smoothstep(-.171,.119,ray.y));
}
vec3 streetGlow(vec3 p){
 float r=length(p.xz-vec2(0.,3.));
 float edge=abs(p.x)-mix(30.85,14.85,smoothstep(-5.3,-1.7,p.z));
 vec2 nearestSign=vec2(edge,mod(p.z+18.19,7.55)-3.775);
 float side=step(0.,p.x);
 vec3 wall=mix(vec3(.976,.453,.214),vec3(1.,.693,.384),step(.5,fract((p.z+18.19)*.066225+side*.5)));
 vec3 halo=.94*wall/(1.+.282*dot(nearestSign,nearestSign)+.27*(p.y-2.14)*(p.y-2.14));
 vec2 band=vec2(p.x,35.1+p.z);
 band.x=mod(band.x+4.,8.)-4.;
 halo+=vec3(.983,.592,.347)*.87/(1.+.314*dot(band,band)+.34*abs(2.-p.y));
 vec2 lamp=vec2(abs(p.x)-4.61,min(abs(p.z-11.45),abs(p.z+15.4)));
 vec2 lane=vec2(abs(p.x)-mix(4.91,6.83,side),abs(p.z+.28));
 vec2 lampB=vec2(abs(p.x)-13.63,min(abs(p.z+.83),abs(p.z+10.7)));
 halo+=vec3(1.,.637,.296)*(1.36/(1.+.337*min(dot(lane,lane),min(dot(lamp,lamp),dot(lampB,lampB)))+.17*abs(p.y-2.)));
 return halo+vec3(.234,.797,.59)*.91/(1.+.622*pow(abs(r-1.6),2.)+.23*p.y*p.y);
}
`
export const surfaceLighting = `
 vec3 n=normalize(N),v=normalize(eye-W);
 float detail=lighting.z;
 ${districtSurface}
 vec3 sun=normalize(vec3(-sunOffset().x,1.,-sunOffset().y));
 float key=max(0.,dot(n,sun)),lum=.5+.5*n.y;
 #if defined(ACTOR) && !defined(HERO)
 key=smoothstep(-.26,.98,dot(n,sun))*.842;
 #endif
 float mask=1.;
 float fres=pow(max(0.,1.-abs(dot(v,n))),3.);
 vec3 sky=skyRef(reflect(-v,n));
 #if defined(FLOOR) || defined(ACTOR)
 vec3 shadeRead=texture2D(shade,groundUV(W.xz)).rgb;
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
 vec3 sunTint=vec3(1.,.813,.577);
 vec3 direct=sunTint*sunTint*1.79;
 if(omen.w>.5){
    amb*=vec3(.881,.941,1.103);
    direct*=vec3(.89,.81,.82);
 }
 vec3 illumination=sqrt(amb*amb+direct*key*mask);
 vec3 lit=col*illumination;
 #if defined(TOWN) || defined(FLOOR)
 vec3 mirrorRay=reflect(-v,n);
 float exponent=mix(127.,9.,finishRough*finishRough);
 float spec=pow(max(0.,dot(mirrorRay,sun)),exponent)*mask;
 float gloss=(1.-finishRough);
 lit+=sunTint*spec*(.026+.085*gloss)+fres*gloss*.081*sky;
 #endif
 #ifdef TOWN
 {
 // Diffuse bounce from the plaza opens up the timber in shadow. Date
 // petioles and coconut bark have a paler, weathered face to the sky.
 float shadeWood=(1.-smoothstep(.09,.53,key*mask));
 if(abs(surface-16.)<.48||abs(surface-22.)<.48){
   lit+=col*vec3(.109,.13,.149);
   lit+=vec3(.011,.013,.017)*shadeWood;
 }else if(abs(surface-5.)<.48||abs(surface-8.)<.48||abs(surface-13.)<.48||abs(surface-14.)<.48){
   lit+=col*shadeWood*vec3(.197,.181,.17);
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
  lit=col*(1.04+.36*omen.x)+vec3(.085,.044,.017);
 }else if(surface>3.5&&surface<4.5){
  // Project rays against the approximate shop frontage and paving instead
  // of pinning reflections to the sky at infinity. Share the plaza probe
  // with the bong. Its own render pass uses plain, darkened panes.
  #ifndef REFLECTION_PASS
  if(detail>1.5){
    vec3 reach=vec3(abs(W.x)<21. ? 16.2:32.1,9.3,W.z<0.?36.8:22.3);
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
  lit+=spec*.78;
 }else if((surface>5.5&&surface<6.5)||(surface>39.5&&surface<40.5)){
  float translucency=pow(max(0.,-dot(n,sun)),.84)*(.45+.55*mask);
  float backlight=pow(max(0.,dot(-v,sun)),3.);
  lit+=col*vec3(.78,.596,.114)*(translucency*.7+.62*backlight);
  lit+=fres*vec3(.071,.058,.018);
 }
 }
 #endif
 #ifdef FLOOR
 vec2 city=W.xz;
 float road=step(9.745,abs(W.x))*step(abs(W.x),13.11)*step(W.z,12.722);
 float wood=step(12.722,W.z);
 float wet=road*.061+wood*.107+.034;
 float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.84,.251,.51)))),17.);
 vec3 reflected=vec3(0.);
 if(detail>1.5){
  float patina=valueNoise(city*1.9);
  float wave=(valueNoise(vec2(1.3*W.x,15.*W.z))-.5);
  vec2 rp=city-v.xz*(2.9/max(v.y,.22))*.63+vec2(wave,patina)*.38;
  if(omen.x>.14)reflected=streetGlow(vec3(rp.x,1.5,rp.y))*smoothstep(.14,.94,omen.x)*.29;
  wet+=smoothstep(.48,.75,patina)*(.164*road+.08)*(1.+wave*.47);
 }
 lit+=sunTint*.246*glint*mask*col.g;
 lit+=wet*(.21+fres)*(.26*sky+reflected);
 // Matte flagstones absorb more of the warm key than the mosaic or
 // the wet timber of the pier, particularly when viewed against the sun.
 float stone=smoothstep(3.92,4.04,length(city-vec2(0.,3.)))*(1.-wood)*(1.-road);
 lit*=mix(vec3(1.),vec3(.928,.898,.923),stone);
 lit*=.321+.679*floorAO;
 if(omen.w>.5){
    // Wind scours the central mosaic. Preserve the paving joints, shaded
    // recesses and wet streaks under a broken layer of blue-white powder.
    vec2 st=city+vec2(.6,-.18)*valueNoise(city*.76);
    float drift=valueNoise(st*.26)*.55+valueNoise(st*.93)*.27+valueNoise(city*3.1)*.18;
    float grit=valueNoise(city*31.);
    float ring=smoothstep(2.6,4.7,length(city-vec2(0.,3.)));
    float cover=smoothstep(.245,.618,drift+.145*(grit-.5)+.08*(1.-road)-.34*(1.-ring));
    vec3 snow=mix(vec3(.435,.518,.688),vec3(.916,.827,.825),mask*.826);
    snow*=.89+.107*grit+.18*col.g;
    snow*=.48+.52*floorAO;
    lit=mix(lit,snow,cover*.854);
    lit+=vec3(.175,.137,.092)*cover*smoothstep(.87,.971,grit)*mask;
    lit+=.097*streetGlow(W);
 }
 // A single bilinear lookup supplies thickness, dried residue and the
 // surface slope for sunset reflections. No full-screen water pass.
 vec4 fluid=texture2D(filmMap,groundUV(city));
 float coat=max(fluid.r,fluid.g);
 if(coat>.032){
    float grain=valueNoise(city*22.3);
    float cover=smoothstep(.096,.26,coat+.15*(grain-.5));
    float fresh=smoothstep(.04,.64,fluid.r);
    vec2 slope=(fluid.ba-.502)*.31;
    vec3 surfaceN=normalize(vec3(slope.x,1.,slope.y)+n*.24);
    float glimmer=pow(max(0.,dot(reflect(-v,surfaceN),sun)),56.);
    float grazing=pow(max(0.,1.-dot(surfaceN,v)),3.);
    vec3 stain=mix(vec3(.103,.018,.025),vec3(.385,.008,.021),fresh)*illumination*(.76+.28*grain);
    stain+=fresh*(.63*glimmer*sunTint*mask+sky*(.052+.41*grazing));
    stain+=fresh*vec3(.27,.088,.05)*exp(-abs(fluid.r-.31)*18.);
    lit=mix(lit,stain,cover*.854);
 }

 #endif
 #ifdef TOWN
 if(omen.w>.5){
    if(surface>44.5&&surface<45.5){
      float glow=.9+.1*sin(1.82*clock+W.x*1.16+W.y*.93+W.z);
      lit=col*glow*1.55+vec3(.105,.081,.047);
    }else if(surface>45.5&&surface<46.5){
      lit=vec3(.90,.947,1.)*illumination*.887;
    }else if(surface>46.5&&surface<47.5){
      float gl=pow(max(0.,dot(n,normalize(sun+v))),32.);
      lit=col*(.084+illumination)+sky*.26*fres+gl*vec3(1.,.86,.51);
    }else if(surface<40.5){
      float up=trueN.y;
      if(W.y>.13 && up>.31 && (surface<2.5||surface>4.5)){
        float flakes=valueNoise(W.xz*6.38+W.y*.59);
        float frosting=smoothstep(.61,.95,up+flakes*.39-.19);
        vec3 snow=mix(vec3(.39,.481,.649),vec3(.979,.877,.834),mask)*(.892+.145*flakes);
        lit=mix(lit,snow,frosting*(surface>39.5?.47:.79));
      }
    }
 }
 #endif
 #ifdef PRINT
 lit=col*(illumination*.827+.14);
 lit+=max(col-.18,vec3(.0))*.16*(1.-.61*key*mask);
 #endif
 #ifdef ACTOR
 lit+=col*.073+.066*fres*vec3(1.,.845,.53);
 #endif
 #ifdef COAST
${skylineSurface}
 if((surface>1.5&&surface<3.5)||(surface>8.5&&surface<9.5)){
  float carnival=.17+.75*max(omen.x,omen.w*.81);
  float flash=surface>8.5?sin(clock*3.-W.y*.76):0.;
  lit=mix(lit*.646,col*(1.29+.17*flash)+vec3(.053,.081,.099),carnival);
 }
 if(surface>10.5 && surface<24.5){
   float enamel=clamp(max(col.r,col.b)-min(col.r,col.b),0.,1.);
   lit+=col*(.24*enamel+.083)*.97;
   lit+=fres*sky*.121;
 }
 if(surface>40.5)lit+=col*omen.x*.25*vec3(.48,.27,.12);
 #endif
`
export const lightFinish = `
 float d=length(W-eye);
 float fog=1.-exp(-max(0.,d-5.)*.0052-max(0.,d-33.)*.0075);
 // Directional dusk haze, cooler above the roofline.
 float towardSun=pow(max(0.,dot(-v,sun)),6.);
 vec3 mist=mix(vec3(.854,.72,.687),vec3(.55,.617,.764),smoothstep(.05,.46,-v.y));
 mist+=vec3(.173,.072,.013)*towardSun;
 #ifdef COAST
 if((surface>1.5&&surface<3.5)||(surface>8.5&&surface<9.5))fog*=.92-.51*omen.x;
 else if(surface>10.5&&surface<24.5)fog*=.361;
 else if(surface>40.5)fog*=.74;
 else if(W.z>41.&&W.x>7.5)fog*=.642;
 #endif
 if(omen.w>.5){
   mist=mix(mist,vec3(.63,.666,.812),.73);
   fog=1.-(1.-fog)*exp(-max(0.,d-6.)*.0062);
 }
 mist=mix(mist,vec3(.397,.149,.158),omen.x);
 fog=1.-(1.-fog)*exp(-omen.x*max(0.,d-6.)*.0125);
 lit=mix(lit,mist,fog);
 #if defined(TOWN) || defined(PRINT) || defined(ACTOR) || defined(FLOOR) || defined(COAST) || defined(HAND) || defined(PROP)
 float luminance=dot(lit,vec3(.26,.61,.13));
 lit=mix(vec3(luminance),lit,.923);
 #ifdef COAST
 lit=mix(vec3(luminance),lit,surface>10.5&&surface<24.5?1.27:.802);
 #endif
 #endif
 gl_FragColor=vec4(lit,opacity);
`
