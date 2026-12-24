// Matching surface response on both the player's wardrobe and the camera-local
// gloves. Atlas layout is shared with heroTexture. Each region has its own UV
// scale, relief and roughness. The dye is applied before the final specular.
export const equipmentFinish = `
{
 float piece=floor(U.x+.08);
 vec2 uv=vec2((U.x-piece)*2.105263,U.y);
 bool metal=(piece==1.||piece==2.||piece==13.||piece==16.);
 bool paper=piece==3.,burn=piece==4.,leaf=piece==5.,ash=piece==17.;
 bool denim=piece==8.||piece==15.;
 bool hide=piece==9.||piece==18.||piece==19.;
 float t=motion.w;
 float drawHeat=max(clamp(-pose.w/.79,0.,1.),clamp(pose.z-2.,0.,1.));
 vec2 panel=vec2(.5,.0);
 vec2 vtex=uv;
 if(paper){panel=vec2(0.);vtex=uv*vec2(1.86,1.63);}
 if(leaf){panel=vec2(0.,.5);vtex=uv*vec2(.501,1.462);}
 if(burn||ash){panel=vec2(.5);vtex=uv*vec2(3.88,.739);}
 if(denim)vtex=uv*vec2(1.31,1.04);
 vec4 fabric=texture2D(heroMap,panel+.003+fract(vtex)*.494);
 float weave=fabric.r-.5;
 vec3 dp1=dFdx(W),dp2=dFdy(W);
 vec2 du=dFdx(vtex),dv=dFdy(vtex);
 vec3 a=cross(dp2,n),b=cross(n,dp1);
 vec3 tangent=a*du.x+b*dv.x,bitangent=a*du.y+b*dv.y;
 float g=inversesqrt(max(1.e-14,max(dot(tangent,tangent),dot(bitangent,bitangent))));
 float bump=paper?.964:leaf?.964:burn||ash?1.13:denim?.61:hide?.572:.247;
 vec3 microsurface=normalize(n+bump*g*((fabric.g-.5)*tangent+(fabric.b-.5)*bitangent));
 vec3 ray=reflect(-v,microsurface);
 float edge=pow(1.-clamp(abs(dot(microsurface,v)),.0,1.),3.);
 float exposure=max(0.,dot(microsurface,sun))*mask;
 float sheen=pow(max(0.,dot(ray,sun)),metal?55.:hide?21.:12.)*mask;
 float bounce=pow(max(0.,dot(ray,normalize(vec3(.48,.71,-.542)))),19.);
 float dark=dot(col,vec3(.247,.642,.111));
 float gain=clamp(1.+.451*(exposure-key*mask)+.214*(microsurface.y-n.y),.56,1.54);
 vec3 tinted=lit*gain;
 bool lagoon=outfit>.5&&outfit<1.5,club=outfit>1.5&&outfit<2.5,gilded=outfit>2.5;
 vec3 dye=lagoon?vec3(.24,.778,.806):club?vec3(.748,.261,.566):vec3(1.,.693,.25);
 vec3 thread=lagoon?vec3(.84,.966,.985):club?vec3(.25,.834,.94):vec3(.985,.795,.352);
 vec3 brass=lagoon?vec3(.618,.788,.812):club?vec3(.641,.33,.449):vec3(1.,.729,.252);
 if(metal){
    vec3 surfaceColor=outfit>.5?mix(tinted,brass*(.64+.73*dark),piece==16.?.199:.58):tinted;
    float horizon=smoothstep(-.4,.51,ray.y);
    float polish=piece==16.?.37:1.;
    vec3 chrome=mix(vec3(.135,.098,.067),sky,.41+.43*horizon);
    lit=surfaceColor*(.548+.36*horizon+.244*exposure+weave*.31);
    lit+=polish*(chrome*(.131+.361*edge)+sunTint*sheen*.568+.159*bounce);
 }else if(paper){
    // Cylindrical registration prints the mark in the wrapping itself.
    vec2 printUV=vec2(.5+(.5-uv.x)*2.759,.5+(.527-uv.y)*2.384);
    vec4 stamp=texture2D(heroMap,clamp(printUV,.003,.997)*.5);
    float ink=stamp.a*(.969-.491*pow(abs(weave),.68));
    float tint=clamp(.27+.89*dark+.213*weave,.48,1.27);
    vec3 pigment=lagoon?vec3(.025,.206,.28):club?vec3(.722,.138,.419):gilded?vec3(.289,.115,.071):vec3(.14,.213,.086);
    vec3 wrap=tinted*(.951+1.116*weave);
    if(lagoon)wrap=mix(wrap,wrap.bgr*vec3(.859,1.059,1.095),.61);
    if(club)wrap=mix(wrap,wrap.bgr*vec3(.538,.279,.678),.847);
    if(gilded)wrap=mix(wrap,brass*(.713+.559*weave+.35*exposure),.657);
    float ashLine=uv.y+.025*weave+.016*sin(uv.x*69.+1.);
    float toast=smoothstep(.813,.993,ashLine);
    float scorch=smoothstep(.911,1.,ashLine);
    lit=mix(wrap,pigment*(.57+.32*gain+.27*exposure+.56*weave),ink);
    lit=mix(lit,vec3(.366,.211,.116)*tint,toast*.818);
    lit=mix(lit,vec3(.092,.061,.041)*(.71+weave),scorch);
    // The hemp wrap compresses the paper and leaves a contact stain.
    float belt=abs(uv.y-.108-.0062*sin(12.566*uv.x+.41)-.003*cos(44.*uv.x));
    float strain=1.-smoothstep(.028,.073,belt-.019*weave);
    lit*=mix(vec3(1.),vec3(.474,.412,.311),strain);
    lit*=mix(vec3(.79,.681,.571),vec3(1.),smoothstep(.0,.148,uv.y));
    lit+=.041*edge+.021*sheen;
 }else if(burn){
    float centre=.429+.057*sin(uv.x*61.+.526)+.033*cos(uv.x*171.);
    float fissure=.77*fabric.a+.23*texture2D(heroMap,.504+fract(vec2(7.7,.76)*uv+.046)*.49).a;
    float heat=1.-abs(uv.y-centre)*3.49;
    heat+=1.51*(fissure-.59)+.078*sin(20.*uv.x+5.68*t)+.101*sin(67.*uv.x-4.34*t);
    heat+=drawHeat*(.236+.073*sin(t*19.));
    float ember=smoothstep(.232,.659,heat);
    vec3 fire=mix(vec3(.628,.093,.014),vec3(1.,.503,.032),smoothstep(.42,.93,heat));
    fire=mix(fire,vec3(1.,.943,.452),smoothstep(.92,1.42,heat));
    lit=mix(tinted*(.936+1.543*weave),fire,ember);
    lit+=vec3(.381,.077,.014)*max(.0,heat-.041);
 }else if(ash){
    lit=tinted*(1.054+1.896*weave)+.085*sheen;
    lit+=vec3(.117,.109,.094)*smoothstep(.073,.251,weave);
 }else if(leaf){
    // Each half blade is parameterised along its secondary veins. Curved
    // veinlets branch from that axis, tapering towards the sawtooth rim.
    float across=abs(uv.x*2.-1.),row=uv.y*11.-.857143;
    float rib=abs(fract(row+.5)-.5);
    float twigs=across*4.43+rib*(1.359-.61*across)+.074*sin(25.*uv.y+15.*across)+weave*.102;
    float width=max(.021,fwidth(twigs)*.491);
    float ink=1.-smoothstep(.0,width+.046,abs(fract(twigs+.5)-.5));
    ink*=min(1.,.049/width)*smoothstep(.021,.093,rib)*(1.-smoothstep(.25,.5,rib));
    float veinlets=fabric.a;
    vec3 gathered=tinted*(1.057+1.32*weave-.216*veinlets);
    float curve=1.-smoothstep(.021,.213,rib);
    float fold=1.-smoothstep(.025,.123,across);
    gathered*=1.-.219*fold-.217*curve*(1.-across*.47);
    gathered+=vec3(.113,.106,.064)*ink;
    if(outfit>.5){
     vec3 cold=lagoon?vec3(.057,.381,.317):club?vec3(.267,.115,.266):vec3(.532,.384,.112);
     gathered=mix(gathered,cold*(.321+.435*gain+.44*exposure+.468*weave)*(.31+dark*2.7),.824);
    }
    float lightBack=max(0.,dot(-microsurface,sun));
    float cuticle=smoothstep(.395,.501,abs(uv.x-.5));
    lit=gathered+vec3(.315,.331,.122)*(.254*veinlets+.117*lightBack+.246*sheen);
    lit+=cuticle*vec3(.185,.174,.082)*(.319+.54*lum+.327*lightBack);
    float rim=pow(across,18.)*(.407+.319*lum);
    lit+=rim*vec3(.221,.216,.122);
    float facing=clamp(dot(microsurface,normalize(vec3(-.69,.583,-.47))),.0,1.);
    float satin=pow(facing,5.)*(.093+.107*weave);
    lit+=vec3(.952,.91,.589)*(satin+.081*veinlets*lightBack);
    lit+=drawHeat*vec3(.314,.258,.026)*veinlets*(.26+.74*lightBack);
    lit+=vec3(.045,.037,.021)*smoothstep(.064,.284,abs(uv.x-.5))*max(.0,microsurface.y);
    lit+=vec3(.36,.312,.151)*edge*.314;
 }else if(piece==6.||piece==7.){
    vec3 tendon=outfit>.5?mix(tinted,dye*(.37+dark*.817),.564):tinted;
    lit=tendon*(.94+weave*.576)+vec3(.082,.069,.049)*(edge+.614*sheen);
    if(piece==6.)lit+=vec3(.711,.658,.384)*(.076*lum+.135*bounce+.107*sheen);
 }else if(denim||hide){
    float twill=sin(uv.x*551.+uv.y*328.)*sin(uv.x*317.-uv.y*353.);
    vec3 leather=tinted*(1.01+weave*.475+.046*twill);
    if(outfit>.5){
      vec3 lin=lagoon?vec3(.14,.249,.271):club?vec3(.189,.117,.211):vec3(.263,.119,.086);
      leather=mix(leather,lin*(.391+.801*dark+.447*exposure+.177*weave),denim?.463:.682);
    }
    float lustre=denim?.34:piece==19.?.671:1.;
    lit=leather+lustre*(sunTint*.102*sheen+.073*bounce+.12*edge)+.009*fabric.a;
    lit+=lustre*vec3(.039,.032,.025)*smoothstep(.05,.96,lum);
    if(piece==19.){
     float dust=(1.-smoothstep(.0,.619,uv.y))*(.601+.684*weave);
     lit+=vec3(.091,.072,.054)*dust;
    }
 }else if(piece==10.||piece==11.||piece==12.){
    float twist=sin(uv.x*69.+uv.y*261.);
    float grit=piece==10.?.842+.312*weave:.926+.214*weave+.074*twist;
    vec3 trim=outfit>.5?mix(tinted,thread*(.318+.73*dark),piece==10.?.192:.616):tinted;
    lit=trim*grit+.035*sheen+.03*edge;
    if(piece==10.||piece==11.)lit+=col*(piece==10.?.184:.095);
 }else if(piece==32.){
    // Woven terry pile, stripes and binding follow both faces of the towel.
    vec3 base=outfit<.5?col:lagoon?vec3(.11,.734,.764):club?vec3(.784,.27,.603):vec3(.977,.634,.178);
    float h=uv.y;
    float stripe=min(min(abs(h-.157),abs(h-.211)),min(abs(h-.833),abs(h-.881)));
    float aa=clamp(fwidth(h),.0005,.022);
    float band=1.-smoothstep(.01,.012+aa,stripe);
    float rim=1.-smoothstep(.014,.019+aa,stripe);
    vec2 weaveUV=uv*vec2(4.3,6.6);
    vec4 fibres=texture2D(heroMap,vec2(.503,.003)+fract(weaveUV)*.494);
    float pile=(fibres.r-.5)*.81+(fibres.g-.5)*.38;
    float grain=hash21(floor(uv*vec2(394.,631.)))-.5;
    float facing=clamp(1.-length(fwidth(uv))*36.,0.,1.);
    vec3 towel=mix(base*(1.-.18*rim),vec3(.998,.986,.96),band);
    lit=towel*(illumination*.862+.162)*(1.+.95*pile+.396*grain*facing)+sky*(.074+.128*max(.0,pile))*edge;
    if(bindPoint.z>.06){
      vec2 orbit=vec2(abs(bindPoint.x)-.115,bindPoint.y-1.752)/vec2(.127,.187);
      lit*=.76+.24*smoothstep(.74,1.19,length(orbit));
    }
    float hem=min(abs(h-.032),abs(h-.956));
    lit*=1.-.104*(1.-smoothstep(.0,.004+aa,hem))*(.5+.5*cos(uv.x*461.));
 }else if(piece==33.){
    vec2 eyeUv=vec2(abs(bindPoint.x)-.115,bindPoint.y-1.777)/vec2(.122,.184);
    float blink=max(smoothstep(.991,.999,cos(t*1.63+.16*sin(t*.4))),.92*drawHeat);
    float lid=.198-.227*eyeUv.x-.094*eyeUv.x*eyeUv.x-1.19*blink+.043*sin(t*1.71);
    float gaze=sign(bindPoint.x)*.157*sin(t*1.15+.44*sin(3.*t));
    float pupil=1.-smoothstep(.172,.218,length((eyeUv-vec2(-.257+gaze,-.042))*vec2(1.,1.16)));
    float vein=sin(21.*eyeUv.x+9.*eyeUv.y+2.*sin(18.*eyeUv.y));
    vec3 sclera=vec3(1.,.844,.763)-vec3(.0,.121,.113)*smoothstep(.66,.93,length(eyeUv))*smoothstep(.86,.99,vein);
    vec3 cap=outfit<.5?vec3(.545,.573,.835):dye;
    vec3 iris=mix(sclera,vec3(.087,.054,.096),pupil);
    iris+=vec3(.759,.765,.802)*pupil*(1.-smoothstep(.011,.052,length(eyeUv-vec2(-.295+gaze,.012))));
    iris*=1.-.156*exp(-abs(lid-eyeUv.y)*16.);
    iris=mix(iris,cap,smoothstep(lid-.013,lid+.012,eyeUv.y));
    lit=iris*(illumination*.51+.493)+.025*sheen;
 }else if(piece==34.||piece==36.){
    lit=col*(illumination*.74+.28);
 }else if(piece==35.||piece==37.){
    lit=col*(illumination*.789+.193)+sky*.071*edge+.059*sheen;
 }else if(piece==14.){
    float inhale=clamp(-pose.w/.79,0.,1.);
    vec3 core=col.g>col.r?vec3(.373,.712,.39):vec3(1.,.426,.061);
    lit=core*(.187+.197*sheen+.046*sin(t*3.13)+inhale*(.581+.176*cos(t*7.23))+weave*.128);
 }else{
    lit=tinted*(.934+.162*weave)+.035*edge;
 }
 // Local ember bounce follows the mouth of each model in bind space.
 if(pose.z>2.&&bindPoint.z>.0){
    vec3 dp=bindPoint-vec3(.036,1.364,.504);
    float glow=drawHeat*(.84+.16*sin(t*27.))/(1.+18.*dot(dp,dp));
    lit+=vec3(.326,.099,.017)*glow;
 }
}
`

// Only the suede reinforcements take the winter dye. Keep the glove IDs
// separate from suede boots, sleeves and the player's unlocked outfits.
export const gloveFinish = `
if(abs(surface)>8.5 && abs(surface)<14.5){
  float panelId=floor(U.x+.08);
  if(panelId==19. && omen.w>.5 && outfit<.5){
    float grain=dot(lit,vec3(.35,.52,.13));
    vec3 cordovan=vec3(1.63,.346,.383)*grain+vec3(.047,.004,.006);
    lit=mix(lit,cordovan,.92)+sky*(.051*fres+.018*lum);
  }else if(panelId==18. || panelId==9.){
    // Cold grazing reflections pick out the dark leather and waxed straps.
    lit+=sky*(.054*fres+.017*lum);
    if(panelId==18.)lit*=vec3(.79,.86,.97);
  }
}
`

export const equipmentSurface = `
#ifdef HAND
 lit+=col*(.065+.158*omen.x);
${equipmentFinish}
${gloveFinish}
#endif
#ifdef PROP
{
 vec3 mirror=reflect(-v,n);
 float glint=pow(max(0.,dot(mirror,sun)),24.)*mask;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
 if (grain+.5>propCover)discard;
 if(surface>.5&&surface<1.5){
  float fold=abs(fract(U.x*6.+.5)-.5);
  float aa=clamp(fwidth(U.x)*2.7,.003,.084);
  float seam=1.-smoothstep(.004,.023+aa,fold);
  float ridge=1.-smoothstep(.006,.026+aa,abs(fold-.038));
  float facing=pow(max(0.,dot(mirror,normalize(vec3(.43,.64,.68)))),21.);
  float piping=1.-smoothstep(.004,.008+aa*.16,abs(abs(U.y-.5)-.395));
  lit*=1.-.28*seam-.162*piping+.019*grain;
  lit=mix(lit,sky,.057+.225*fres)+glint*.49+.103*col;
  lit+=sky*(facing*.33+.072*ridge)+sunTint*.052*smoothstep(.04,.23,mirror.y)*(1.-smoothstep(.26,.33,mirror.y));
  // Printed sun and surf mark follows the inflated panel as it spins.
  if(U.x>.343&&U.x<.49){
    vec2 badge=(U-vec2(.41667,.5))*vec2(2.,1.);
    float ring=length(badge);
    float aaInk=max(.0006,fwidth(ring));
    float sunPrint=1.-smoothstep(.052-aaInk,.052+aaInk,length(badge-vec2(.0,-.008)));
    float waves=badge.y-.006*sin(91.*badge.x);
    float wave=1.-smoothstep(.003,.003+aaInk,abs(mod(waves,.014)-.007));
    float surf=step(0.,waves)*wave;
    float printInk=max(sunPrint*step(waves,0.),surf*(1.-smoothstep(.062,.065,ring)));
    printInk=max(printInk,1.-smoothstep(.002,.002+aaInk,abs(ring-.073)));
    lit=mix(lit,vec3(.113,.198,.223)*illumination+.065*fres,.86*printInk);
  }
 }else if(abs(surface-3.)<.1){
  float reflection=exp(-abs(mirror.y-.46)*18.);
  // Two long reflected shop windows and beads of condensation, locked
  // to the cylindrical bottle, independent of the spin during flight.
  vec2 bottle=vec2(atan(propLocal.x,propLocal.z+.00001)*.111,propLocal.y);
  vec2 cells=bottle*64.;
  float seed=hash21(floor(cells));
  vec2 bead=fract(cells)-.5+.226*vec2(sin(seed*98.),cos(seed*12.));
  float drop=(1.-smoothstep(.078,.173,length(bead*vec2(1.09,.82))))*smoothstep(.64,.91,seed);
  float streak=abs(mirror.x-.35*mirror.z-.19);
  float windows=exp(-49.*streak)+.5*exp(-87.*abs(streak-.135));
  float ridge=1.-smoothstep(.003,.007,abs(propLocal.y+.281));
  float base=1.-smoothstep(.008,.045,abs(propLocal.y+.295));
  vec3 transmission=col*pow(max(0.,dot(-n,sun)),2.)*.63;
  lit=lit*.88+sky*(.18*reflection+.38*fres+.117*base)+vec3(1.,.86,.68)*glint*.81+transmission;
  lit=lit*(.87+.09*valueNoise(bottle*42.))+.18*col*ridge;
  lit+=sky*windows*(.33+.36*fres)+vec3(.71,.81,.94)*.31*exp(-77.*abs(mirror.y+.13));
  lit+=vec3(.69,.94,1.)*pow(max(0.,dot(mirror,normalize(vec3(.58,.42,-.57)))),45.)*.62;
  lit=mix(lit,lit*.68+.51*smoothstep(-.05,.109,bead.y),drop);
 }else if(abs(surface-4.)<.1){
  // The meshed shell has no authored UVs. Lock fibrous streaks to the
  // rotating object so the ridges travel with it when kicked or thrown.
  vec2 husk=vec2(atan(propLocal.x,propLocal.z+.00001)*39.47,propLocal.y*15.);
  float fibre=valueNoise(husk+sin(husk.y*2.)*1.14);
  float knot=valueNoise(propLocal.xz*32.+propLocal.y*7.);
  lit*=.765+.371*fibre+.424*knot;
  lit+=vec3(.112,.069,.037)*(fibre+.78*fres);
 }else if(abs(surface-5.)<.1){
  lit+=.14*col+.28*glint+.035*grain;
 }else if(abs(surface-6.)<.1){
  float rubber=valueNoise(propLocal.xz*127.+propLocal.y*85.);
  lit*=.869+.226*rubber;
  lit+=sky*.08*fres+vec3(.104,.08,.063)*smoothstep(.669,.92,rubber);
 }else if(surface>1.5 && surface<2.5){
  vec2 plastic=propLocal.xz+propLocal.y*vec2(.385,.69);
  float wear=valueNoise(plastic*78.);
  float band=step(.74,col.b);
  float grime=(1.-smoothstep(-.28,-.078,propLocal.y))*(.23+.46*wear);
  float crease=valueNoise(plastic*vec2(101.,408.));
  float scuff=smoothstep(.71,.95,crease)*smoothstep(.45,.85,wear);
  lit*=.901+.179*wear-.55*grime;
  lit=mix(lit,vec3(.62,.51,.38)*illumination,.352*scuff);
  lit+=.221*glint+.136*fres*sky+grain*.027;
  lit+=col*band*(.122+.224*omen.x+.151*pow(max(0.,dot(n,v)),9.));
 }
 lit*=mix(vec3(.55,.491,.462),vec3(1.),smoothstep(.0,.181,W.y));
 if(propFocus>0.){
   // A narrow champagne glint runs across the selected object in world space.
   float pulse=.77+.23*sin(propFocus*4.3);
   float band=fract(dot(W,vec3(.19,.674,.15))-.61*propFocus);
   float sweep=1.-smoothstep(.0,.049,abs(band-.5));
   float rim=1.-smoothstep(.01,.58,abs(dot(n,v)));
   lit+=vec3(1.,.81,.356)*(.086+rim*.84+.34*sweep)*pulse;
   lit+=vec3(1.,.99,.78)*sweep*rim*.58;
 }
}
#endif
`
