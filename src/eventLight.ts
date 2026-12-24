import { Vector4 } from '@babylonjs/core/Maths/math.vector'

// Use a fixed light budget for the player, strongest hit and closest fire.
// The short sky effect is driven exclusively by an explicit blood moon cast.
export const omen = new Vector4() // blood moon, ascension, world time, winter
export const source = new Vector4() // player position and intensity in [0,1] for Joint, [-1,0] for Blatt and [2,3] for Towelie
export const nova = new Vector4() // strongest nearby impact
export const fireLight = new Vector4()
export const sigil = new Vector4() // skill readiness, blood moon charges, cast, active smoke power
export const eventUniforms = `
uniform vec4 omen,sourceLight,nova,sigil,fireLight;
`

export const eclipseSky = `
 if (omen.x>.002) {
   float phase=omen.x;
   float t=omen.z;
   vec3 axis=night?moon:normalize(vec3(-.257,.244,1.));
   vec3 dx=normalize(cross(vec3(0.,1.,0.),axis));
   vec3 dy=cross(axis,dx);
   vec3 look=r;
   if(r.y<0.) look=normalize(vec3(r.x+sin(t*1.24+worldPos.z*.93)*.031,-r.y*.91,r.z));
   vec2 local=vec2(dot(dx,look),dot(dy,look));
   float sunward=smoothstep(.35,.91,dot(look,axis));
   float radius=night?mix(.038,.127,phase):.109+.018*phase;
   float dist=length(local)/radius;
   float az=atan(local.y,local.x);
   float rim=abs(dist-1.);
   float scar=noise(local*55.+.064*t);
   vec2 field=look.xz/(.195+look.y);
   field+=vec2(.045*t,.067*t);
   float roll=noise(field*1.87+t*.026);
   float shelf=.61*roll+.29*noise(field*4.77+roll*1.8-t*.031)+.10*noise(field*12.7);
   vec3 cold=mix(vec3(.069,.034,.106),vec3(.041,.062,.157),look.y);
   float horizon=exp(-look.y*4.2);
   float distant=clamp(dot(c,vec3(.299,.578,.123)),0.,1.);
   vec3 ruin=cold*(1.17+.54*distant)+vec3(.293,.063,.029)*horizon;
   ruin+=vec3(.91,.238,.043)*exp(-look.y*12.)*(.37+shelf*.62);
   ruin+=vec3(.34,.102,.049)*sunward*exp(-dist*.315);
   // Lit undersides and black centres in two wind-sheared cloud decks.
   float cloud=smoothstep(.32,.68,shelf+.13*distant);
   ruin=mix(ruin,vec3(.056,.029,.081)+distant*vec3(.27,.178,.207),cloud*.83);
   ruin+=vec3(.447,.104,.033)*exp(-abs(shelf-.43)*16.)*(horizon+.467*sunward);
   ruin+=vec3(.267,.115,.086)*distant;
   float filament=noise(vec2(az*18.,dist*3.-t*.21));
   float rays=pow(.5+.5*sin(az*47.+filament*7.7+t*.18),3.);
   vec3 glow=vec3(1.,.207,.018)*exp(-rim*2.24)*(.52+.316*filament+.24*rays);
   glow+=vec3(1.,.57,.108)*exp(-rim*16.)*(.68+scar);
   glow+=vec3(1.,.91,.612)*exp(-rim*69.);
   glow+=vec3(.49,.148,.053)*exp(-dist*.651)*(.173+filament*.36+rays*.09);
   float disk=sunward*(1.-smoothstep(.955,1.008,dist));
   ruin=mix(ruin,vec3(.033,.014,.036)+.03*scar,disk);
   ruin+=glow*sunward*smoothstep(.78,.97,dist)*(1.-.52*cloud);
   float wake=noise(vec2(worldPos.x*.4-worldPos.z*.72,t*.18+worldPos.z*1.16));
   if(r.y<0.) ruin=mix(c*vec3(.63,.381,.46)+vec3(.105,.022,.021),ruin,.21+.36*wake);
   c=mix(c,ruin,phase);
 }
`

export const eventGrade = `
 {
   float power=omen.y;
   float gloom=omen.x;
   bool tide=sourceLight.w>=2.;
   vec3 flame=tide?vec3(.087,.785,1.):sourceLight.w<0.?vec3(.248,.956,.481):vec3(1.,.357,.084);
   vec3 delta=sourceLight.xyz-W;
   vec3 toBlast=nova.xyz-W;
   float keyGlow=(tide?sourceLight.w-2.:abs(sourceLight.w))/(1.+dot(delta,delta)*.835);
   float brilliancy=nova.w/(1.+dot(toBlast,toBlast)*1.46);
   #if defined(TOWN) || defined(FLOOR) || defined(PRINT) || defined(COAST) || defined(PROP)
   float lamps=0.;
   #ifdef TOWN
    lamps=step(2.5,surface)*step(surface,3.5);
   #endif
   float lightness=dot(lit,vec3(.22,.62,.16));
   vec3 charcoal=lit*mix(vec3(.51,.443,.557),vec3(.761,.581,.493),key*mask);
   charcoal+=vec3(.017,.018,.036)+lightness*vec3(.053,.038,.071);
   charcoal+=vec3(.339,.073,.018)*smoothstep(.15,.83,dot(n,normalize(vec3(-.36,.214,1.))))*(.17+.37*mask);
   charcoal+=fres*vec3(.14,.053,.022);
   lit=mix(lit,charcoal,gloom*(1.-.82*lamps));
   #ifdef TOWN
   lit+=lamps*vec3(.346,.114,.021)*gloom;
   #endif
   #endif
   #if defined(HERO) || defined(HAND)
   float gem=floor(U.x+.08);
   if(gem>=20.&&gem<28.){
     float ready=gem<20.5?sigil.x:step(gem-20.,sigil.y);
     vec3 jewel=gem<20.5 ? flame : vec3(1.,.026,.061);
     float pulse=sin(omen.z*2.35);
     float flare=(gem>20.5&&sigil.y>=4.)?1.09+.13*pulse:1.;
     lit=jewel*(.109+ready*flare*(1.15+.19*pulse))+(.41*fres+.12)*ready;
   }
   // The seam on the glove shows the active smoke power.
   if(gem==9. && abs(sigil.w)>.0){
     vec3 thread=sigil.w>1.5 ? vec3(1.,.61,.12) : sigil.w<0. ? vec3(.79,.43,1.) : vec3(.18,.92,.46);
     lit+=thread*(.15+.04*sin(omen.z*3.3))*fres;
   }
   if(power>.001){
     float part=floor(U.x+.08);
     vec2 st=vec2(fract(U.x)*2.1,U.y);
     float wave=.46+.54*sin(omen.z*2.38+st.y*6.);
     float wriggle=valueNoise(st*13.1);
     float tear=abs(valueNoise(st*4.1+.44*wriggle)-.54);
     float split=exp(-tear*116.);
     float vellum=part==32.?1.:step(2.5,part)*step(part,3.5);
     float vein=step(4.5,part)*step(part,7.5);
     float leather=step(8.5,part)*step(part,10.);
     lit*=1.-(.31*vellum+.14*vein)*power*pow(wriggle,.6);
     lit+=flame*power*(.25+.32*wave)*(split+.21*exp(-tear*23.))*(vellum+.66*vein+.53*leather);
     lit+=flame*power*(fres*.19+.09*step(5.5,part)*step(part,6.5));
     lit+=vec3(.22,.114,.034)*power*(1.-smoothstep(1.5,2.5,part));
   }
   if(power>.01 && gem==14.)lit+=flame*power*(.81+.24*sin(omen.z*4.6+W.y*12.));
   if(power>.84 && (gem==5.||gem==3.||gem==7.||gem==32.)){
     // The final form burns through from below. Keep the stamped seal legible.
     float ch=abs(valueNoise(bindPoint.xy*8.+bindPoint.z*3.)-.47+.06*sin(omen.z*1.73));
     float edge=1.-smoothstep(.006,.039,ch);
     lit=mix(lit,lit*vec3(.39,.31,.38),smoothstep(.043,.16,ch)*.83);
     lit+=flame*edge*(.68+.21*sin(omen.z*3.+bindPoint.y*5.));
   }
   if(sigil.y>=4. && gem==9.)lit+=vec3(.29,.012,.019)*(.73+.32*sin(omen.z*3.47))*(.12+fres);
   lit+=flame*sigil.z*max(0.,fres-.27)*.42;
   #endif
   #if defined(ACTOR) || defined(HAND)
   lit+=vec3(.934,.389,.166)*fres*gloom*.508;
   #else
   lit+=flame*keyGlow*(.149+.474*max(0.,dot(n,normalize(delta+vec3(.0001)))))*(.657+fres);
   #endif
   lit+=vec3(1.,.375,.071)*brilliancy*(.173+.44*max(0.,dot(n,normalize(toBlast+vec3(.0001)))));
   #if defined(TOWN) || defined(FLOOR) || defined(ACTOR) || defined(HAND) || defined(PROP)
   if(fireLight.w>.001){
     vec3 ray=fireLight.xyz-W;
     float f=fireLight.w/(1.+dot(ray,ray)*1.32);
     vec3 dir=normalize(ray+vec3(.0001));
     float flameSpec=pow(max(0.,dot(reflect(-v,n),dir)),16.);
     lit+=vec3(1.,.303,.059)*f*(.051+.58*max(0.,dot(n,dir))+.22*flameSpec+.098*fres);
   }
   #endif
   #ifdef PROP
   if(surface>59.5){
     float scratch=valueNoise(W.xy*236.+W.z*169.);
     float gloss=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.49,.72,-.34)))),28.);
     float strip=exp(-abs(reflect(-v,n).y-.42)*13.);
     vec3 metal=lit*(.79+.31*scratch+.55*key*mask)+vec3(1.,.786,.412)*gloss;
     metal+=sky*strip*.37+col*.153+vec3(.73,.942,1.)*fres*.336;
     if(surface>62.5 && surface<63.5) metal=mix(metal,flame,.52)+vec3(.16,.086,.041)*(.51+fres);
     if(surface>64.5 && surface<65.5) {
        float tipGrain=valueNoise(W.xy*27.+W.z*19.);
        metal=lit*(.69+.38*tipGrain)+vec3(.34,.48,.12)*(.24+.63*key+.56*fres);
        metal+=vec3(.99,.88,.48)*gloss;
     }
     if(surface>63.5 && surface<64.5) metal=lit*.79+col*.09+fres*.104;
     lit=metal;
   }
   #endif
 }
`
