import { atlasSpan, atlasZ } from './layout'
import { skylineSurface } from './skyline'
import { districtLibrary, districtSurface } from './districtShader'
import { Vector4 } from '@babylonjs/core/Maths/math.vector'
const moonX = 0.105
export const moonDirection = `vec3(${moonX},.246,1.)`
/** Light projection on the paving, quality setting, shadow texel pitch */
export const light = new Vector4(1.587, -0.458, 1, 1 / 2048)
// Steepen the moonlight relative to the actual sky disc so tall buildings
// don't put the entire plaza into shadow. Both shadow passes share this vector.
export function setWinterLight(winter: boolean) {
  light.x = winter ? -1.65 * moonX : 1.587
  light.y = winter ? -1.65 : -0.458
}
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
#ifdef FLOOR
// Blue stores visibility at y=0. Combine adjacent weights of a cubic
// B-spline so the GPU reconstructs a 4x4 footprint with four linear reads.
// Both shadow maps use the same grid, including at medium quality.
float groundOcclusion(sampler2D source,vec2 lo,vec2 hi,vec2 weight){
 vec2 a=vec2(texture2D(source,lo).b,texture2D(source,vec2(hi.x,lo.y)).b);
 vec2 b=vec2(texture2D(source,vec2(lo.x,hi.y)).b,texture2D(source,hi).b);
 vec2 row=mix(a,b,weight.y);
 return mix(row.x,row.y,weight.x);
}
#else
float shadowTap(sampler2D source,vec2 p,float h){
 // Non-planar receivers compare actual blocker heights in RG. Interpolation
 // across a silhouette would invent a ramp between the street and a roof.
 vec2 center=lighting.w*(floor(p/lighting.w)+.5);
 float blocker=dot(texture2D(source,center).rg,vec2(24.,24./255.));
 return smoothstep(.013,.072,blocker-h);
}
#endif
float solar(vec3 position,vec3 norm){
 if(lighting.z<1.5)return 1.;
 #ifdef FLOOR
 vec2 pixel=shadowUV(position)/lighting.w-.5;
 vec2 f=fract(pixel),g=1.-f;
 vec2 left=g*g*g/6.,right=f*f*f/6.;
 vec2 weight=right+(4.+g*g*(3.*g-6.))/6.;
 vec2 center=floor(pixel)+.5;
 vec2 lo=lighting.w*(center-left/(1.-weight));
 vec2 hi=lighting.w*(center+1.+right/weight);
 float solid=groundOcclusion(architecture,lo,hi,weight);
 if(solid>.999)return 0.;
 return (1.-solid)*(1.-groundOcclusion(sundial,lo,hi,weight));
 #else
 float bias=lighting.w*shadowSpan;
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
 #endif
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
 #ifdef EVERGREEN
 // Several canopies overlap. Inner-to-outer occlusion is already painted
 // on every spray. Sample both shadow maps only for solid ornaments.
 if(surface>47.5)mask=.43+.53*smoothstep(.15,.83,lum);
 else
 #endif
 if(detail>1.5)mask=solar(W,trueN);
 #endif
 vec3 amb=mix(vec3(.483,.418,.403),vec3(.647,.648,.703),lum);
 vec3 sunTint=vec3(1.,.813,.577);
 vec3 direct=sunTint*sunTint*1.79;
 vec3 fairy=vec3(0.);
 if(omen.w>.5){
    amb*=vec3(.435,.54,.789);
    sunTint=vec3(.52,.675,.99);
    direct=sunTint*sunTint*.46;
    sky*=vec3(.234,.363,.625);
    #if defined(TOWN) || defined(ACTOR) || defined(FLOOR) || defined(PROP) || defined(HAND) || defined(PRINT)
    // Reuse the analytic pools of light, including for the snow layer.
    fairy=streetGlow(W);
    amb+=fairy*.393;
    #endif
    #if defined(HERO) || defined(HAND)
    amb+=vec3(.29,.215,.156)*(.55+.45*max(0.,dot(n,v)));
    #elif defined(ACTOR)
    amb+=vec3(.197,.13,.073);
    #endif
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
   lit+=col*shadeWood*vec3(.197,.181,.17)*(1.-.62*omen.w);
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
  lit=col*(1.04+.36*omen.x+.39*omen.w)+vec3(.085,.044,.017);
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
    vec3 pane=textureCube(seafront,aimed*vec3(1.,-1.,1.),1.24).rgb;
    float horizon=smoothstep(-.23,.37,mirrorRay.y);
    float dust=valueNoise(W.xy*17.6+W.z*vec2(12.,.9));
    vec3 cabin=lit*.62+vec3(.014,.019,.027);
    vec3 window=mix(cabin,pane*vec3(.74,.808,.881),.292+.112*horizon+.42*fres);
    float streak=1.-smoothstep(.0,.051,abs(mirrorRay.y-.097-.09*mirrorRay.x));
    lit=window*(.92+dust*.083)+sky*(.051*streak+.103*fres);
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
  lit+=col*mix(vec3(.78,.596,.114),vec3(.124,.231,.341),omen.w)*(translucency*.7+.62*backlight);
  lit+=fres*vec3(.071,.058,.018);
 }
 }
 #endif
 #ifdef FLOOR
 vec2 city=W.xz;
 float road=step(9.745,abs(W.x))*step(abs(W.x),13.11)*step(W.z,12.722);
 float wood=step(12.722,W.z);
 float wet=road*.061+wood*.107+.034;
 float glint=pow(max(0.,dot(reflect(-v,n),normalize(mix(vec3(-.84,.251,.51),${moonDirection},omen.w)))),17.);
 vec3 reflected=vec3(0.);
 if(detail>1.5){
  float patina=paving.y;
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
    // Weathering follows each surface. Reuse the scanned relief and the
    // low frequencies that already break up the repeating paving texture.
    float closeup=1.-smoothstep(5.,16.,length(W-eye));
    float grit=closeup>.001?mix(.5,valueNoise(city*26.),closeup):.5;
    float drift=.48*paving.x+.26*paving.y+.26*valueNoise(city*vec2(.89,.46)+paving.x);
    float seam=1.-smoothstep(.224,.493,paving.z);
    float ring=smoothstep(2.6,4.76,length(city-vec2(0.,3.)));
    float scuff=abs(abs(W.x)-11.39+.114*sin(.44*W.z)+.053*(paving.y-.5));
    float track=road*(1.-smoothstep(.077,.229,abs(scuff-.742)));
    float depth=drift+.124*(grit-.5)+.086*seam-.336*(1.-ring)-.173*wood-.086*road;
    depth+=.111*(1.-floorAO)-.253*track-.086*paving.w;
    float cover=smoothstep(.153,.562,depth);
    // Cold diffuse skylight in the shade, warmer crystals on the crests.
    float slope=clamp(.24+key*.99,.28,.96);
    vec3 snow=mix(vec3(.116,.17,.299),vec3(.318,.429,.601),mask*slope);
    snow*=.827+.094*grit+.146*paving.z+.105*drift;
    snow*=.337+.663*floorAO;
    lit=mix(lit*(1.-.135*track),snow,cover*(.925-.144*wood-.173*track));
    float crystal=smoothstep(.821,.973,grit)*mask;
    lit+=cover*(sunTint*(.152*crystal+.083*glint*mask)+vec3(.034,.046,.078)*fres);
    lit+=.403*fairy*floorAO;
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
      float core=pow(abs(dot(n,v)),1.44);
      lit=col*glow*(1.19+.57*core)+vec3(.91,.739,.427)*(.132+.63*core*core);
    }else if(surface>47.5){
      float fill=pow(max(0.,dot(-v,sun)),2.);
      lit+=col*vec3(.152,.163,.173)*(.52+fill);
      lit+=vec3(.059,.045,.016)*fres;
    }else if(surface>45.5&&surface<46.5){
      float wrap=smoothstep(-.52,.98,dot(trueN,sun));
      float fluff=1.-smoothstep(3.,16.,length(W-eye));
      float grain=.5;
      if(fluff>.001){
        vec2 st=W.xz+W.y*vec2(.331,.762);
        grain=mix(.5,.71*valueNoise(st*68.)+.29*valueNoise(st*19.),fluff);
      }
      vec3 ice=mix(vec3(.186,.25,.389),vec3(.394,.498,.704),lum);
      ice=mix(ice,vec3(.564,.712,.948),wrap*mask*.81)+.32*fairy;
      lit=col*(ice*(.897+.2*grain)+sky*(.105*fres)+sunTint*mask*.172*smoothstep(.793,.97,grain));
    }else if(surface>46.5&&surface<47.5){
      float gl=pow(max(0.,dot(n,normalize(sun+v))),56.);
      float stripe=1.-smoothstep(.043,.195,abs(mirrorRay.y-.25));
      vec3 lacquer=mix(col*illumination,col*vec3(.174,.132,.118),.32*(1.-lum));
      lit=lacquer+sky*(.075+.36*fres)+vec3(1.,.816,.456)*(.164*stripe+gl*(.47+.79*mask));
    }else if(surface<40.5){
      float up=trueN.y;
      if(W.y>.13 && up>.31 && (surface<2.5||surface>4.5)){
        float flakes=valueNoise(W.xz*6.38+W.y*.59);
        float frosting=smoothstep(.588,.973,up+flakes*.45-.24);
        vec3 snow=mix(vec3(.15,.202,.356),vec3(.439,.548,.724),mask)*(.892+.145*flakes)+.28*fairy;
        float amount=(abs(surface-10.)<.48||abs(surface-6.)<.48)?.24:(surface>39.5?.46:.76);
        snow*=clamp(.94+.31*(key-.5)+.145*(finishRough-.54),.788,1.083);
        lit=mix(lit,snow,frosting*amount);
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
   mist=mix(vec3(.244,.209,.381),vec3(.07,.127,.263),smoothstep(.0,.37,-v.y));
   mist+=vec3(.041,.084,.144)*towardSun;
   fog=1.-(1.-fog)*exp(-max(0.,d-6.)*.0049);
   #ifdef TOWN
   if(abs(surface-45.)<.48||abs(surface-3.)<.48)fog*=.47;
   #endif
 }
 #ifdef COAST
 // Preserve depth between the first and last row of hotel windows.
 if(surface>.5 && surface<1.5)fog*=.756;
 #endif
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
