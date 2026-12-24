// Bind pose faces +Z. One set of precomputed joint angles drives the
// visible mesh, far silhouette, glass reflection and shadow pass.
// Palette layout matches anatomy() in ragRig.ts. Smooth transitions at each
// joint attach clothes, shoes, fingers, accessories and facial geometry too.
export const skinMotion = `
uniform vec4 doll[33];
uniform vec4 acting,wear;
void ragSkin(inout vec3 p,inout vec3 n,float id,float side,vec3 source){
 int arm=side<0.?4:10;
 int leg=arm+3;
 int a=0,b=0;
 float f=0.,h=position.y;
 if(id>.5&&id<2.5){
   if(id>1.5){a=leg+2;b=a;}
   else if(h<.13){a=leg+2;b=leg+1;f=smoothstep(.04,.113,h);}
   else if(h<.475){a=leg+1;b=leg;f=smoothstep(.264,.372,h);}
   else{a=leg;b=0;f=smoothstep(.491,.596,h);}
 }else if(abs(id-3.)<.45||abs(id-7.)<.45){
   if(h<.625){a=arm+2;b=arm+1;f=smoothstep(.497,.568,h);}
   else if(h<.808){a=arm+1;b=arm;f=smoothstep(.671,.762,h);}
   else{a=arm;b=2;f=smoothstep(.821,.941,h)*(1.-.73*smoothstep(rig.w-.03,rig.w+.034,abs(position.x)));}
 }else if(id>8.5||abs(id-4.)<.45||abs(id-5.)<.45){
   a=2;b=3;f=id>8.5?smoothstep(.926,.992,h):1.;
 }else if(abs(id-6.)<.45){a=2;b=2;}
 else if(h<.704){a=0;b=1;f=smoothstep(.594,.704,h);}
 else{a=1;b=2;f=smoothstep(.704,.819,h);}
 vec4 qa=doll[2*a],qb=doll[2*b];
 float flip=dot(qa,qb)<0.?-1.:1.;
 vec4 r=mix(qa,qb*flip,f);
 vec4 d=mix(doll[2*a+1],doll[2*b+1]*flip,f);
 float inv=inversesqrt(max(.0001,dot(r,r)));
 r*=inv;d*=inv;
 vec3 t=2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz));
 vec3 v=source+2.*cross(r.xyz,cross(r.xyz,source)+r.w*source)+t;
 vec3 dir=normal+2.*cross(r.xyz,cross(r.xyz,normal)+r.w*normal);
 p=mix(p,v,doll[32].x);
 n=mix(n,dir,doll[32].x);
}
`
export const actorMotion = `
{
 rest=position;
 const float full=6.28318530718;
 float id=abs(color.a),side=sign(color.a),t=motion.w;
 float move=clamp(pose.y,0.,1.),panic=clamp(pose.z,0.,1.);
 float confined=clamp(-pose.w,0.,1.);
 float carried=max(confined,(1.-step(.001,pose.w))*step(.02,move));
 float hips=stepMix.x,air=stepMix.y,jog=stepMix.z,effort=stepMix.w;
 float alarm=motion.x,bank=motion.y,look=motion.z;
 float idle=doll[32].z, caught=doll[32].w;
 float talk=max(0.,idle),wipe=max(0.,-idle);
 float slip=abs(acting.y);
 float guard=abs(acting.x);
 float raised=max(0.,side*acting.x);
 float exert=acting.z,voice=acting.w;
 float uniqueBeat=t*(1.85+fract(wear.x*.471)*.711)+wear.x*1.73;
 float blink=smoothstep(.988,.99971,cos(uniqueBeat+.11*sin(uniqueBeat*.6)));
 blink=max(blink,.61*guard+.29*slip);
 float cry=clamp(talk*(.118+.099*sin(uniqueBeat*9.3))+.09*panic+.139*exert+.47*alarm+.86*voice+.095*sin(uniqueBeat*5.)*exert,0.,1.);
 // Lower teeth and tongue follow the shape key even during physics poses.
 vec3 oral=id==10.?vec3(.00028*sin(t*13.),-.0149,-.0028)*cry:vec3(0.);
 if(id==10.)p+=oral;
 float phase=fract(pose.x/full);
 float hip=rig.x,knee=rig.y,ankle=.058;
 float gait=cos((phase+.08)*full)*move;
 float shoulderBeat=sin((phase+.03)*full)*move;
 float breathe=sin(uniqueBeat+exert*.73*sin(t*4.3+wear.x));
 float lateral=.012*shoulderBeat*(1.-.6*jog)+.013*(1.-move)*sin(.87*t+pose.x);
 if(id>.5&&id<2.5){
   vec4 joint=side<0.?leftLeg:rightLeg;
   float upper=hip-knee,lower=knee-ankle;
   mat2 high=spin(joint.x),low=spin(joint.y);
   vec2 hinge=vec2(hip,0.)+high*vec2(-upper,0.);
   if(id<1.5){
     // Blend around one common knee pivot. A simple blend of the two
     // positions pinches off the kneecap in the return phase of a run.
     float weight=smoothstep(knee-.047,knee+.051,position.y);
     vec2 legAxis=mix(low[0],high[0],weight);
     float support=.156+.817*smoothstep(-.018,.021,position.z);
     legAxis*=mix(1.,inversesqrt(max(.095,dot(legAxis,legAxis))),support);
     mat2 bend=mat2(legAxis,vec2(-legAxis.y,legAxis.x));
     float seam=smoothstep(.501,.593,position.y);
     p.yz=mix(hinge+bend*(p.yz-vec2(knee,0.)),position.yz,seam);
     n.yz=mix(bend*n.yz,normal.yz,seam);
   }else{
     vec2 foot=hinge+low*vec2(-lower,0.);
     p.yz=foot+spin(joint.z)*(p.yz-vec2(ankle,0.));n.yz=spin(joint.z)*n.yz;
   }
   float ground=1.-smoothstep(ankle,hip,position.y);
   p.x-=ground*(lateral+side*.021*move);
   p.x+=ground*bank*.023;
 }else{
   bool fingers=abs(id-7.)<.45;
   bool arm=abs(id-3.)<.45||fingers;
   bool head=(id>3.5&&id<5.5)||id>8.5;
   float lean=.021+.54*slip-.167*guard+.074*exert*(1.-move)+move*(.075+.127*jog+.074*effort+.056*panic)-.078*alarm-.094*confined;
   if(arm){
     float beat=gait*side;
     float chat=talk*(side>0.?1.:.28);
     float shadeEyes=side<0.?wipe:0.;
     float waveArm=.5+.5*sin(t*(9.3+fract(wear.x*.34)*3.1)+side*1.63+wear.x);
     if(fingers){
        float grip=clamp(.19+.067*breathe+move*(.42+.41*jog)-.73*alarm-.56*carried-.74*slip-.94*guard,.0,1.);
        float curl=-side*grip*(1.+.117*beat);
        vec2 base=vec2(side*(rig.w+.021),.49);
        float hinge=1.-smoothstep(.461,.479,position.y);
        float knuckle=1.-smoothstep(.48,.498,position.y);
        mat2 distal=spin(curl*1.16*hinge),proximal=spin(curl*1.05*knuckle);
        vec2 joint=base-vec2(0.,.021);
        p.xy=joint+distal*(p.xy-joint);
        p.xy=base+proximal*(p.xy-base);
        n.xy=proximal*distal*n.xy;
        p.z+=hinge*(1.-grip)*(position.z-.01)*.226;
     }
     vec3 shoulder=vec3(side*rig.w,rig.z,-.004);
     vec3 elbow=vec3(side*(rig.w+.016),.717,-.01);
     float flex=-.15-.127*move-jog*move*(.993-.252*beat)-.59*alarm-.41*carried;
     flex=mix(flex,-1.17-.52*sin(uniqueBeat*3.1),chat);
     flex=mix(flex,-2.14,shadeEyes);
     flex=mix(flex,-1.48-.57*waveArm,caught);
     flex=mix(flex,-1.98,raised);
     flex=mix(flex,-.32,slip);
     float wave=.5+.5*sin(pose.x+side*1.489);
     flex=mix(flex,-1.52+.16*wave,confined);
     float weight=1.-smoothstep(.681,.756,position.y);
     vec2 foreAxis=mix(vec2(1.,0.),spin(flex)[0],weight);
     float support=.92-.767*smoothstep(-.032,.008,position.z);
     foreAxis*=mix(1.,inversesqrt(max(.095,dot(foreAxis,foreAxis))),support);
     mat2 curl=mat2(foreAxis,vec2(-foreAxis.y,foreAxis.x));
     p.yz=elbow.yz+curl*(p.yz-elbow.yz);
     n.yz=curl*n.yz;
     // Opposite arm and leg advance together. The inward sweep at the wrist
     // counters shoulder rotation without flattening the elbows against ribs.
     p-=shoulder;
     // Roll the shoulder inside its cloth cap. The upper seam stays on
     // the torso while the lower sleeve follows the swinging humerus.
     float root=smoothstep(.807,.949,position.y);
     float outside=smoothstep(rig.w-.039,rig.w+.019,abs(position.x));
     float freedom=1.-root*(1.-.362*outside);
     float raise=.037+slip*(1.19+.19*side)+guard*.42+exert*.063+.044*move+.048*jog+.174*alarm+.268*carried;
     raise+=.47*chat+.29*shadeEyes+caught*(.39+.61*waveArm);
     mat2 lift=spin(side*mix(raise,.075+.051*wave,confined)*freedom);
     p.xy=lift*p.xy;n.xy=lift*n.xy;
     float pump=.033+.152*move+.169*jog*move+beat*(.358+.292*jog)-.88*alarm-.35*carried;
     pump+=.022*breathe*(1.-move)+panic*.127*sin(uniqueBeat*3.+side*1.16);
     pump-=.37*chat+1.36*shadeEyes;
     pump=mix(pump,-.66-1.11*waveArm,caught);
     pump=mix(pump,-1.12,raised);
     pump=mix(pump,-1.04+.48*side*acting.y,slip);
     pump=mix(pump,-.415-.923*wave,confined);
     mat2 swing=spin(pump*freedom);
     p.yz=swing*p.yz;n.yz=swing*n.yz;
     float sweep=side*(.041+.42*raised+.232*jog*move+.176*confined)*weight;
     sweep+=side*.49*shadeEyes;
     p.xz=spin(sweep)*p.xz;n.xz=spin(sweep)*n.xz;
     p+=shoulder;
     float seam=root*(1.-outside);
     p=mix(p,position,seam);
     n=mix(n,normal,seam);
   }else if(head){
     // The soft end of the seasonal hat lags behind a head turn. The
     // brim stays attached on both crowd detail levels.
     if(uv.x>=28. && id==4.25){
       float tip=smoothstep(.058,.109,abs(position.x))*smoothstep(1.088,1.128,position.y);
       p.x+=tip*(.012*shoulderBeat-.012*look+.008*caught*sin(8.*t+wear.x));
       p.y+=tip*(.014*air*move-.006*alarm);
       p.z-=tip*move*(.016+.009*jog);
     }
     if(abs(id-5.)<.45){
       float tail=smoothstep(.0,.115,1.064-position.y);
       p.y+=tail*move*(.021+.025*air);p.z-=tail*move*.025;
       p.x+=tail*(.017*shoulderBeat-.032*bank);
     }
     // Shape key displacements occupy the original colour channels of
     // the face shell. The sign selects the lid closure or panic pose.
     if(id>10.9){
       p+=color.rgb*(side>0.?cry:blink);
       C=complexion.rgb*(.43+2.301*(id-11.));
     }
     float h=id>8.5?smoothstep(.929,.986,position.y):1.;
     float yaw=h*(look*.86+.061*shoulderBeat+.032*exert*sin(uniqueBeat*3.1));
     p.xz=spin(-yaw)*p.xz;n.xz=spin(-yaw)*n.xz;
     float nod=h*(-lean*.61-.145*guard-.13*voice+.19*slip+.03*air*move-.085*alarm+.013*breathe);
     nod+=h*(.071*talk*sin(uniqueBeat*4.4)-.11*wipe-.18*caught);
     nod-=h*confined*(.224+.239*sin(pose.x*.43));
     p.yz=vec2(.954,0.)+spin(nod)*(p.yz-vec2(.954,0.));n.yz=spin(nod)*n.yz;
   }else if(id>5.5&&id<6.5){
     p.y+=move*(.006-.009*air);
     p.x+=.006*shoulderBeat;
     p.z-=.006*jog*move;
   }
   float upper=arm?1.:smoothstep(hip-.034,hip+.183,position.y);
   float twist=upper*(.22*caught*sin(8.*t+wear.x)+.11*talk+(.084+.09*jog+.044*exert)*gait-.24*look+.22*acting.x-.18*acting.y);
   p.xz=spin(twist)*p.xz;n.xz=spin(twist)*n.xz;
   mat2 forward=spin(lean*upper);
   p.yz=vec2(hip,0.)+forward*(p.yz-vec2(hip,0.));n.yz=forward*n.yz;
   mat2 turn=spin(upper*(acting.y*.32+.13*acting.x-bank*.234+(1.-jog)*.033*shoulderBeat));
   p.xy=vec2(0.,hip)+turn*(p.xy-vec2(0.,hip));n.xy=turn*n.xy;
   p.y+=upper*breathe*(1.-move)*(.0059+.01*exert);
   p.y+=upper*guard*.026;
   if(id<.5)p.z+=.0031*breathe*(1.+exert)*smoothstep(.69,.86,position.y)*sign(position.z);
 }
 p.y+=hips;p.x+=lateral;
 if(doll[32].x>.0001){
   vec3 source=position+oral;
   if(id>10.9)source+=color.rgb*(side>0.?cry:blink);
   if(abs(id-7.)<.45){
     float pinch=smoothstep(.0,.046,.493-source.y)*(.43+.48*sin(uniqueBeat*4.1+side))*exert;
     source.x-=side*.031*pinch;
     source.z+=.012*pinch;
   }
   ragSkin(p,n,id,side,source);
 }
 if(abs(id-4.25)<.01 && doll[32].y>.5)p=vec3(0.);
}
`

// Finishes share the sun, sky, fog and scene shadows. UV.x stores a cloth ID
// and 3/4 of a turn around the panel, UV.y is height before vertex animation.
export const actorSurface = `
{
 float part=floor(U.x+.03);
 float region=abs(surface);
 // Inset seams, collars and inner limbs are occluded by neighbouring geometry.
 float skyView=lum;
 float oblique=clamp(dot(n,normalize(vec3(-.48,.46,-.77))),-.61,1.);
 lit*=.913+.092*skyView+.063*oblique;
 float u=fract(U.x)*1.33333333,h=U.y;
 vec3 reflected=reflect(-v,n);
 float edge=fres;
 // Broad warm light scattered through exposed cloth and fine hair, with a
 // softer skylight response in the palm shadows at dusk.
 float wrapLight=(.31+.69*mask)*(.46+.54*key);
 lit+=sunTint*wrapLight*(.187*edge+.128*max(0.,n.y)+.103*col);
 float sharp=pow(max(0.,dot(reflected,sun)),41.)*mask;
 float soft=pow(max(0.,dot(reflected,sun)),9.)*mask;
 float range=length(W-eye);
 float closeUp=1.-smoothstep(2.2,8.0,range);
 float fine=1.-smoothstep(.86,3.8,range);
 vec2 panel=vec2(u*19.,h*29.);
 // Filter cloth patterns by their screen footprint. Small folds survive
 // on a running guest after individual yarns have become subpixel.
 vec2 footprint=fwidth(panel);
 float yarn=fine*(1.-smoothstep(.024,.099,max(footprint.x,footprint.y*.64)));
 float fleck=(hash21(floor(panel*15.))-.5)*yarn;
 float fiber=sin(1187.*u+7.*h)*sin(h*1136.-u*14.)*yarn;
 // Reflected light from the ground fills faces in shadow. It is cooler
 // and stronger on snow, weakest on the upward planes in direct sun.
 vec3 groundFill=mix(vec3(.113,.079,.053),vec3(.143,.153,.187),step(.5,omen.w));
 groundFill*=closeUp*(1.-key*mask)*(.97-.53*skyView);
 if(part==16.){
   lit=col*(.25+.21*skyView+.13*key*mask)+.039*sharp;
 }else if(part>16.5){
   if(part<17.5){
      // A restrained red bounce under the jaw and a soft sheen over the nose.
      float nose=smoothstep(.053,.074,rest.z)*(1.-smoothstep(.012,.036,abs(rest.y-1.026)));
      float cheeks=exp(-abs(rest.y-1.027)*81.)*smoothstep(.009,.026,abs(rest.x))*smoothstep(.032,.049,rest.z);
      float wrap=.34+.66*skyView;
      float bounceLight=(.31+.69*mask);
      float front=smoothstep(.011,.051,rest.z);
      lit+=col*(vec3(.161,.117,.086)*(1.-key)+groundFill*(.57+.94*front));
      // Tinted bounce under the brow, a warm cheek plane and a narrow
      // lower-lid highlight keep expressions readable against bright snow.
      float orbital=abs(abs(rest.x)-.023);
      float lids=front*closeUp*(1.-smoothstep(.009,.021,orbital));
      float browShade=1.-smoothstep(.002,.011,abs(rest.y-1.051));
      float lowerLid=1.-smoothstep(.0,.0036,abs(rest.y-1.036+orbital*.16));
      lit*=1.-.145*lids*browShade;
      lit+=vec3(.91,.712,.558)*lids*lowerLid*(.043+.078*soft);
      lit+=vec3(.034,.009,.005)*cheeks;
      lit+=col*vec3(.099,.073,.064)*front*closeUp*wrap*(1.-key*mask);
      // Warm transmission on the cheek and ear edges, with a tighter
      // sheen on the nose and the wet lower lip.
      float lip=(1.-smoothstep(.001,.005,abs(rest.y-1.001)))*(1.-smoothstep(.006,.021,abs(rest.x)))*front;
      lit+=vec3(.129,.036,.014)*closeUp*edge*(.31+.69*wrapLight);
      lit+=vec3(.92,.79,.69)*closeUp*(.082*nose+.085*lip)*(.22+soft);
      lit+=vec3(1.,.844,.761)*bounceLight*(.035*soft+.023*sharp+.027*nose*wrap);
      lit*=1.+(hash21(floor(rest.xy*4275.+rest.z*17.))-.5)*.032*fine;
      lit*=.864+.136*smoothstep(.961,1.005,rest.y+rest.z*.246);
      float x=abs(rest.x);
      float beardLine=.994+.027*smoothstep(.013,.041,x);
      float jaw=(1.-smoothstep(beardLine-.009,beardLine+.008,rest.y))*smoothstep(-.018,.024,rest.z);
      float tash=(1.-smoothstep(.014,.021,x))*smoothstep(1.002,1.008,rest.y+.31*x)*(1.-smoothstep(1.011,1.014,rest.y+.31*x));
      float bristles=mix(.5,hash21(floor(rest.xy*2718.)),fine);
      lit*=1.-.395*complexion.w*max(jaw,.94*tash)*(.763+.328*bristles);
      if(fine>.01){
        float band=exp(-abs(rest.y-1.042)*88.)*smoothstep(.032,.052,rest.z);
        float heat=acting.z*.59+acting.w*.41;
        vec2 st=(rest.xy+rest.z*vec2(.42,.78))*271.;
        float sweat=smoothstep(.71,.95,valueNoise(st));
        float furrow=sin(1672.*rest.y+2.6*sin(rest.x*111.));
        float age=1.-step(.12,min(abs(mod(wear.x-1.,13.)-4.),abs(mod(wear.x-1.,17.)-7.)));
        float lines=smoothstep(1.047,1.061,rest.y)*(1.-smoothstep(1.067,1.089,rest.y));
        // Shade the lower lid and nose crease with the same expression as the brow.
        float fold=abs(x-.012-(1.024-rest.y)*.354);
        float smile=(1.-smoothstep(.0,.0036,fold))*(1.-smoothstep(.006,.015,abs(rest.y-1.012)));
        float lid=smoothstep(.012,.02,x)*(1.-smoothstep(.03,.04,x))*exp(-abs(rest.y-1.035)*234.);
        lit*=1.-fine*(.093*band+.11*age*lines*max(.0,furrow)+front*(.13*lid+(.093+.096*heat)*smile));
        lit+=col*vec3(.109,.013,.008)*cheeks*fine*(.6+.58*heat);
        lit+=fine*heat*(vec3(.081,.007,.002)*cheeks+vec3(.94,.83,.68)*(.19*sharp+.32*sweat*(.05+soft+edge)));
      }
   }else if(part<18.5)lit*=.315;
   else if(part<19.5){
      float wet=pow(max(0.,dot(reflected,normalize(vec3(-.413,.614,-.712)))),66.);
      float rim=1.-smoothstep(.032,.048,abs(rest.y-1.043)+.026);
      lit*=.82+.113*skyView+groundFill;
      // Camera-relative catchlight remains visible when a held guest
      // looks away from the setting sun.
      vec3 catchRay=normalize(v+vec3(-.133,.231,.0));
      lit+=closeUp*rim*vec3(.58,.62,.65)*pow(max(0.,dot(n,catchRay)),119.);
      lit+=sky*rim*closeUp*.13*smoothstep(-.32,.41,reflected.y);
      lit+=vec3(.392,.391,.377)*(.69*sharp+wet)+sky*.067;
      lit+=vec3(.97,.89,.82)*fine*(.035+.16*acting.z)*pow(max(0.,dot(n,normalize(sun+v))),118.);
   }else if(part>21.5){
      lit*=.952+.051*fine*(hash21(floor(rest.xy*4217.))-.5);
      lit+=vec3(.967,.843,.711)*(.056*soft+.038*edge+.031*sharp);
   }else lit*=.954;
 }else if(part<.5){
   // Diffuse red bounce in skin shadow, weak highlights across forehead and nose.
   lit+=col*(vec3(.139,.086,.051)*(1.-key)+groundFill)+vec3(1.,.72,.59)*(.038*soft+.023*sharp);
   lit*=1.+fleck*.043;
   if(region>3.5&&region<4.5){
     float orbit=exp(-abs(h-1.046)*101.);
     float x=min(u,1.-u)*4.;
     lit*=1.-.084*orbit*smoothstep(.035,.17,x);
     lit+=vec3(.034,.009,.006)*exp(-abs(h-1.021)*75.);
   }else if(region>8.5)lit*=.92+.094*skyView;
   else if(region>6.5)lit*=.942+.046*skyView;
   else if(region>2.5){
     float armpit=smoothstep(.762,.852,h)*(1.-smoothstep(.867,.918,h))*(1.-smoothstep(.094,.14,abs(rest.x)));
     float elbow=exp(-abs(h-.717)*68.)*smoothstep(.0,.017,rest.z);
     float wrist=exp(-abs(h-.52)*158.);
     lit*=1.-.25*armpit-.085*elbow-.047*wrist;
   }else if(region>.5){
     float kneecap=exp(-abs(h-.322)*55.)*smoothstep(.012,.036,rest.z);
     float crease=exp(-abs(h-.318)*74.)*(1.-smoothstep(-.032,-.006,rest.z));
     lit+=vec3(.017,-.008,-.012)*kneecap;
     lit*=1.-.153*crease;
   }
 }else if(part<1.5){
   lit*=.92+fine*.041*sin(307.*u+2.*sin(h*27.))+.058*fleck;
   lit+=vec3(.87,.75,.66)*(.046*soft+.018*edge);
 }else if(part<8.5){
   if(region<.5 && rest.y>.696 && abs(rest.z)>.034 && (part<2.5 || abs(part-7.)<.48)){
     float number=mod(wear.x-1.,8.);
     vec2 local=vec2(-sign(rest.z)*rest.x,.801-rest.y);
     if(rest.z<.0 && mod(wear.x,3.)<.5)number=6.;
     if(rest.z>.0 && mod(wear.x,4.)>2.5)local=(local+vec2(.048,.038))*2.43;
     vec2 badge=local*5.69+.5;
     if(max(abs(badge.x-.5),abs(badge.y-.5))<.5){
        vec4 art=texture2D(prints,(vec2(mod(number,4.),floor(number*.25))+badge)/vec2(4.,2.));
        lit=mix(lit,art.rgb*illumination,art.a*.92);
     }
   }
   float crinkle=sin(panel.x*1.73+sin(panel.y*.79)*1.33)*sin(panel.y*1.7);
   float thread=part>5.?fiber+fleck:fiber*.45+fleck*.54;
   lit*=1.043+.084*crinkle*closeUp+.081*thread;
   if(region<.5 && h>.74){
      float collar=1.-smoothstep(.06,.131,length(vec2(rest.x,(h-.917)*1.12)));
      float underarm=smoothstep(.089,.146,abs(rest.x))*(1.-smoothstep(.01,.109,abs(h-.792)));
      lit*=1.-closeUp*(.172*underarm+.194*collar);
   }
   // Keep the garment colour legible in the crowd against sand or snow.
   float clothLuma=dot(lit,vec3(.26,.61,.13));
   lit=mix(vec3(clothLuma),lit,1.095+.07*(1.-closeUp));
   lit+=col*groundFill*.43+edge*sky*(part==7.?.067:.034);
   // Shoulder light and tonal seams preserve the silhouette at medium
   // distance. Fade the stitches before they become subpixel.
   if(region<.5 && h>.64){
      float yoke=clamp((h-.737)*6.8,0.,1.);
      float stripe=abs(abs(rest.x)-.094+.12*(h-.78));
      float seam=(1.-smoothstep(.001,.005,stripe))*yoke*closeUp;
      lit*=1.+.093*yoke*max(0.,n.y)+seam*(.086+.12*fiber);
      lit+=sunTint*.083*yoke*edge*wrapLight;
   }
   if(region<.5&&h>.596&&h<.783){
     float compression=sin(h*106.+1.68*sin(17.68*u))+.48*cos(h*157.-u*21.);
     lit*=1.+.098*compression*closeUp*(1.-smoothstep(.026,.093,abs(h-.679)));
   }
   if(region>2.5&&region<3.5){
     float cuff=exp(-abs(h-.803)*197.);
     float seam=abs(abs(rest.x)-rig.w+.011+rest.z*.096);
     float stitching=(1.-smoothstep(.0012,.0038,seam))*smoothstep(.843,.906,h);
     float arc=sin(h*184.+2.41*sin(u*6.283)+surface);
     float folds=.063*arc*exp(-abs(h-.83)*28.)*closeUp;
     lit*=.983-.163*exp(-abs(h-.727)*75.)-.071*cuff-.155*stitching+folds;
   }
   if(region<.5&&h>.814){
     float neck=length(vec2(rest.x,(rest.z+.006)*.86));
     float crease=exp(-abs(neck-.053)*64.)*smoothstep(.842,.944,h);
     float shoulder=smoothstep(.851,.921,h)*(1.-smoothstep(.049,.149,abs(rest.x)));
     lit*=1.-.276*crease-.154*shoulder;
   }
   if(region>.5&&region<1.5){
     float cuff=smoothstep(.11,.193,h)*(1.-smoothstep(.195,.295,h));
     float knee=exp(-abs(h-.315)*21.);
     float wrinkle=sin(177.*h+2.18*cos(u*6.283)+surface);
     lit*=.993+(.092*knee+.048*cuff)*wrinkle*closeUp;
   }
   if(part>2.5&&part<3.5){
     // Flannel has two dark warp bands and a fine cream thread.
     vec2 pitch=vec2(.658,.49);
     vec2 q=panel*pitch+crinkle*.021;
     vec2 aa=clamp(.5*footprint*pitch,.003,.43);
     vec2 strips=1.-smoothstep(.18-aa,.18+aa,abs(fract(q-.32)-.5));
     vec2 threadLine=1.-smoothstep(.037-aa,.037+aa,abs(fract(q-.46)-.5));
     vec2 resolved=1.-smoothstep(vec2(.26),vec2(.85),footprint*pitch);
     float dark=dot(mix(vec2(.36),strips,resolved),vec2(1.));
     lit*=1.-(.17+.14*closeUp)*dark;
     lit+=vec3(.20,.183,.16)*dot(threadLine,resolved)*closeUp;
   }else if(part>3.5&&part<4.5){
     // Broken foliage print, with seams and a smaller horizontal repeat.
     vec2 q=panel*vec2(.54,.74);q.x+=.43*floor(q.y);
     vec2 leaf=fract(q)-.5;
     float a=atan(leaf.y,leaf.x);
     float petal=length(leaf)-.17-.092*cos(5.*a+floor(q.x));
     float softness=min(.28,.03+.27*max(footprint.x,footprint.y));
     float print=(1.-smoothstep(.03-softness,.03+softness,petal))*(.41+.41*closeUp);
     lit=mix(lit,vec3(.79,.741,.618)*(.47+.38*key*mask+.14*n.y),print);
   }else if(part>4.5&&part<5.5){
     lit*=.944+.061*yarn*sin(u*477.+h*708.)+.148*edge;
   }else if(part>6.5&&part<7.5){
     lit*=.994+.041*fine*sin(185.*u);
   }else if(part>7.5){
     lit+=.047*soft+.068*sharp+.023*edge;
   }
 }else if(part<9.5){
   lit*=.95+.103*fleck;
 }else if(part<10.5){
   lit+=.146*sky+.34*sharp+.071*edge;
 }else if(part<11.5){
   lit*=.46;lit+=.12*sky+.055*edge+.336*sharp+.061*smoothstep(-.1,.69,reflected.y);
 }else if(part<12.5){
   lit*=.959+.076*fine*sin(u*315.)*cos(h*642.)+.132*fleck;
 }else if(part<13.5){
   lit*=.944+.083*fiber+.124*fleck;
   lit+=.037*soft;
 }
 // Contact dirt follows the knees, elbows, hips and jacket of a fallen
 // visitor. A wet, directional spatter remains attached when they get up.
 if(wear.w>.01 && closeUp>.0){
    float grime=exp(-abs(rest.y-.318)*15.)+exp(-abs(rest.y-.718)*17.)+.62*exp(-abs(rest.y-.554)*17.);
    float dust=valueNoise(rest.xy*44.+rest.z*13.+wear.x);
    lit=mix(lit,vec3(.344,.239,.167)*illumination,.74*wear.w*grime*smoothstep(.29,.77,dust)*closeUp);
 }
 if(wear.y>.009){
   vec3 incident=vec3(sin(wear.z),0.,cos(wear.z));
   vec2 st=vec2(dot(rest,vec3(incident.z,.12,-incident.x))+.33*rest.z,rest.y-.29*rest.x)*39.+wear.x;
   float facing=.45+.55*smoothstep(-.062,.037,dot(incident,rest));
   float wet=wear.y*facing;
   float spread=valueNoise(st*.26)*.46+valueNoise(st*.84)*.34+valueNoise(st*2.7)*.2;
   vec2 cell=st*1.14;
   float droplet=length((fract(cell)-.5)*vec2(1.,.79));
   float speck=step(.78,hash21(floor(cell)))*(1.-smoothstep(.027,.052+.16*wet,droplet));
   float boundary=.855-.26*wet;
   float scar=smoothstep(boundary-.052,boundary+.042,spread);
   float rim=exp(-abs(spread-boundary-.019)*67.);
   float gloss=exp(-abs(spread-.736)*42.);
   vec3 stain=vec3(.59,.014,.028)*(.32+.69*spread)*illumination;
   stain+=wet*(sky*edge*.47+vec3(1.,.71,.56)*(sharp*.54+.12*gloss+.098*rim));
   stain=mix(stain,lit,.14*(1.-speck));
   lit=mix(lit,stain,max(scar,speck)*smoothstep(.0,.21,wet));
 }
}
`
