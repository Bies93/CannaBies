import { arena } from './layout'
// The facade atlas contains 16 physical surface scans. Each cell has its own
// periodic gutter. Coordinate gradients are evaluated before the wrap, so a
// roof edge or a repeating plank does not suddenly pick up the last mip.
export const districtLibrary = `
#if defined(TOWN) || defined(FLOOR)
uniform sampler2D district,grain;
uniform sampler2D stone,stoneNormal;
void relief(float tile,vec2 grid,out vec3 albedo,out vec3 data){
 vec2 address=vec2(mod(tile,4.),floor(tile*.25));
 vec2 uv=address*.25+.0078125+fract(grid)*.234375;
 #if defined(WEBGL2)
 vec2 gx=dFdx(grid)*.234375,gy=dFdy(grid)*.234375;
 albedo=textureGrad(district,uv,gx,gy).rgb;
 data=textureGrad(grain,uv,gx,gy).rgb;
 #else
 albedo=texture2D(district,uv).rgb;
 data=texture2D(grain,uv).rgb;
 #endif
}
vec3 microNormal(vec3 geo,vec3 u,vec3 v,vec3 data,float amount){
 vec2 d=data.xy*2.-1.;
 vec3 slope=(d.x*u-d.y*v)*amount;
 return normalize(geo+slope-geo*dot(geo,slope));
}
#endif
`
export const districtSurface = `
 float finishRough=.778;
 float floorAO=1.;
 vec3 trueN=n;
 #ifdef TOWN
 {
  vec3 axis=abs(n);
  float tile=14.,amp=.12,bump=.155;
  vec3 across=axis.x>axis.z?vec3(0.,0.,1.):vec3(1.,0.,0.);
  vec3 down=vec3(0.,-1.,0.);
  vec2 scale=vec2(.91);
  bool top=axis.y>max(axis.x,axis.z);
  bool useTexture=true;
  vec2 coord=U;
  bool useUV=false;
  bool swapAxes=false;
  if(top){across=vec3(1.,0.,0.);down=vec3(0.,0.,1.);}
  if(surface<.5){amp=.236;bump=.196;scale=vec2(.814);}
  else if(surface<1.5){tile=2.;amp=.124;bump=.135;finishRough=.367;scale=vec2(1.31);}
  else if(surface<2.5){tile=2.;amp=.114;bump=.125;finishRough=.217;}
  else if(surface<4.5){useTexture=false;finishRough=.14;}
  else if(surface<5.5){
   tile=0.;amp=.746;bump=.682;swapAxes=true;scale=vec2(.935,.542);
  }else if(surface<6.5){
    useTexture=false;
    // The waxy leaves carry a midrib and longitudinal fibres aligned with
    // the growth axis. Petal centres and the thin leaf margins catch light.
    if(detail>1.5 && abs(U.x)+abs(U.y)>.001){
      float strand=valueNoise(U*vec2(4.713,32.14)+W.xz*1.52);
      float vein=1.-smoothstep(.007,.037,abs(U.y));
      float side=abs(U.y)+U.x*.258;
      float grain=pow(.5+.5*cos(143.*side),5.)*.062;
      col*=.866+.262*strand+grain;
      col+=vec3(.132,.137,.063)*vein;
      finishRough=.497+.26*strand;
      if(col.r>col.g*1.39){
        col+=vec3(.094,.052,.061)*U.x*U.x;
        finishRough=.61;
      }
    }
   }
  else if(surface<7.5){tile=1.;amp=.57;bump=.695;scale=vec2(.371);}
  else if(surface<8.5){tile=0.;amp=.721;bump=.712;scale=vec2(.967,.553);}
  else if(surface<9.5){tile=2.;amp=.744;bump=.918;scale=vec2(.68);}
  else if(surface<10.5){tile=4.;amp=.411;bump=.813;scale=vec2(2.94);}
  else if(surface<11.5){tile=5.;amp=.72;bump=.847;scale=vec2(.571);}
  else if(surface<12.5){
   tile=6.;amp=.747;bump=1.04;scale=vec2(.707,.633);
   if(top&&axis.x>axis.z){across=vec3(0.,0.,1.);down=vec3(1.,0.,0.);}
   if(top){down.y=-.46;down*=sign(dot(n,down)+.0001);}
  }else if(surface<13.5){tile=7.;amp=.724;bump=.688;swapAxes=true;scale=vec2(.694,.372);}
  else if(surface<14.5){tile=8.;amp=.814;bump=.694;swapAxes=true;scale=vec2(.744,.472);}
  else if(surface<15.5){tile=9.;amp=.816;bump=.983;scale=vec2(.624);}
  else if(surface<16.5){
   tile=3.;amp=.836;bump=1.14;useUV=true;
   across=normalize(vec3(n.z,0.,-n.x)+vec3(.000001,0.,0.));down=vec3(0.,-1.,0.);
  }else if(surface<17.5){tile=11.;amp=.94;bump=.89;scale=vec2(1.27);}
  else if(surface<18.5){tile=12.;amp=.88;bump=.93;scale=vec2(2.05);}
  else if(surface<19.5){tile=13.;amp=.65;bump=.73;scale=vec2(.36);}
  else if(surface<20.5){tile=14.;amp=.951;bump=1.11;scale=vec2(.717);}
  else if(surface<21.5){tile=15.;amp=.916;bump=.93;scale=vec2(.97);}
  else if(surface<22.5){
   // Date palm leaf scars. Fibres rise with the remains of each petiole
   // even where a cut spans both main world-projection axes.
   tile=15.;amp=.79;bump=.98;useUV=true;
   across=normalize(vec3(n.z,0.,-n.x)+vec3(.000001,0.,0.));down=vec3(0.,-1.,0.);
   float splinter=valueNoise(U*vec2(57.17,8.35));
   col*=.853+.363*splinter;
  }else if(surface<23.5){
   // Hand-set glazed tiles around the glass. Use the lathed UV across
   // the seam, avoiding angular derivatives at the wrap.
   vec2 rim=W.xz-vec2(0.,3.);
   float radius=max(.01,length(rim));
   vec2 tangent=vec2(-rim.y,rim.x)/radius;
   float inner=step(radius,1.26);
   float course=U.x*mix(64.,48.,inner)+.5;
   float band=fract(course)-.5;
   float edge=.5-abs(band);
   float glaze=valueNoise(vec2(floor(course)*7.87,14.61*inner));
   float stain=valueNoise(W.xz*15.37);
   float abrasion=valueNoise(W.xz*91.7);
   float near=1.-smoothstep(4.5,12.,length(eye-W));
   float joint=1.-smoothstep(.013,.036+(1.-near)*.057,edge+.009*(abrasion-.5));
   float bevel=(1.-smoothstep(.025,.107,edge))*sign(band);
   float stripe=abs(radius-mix(1.539,.916,inner));
   float line=(1.-smoothstep(.004,.012,stripe+.003*abrasion));
   float diamond=abs(band)*.61+abs(radius-1.433)*2.65;
   float mark=(1.-smoothstep(.019,.046,abs(diamond-.203)))*(1.-inner);
   col*=.691+glaze*.53+stain*.181;
   col=mix(col,vec3(.887,.749,.509),.78*line+.54*mark);
   col=mix(col,vec3(.669,.624,.527),joint*(.82-.28*abrasion));
   col*=.918+.164*abrasion;
   col*=.572+.428*smoothstep(.78,.967,radius);
   n=normalize(n+vec3(tangent.x,0.,tangent.y)*(.218*bevel+.057*(glaze-.5)));
   tile=14.;amp=.419;bump=.53;finishRough=.243+.258*stain+joint*.388;scale=vec2(1.45);
  }else useTexture=false;
  if(useTexture){
   if(swapAxes){vec3 prior=across;across=down;down=prior;}
   if(!useUV)coord=vec2(dot(across,W),dot(down,W))*scale;
   vec3 surfColor,surfData;
   relief(tile,coord,surfColor,surfData);
   col*=mix(vec3(1.),surfColor*1.996,amp);
   if(tile==7.)col=mix(col,vec3(.33,.282,.206),smoothstep(.59,.78,surfColor.r)*.34);
   if(tile==2.)col=mix(col,vec3(.36,.167,.074),amp*.6*smoothstep(.55,.713,surfColor.r));
   if(detail>1.5){
    float fade=1.-smoothstep(20.,51.,length(eye-W));
    n=microNormal(n,across,down,surfData,bump*fade);
    finishRough=mix(finishRough,surfData.b,amp*.68);
   }
  }
 }
 #endif
 #ifdef FLOOR
 vec4 paving;
 {
   vec2 street=W.xz;
   float plazaR=length(street-vec2(0.,3.));
   float ritual=1.-smoothstep(3.892,3.951,plazaR);
   if(W.z<-15.)ritual=1.-smoothstep(7.7,7.9,length(street-vec2(${arena.x.toFixed(1)},${arena.z.toFixed(1)})));
   float drive=step(9.745,abs(W.x))*step(abs(W.x),13.11)*step(W.z,12.722);
   float pier=step(12.722,W.z);
   vec2 grid=street/12.67+vec2(.217,.657);
   vec3 fine=texture2D(stone,grid).rgb;
   vec3 ridges=texture2D(stoneNormal,grid).rgb;
   vec3 tangent=vec3(1.,0.,0.),bitangent=vec3(0.,0.,1.);
   if(ritual>.01||drive>.5||pier>.5){
     vec3 m,r;
     float deck=ritual>.01?13.:(pier>.5?8.:10.);
     vec2 st=ritual>.01?street*.32:(pier>.5?street.yx*vec2(.514,.251):street*.278);
     relief(deck,st,m,r);
     if(pier>.5){tangent=vec3(0.,0.,1.);bitangent=vec3(1.,0.,0.);}
     float mixAmount=ritual>.01?ritual*.861:1.;
     fine=mix(fine,m,mixAmount);
     ridges=mix(ridges,r,mixAmount);
   }
   n=microNormal(n,tangent,bitangent,ridges,detail>1.5?1.13:.69);
   finishRough=clamp(ridges.b*.81+.079,.24,.92);
   float cloud=valueNoise(street*.354+valueNoise(street*2.03)*.179);
   float sunwash=valueNoise(street*1.7);
   paving=vec4(cloud,sunwash,fine.g,ritual);
   float dirt=(cloud-.5)*.136+(sunwash-.5)*.075;
   col*=clamp((fine-.5)*1.79+1.+dirt,vec3(.42),vec3(1.52));
   col*=1.-.044*smoothstep(12.,17.,abs(W.x));
   #if defined(WEBGL2)
   if(detail>1.5){
    float grainCoat=valueNoise(street*61.);
    col*=.94+.121*grainCoat;
    // Layer a second, close-range scan across the paving. Grout stays
    // aligned to its original normal map, without a repeated micro-grid.
    float closeup=(1.-ritual)*(1.-drive)*(1.-pier)*(1.-smoothstep(5.6,15.7,length(eye-W)));
    if(detail>2.5&&closeup>.002){
      vec3 pores,grainData;
      relief(14.,mat2(.512,.342,-.342,.512)*street,pores,grainData);
      float micro=clamp(dot(pores-.5,vec3(.247,.624,.129))*.814,-.131,.144);
      col*=1.+closeup*micro;
      n=microNormal(n,vec3(.831,0.,-.555),vec3(.555,0.,.831),grainData,.378*closeup);
      finishRough=clamp(finishRough+micro*.46*closeup,.24,.92);
    }
   }
   #endif
 }
 #endif
`
