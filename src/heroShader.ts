import { equipmentFinish, gloveFinish } from './equipment'
import { armJoints, drawAngle, facePivot } from './heroSkeleton'
const bind = (part: 'elbow' | 'wrist', leaf: boolean, s: number, towel = false) =>
  'vec3(' +
  armJoints(leaf, s, towel)
    [part].map((n) => n.toFixed(5))
    .join(',') +
  ')'
function pivot(part: 'elbow' | 'wrist') {
  return (
    '(towelHero?(side>.0?' +
    bind(part, false, 1, true) +
    ':' +
    bind(part, false, -1, true) +
    '):leafHero?(side>.0?' +
    bind(part, true, 1) +
    ':' +
    bind(part, true, -1) +
    '):(side>.0?' +
    bind(part, false, 1) +
    ':' +
    bind(part, false, -1) +
    '))'
  )
}
export const heroSurface = equipmentFinish + gloveFinish

// Skeleton in mesh coordinates. Upper and lower limbs are rigid between
// joints. Two linked segments solve the planted foot and both hand grips.
export const heroMotion = `
{
 float id=abs(color.a),side=sign(color.a),cycle=sin(pose.x),stride=cos(pose.x),t=motion.w;
 float inhale=clamp(-pose.w/.79,0.,1.),grasp=clamp(pose.w,0.,1.);
 float run=clamp(pose.y,0.,1.)*(1.-inhale),jump=motion.x*(1.-inhale);
 float sprint=motion.y*(1.-inhale),lateral=motion.z*(1.-inhale);
 bool leafHero=rig.z<1.32,towelHero=rig.w>.45;
 float hip=rig.x,knee=rig.y,ankle=.195,len=hip-ankle;
 float pace=smoothstep(.35,1.,run),air=smoothstep(.193,.976,abs(stride))*pace;
 float brace=max(0.,strokePose.w);
 float dive=max(0.,-strokePose.w);
 float bounce=-.168*brace*(1.-jump)+len*run*(mix(-.058,-.115,pace)+air*(.149+.048*sprint))*(1.-jump);
 if(id==1.||id==2.||id==5.){
   float front=stride*side,swing=max(0.,-side*cycle),back=max(0.,-front);
   float horiz=front*run*(.491+.018*sprint)*(1.+(.442+.041*sprint)*(1.-stride*stride));
   float reach=.99987+bounce/len-swing*(.341+.103*back)*run;
   horiz=mix(horiz,side*.463,jump);
   reach=mix(reach,side>.0?.512:.791,jump);
   horiz=mix(horiz,side*.126,dive);
   reach=mix(reach,.963,dive);
   vec2 aim=len*vec2(-reach,horiz);
   float a=hip-knee,b=knee-ankle;
   float ab=clamp(length(aim),abs(a-b)+.0001,len*(.999995-.019*run));
   float axis=atan(-aim.y,-aim.x);
   float thigh=axis-acos(clamp((ab*ab+a*a-b*b)/(2.*a*ab),-1.,1.));
   float calf=axis+acos(clamp((ab*ab+b*b-a*a)/(2.*b*ab),-1.,1.));
   vec2 hinge=vec2(hip,0.)+spin(thigh)*vec2(-a,0.);
   if(id<=2.){
     // The trouser leg is continuous. Blending the rotation about the
     // shared hinge keeps its contour closed on both sides of the knee.
     float kneeWeight=smoothstep(knee-.117,knee+.117,position.y);
     mat2 swingKnee=spin(mix(calf,thigh,kneeWeight));
     p.yz=hinge+swingKnee*(p.yz-vec2(knee,0.));
     n.yz=swingKnee*n.yz;
   }else{
     // Rotate the toe toward travel before pitching the whole boot.
     // Its hinge stays over the ankle instead of orbiting behind it.
     vec2 toe=vec2(side*.206,0.);
     float toeTurn=side*(leafHero?.733:.838)*run;
     p.xz=toe+spin(toeTurn)*(p.xz-toe);
     n.xz=spin(toeTurn)*n.xz;
     float pitch=(back*swing*.441+.213*swing)*run+.31*jump;
     pitch+=max(.0,calf-pitch-.693)*smoothstep(.0,.79,swing)*pace;
     vec2 heel=hinge+spin(calf)*vec2(-b,0.);
     p.yz=heel+spin(pitch)*(p.yz-vec2(ankle,0.));
     n.yz=spin(pitch)*n.yz;
   }
   // Turn the legs about a common pelvis. Turning each foot around
   // its own pivot would cross the knees during lateral sprinting.
   // Feet spread into a relaxed stance. Fade before the first full stride
   // so this offset does not stretch a planted foot while sprinting.
   float planted=(1.-smoothstep(.0,.537,run))*(1.-jump);
   p.x+=side*(leafHero?.039:.083)*planted*(1.-smoothstep(.196,hip+.015,position.y));
   float turn=lateral*(pose.z<-.5?1.423:-1.423);
   p.xz=spin(turn)*p.xz;
   n.xz=spin(turn)*n.xz;
   float socket=smoothstep(hip-.125,hip+.025,position.y);
   p.xz*=1.-socket*(leafHero?.118:.167);
   p.z*=1.-socket*abs(lateral)*.245;
 }else{
   bool arm=id==3.||id==4.||id>=9.;
   if(arm){
     vec3 shoulder=vec3(side*rig.w,rig.z,leafHero?.076:.0);
     vec3 elbow=${pivot('elbow')};
     vec3 wrist=${pivot('wrist')};
     bool caught=abs(gripTarget.w)>.5&&grasp>.0;
     bool paired=gripTarget.w>5.5;
     bool leading=caught&&(paired||side==sign(gripTarget.w));
     float reach=grasp*(caught?(leading?1.:.197):(side>0.?1.:.274));
     float motionPhase=stride*side*run;
     float drive=side>0.?strokePose.y:strokePose.z;
     float wind=max(0.,-drive),cut=max(0.,drive);
     float action=wind+cut;
     if(id>=9.){
       if(id>9.){
         // Finger extension, a later closing of the palm and thumb opposition.
         bool outer=leafHero&&side>0.;
         vec3 hinge=wrist+vec3(side*((id-11.5)*.045+.011),leafHero?(outer?-.178:-.162):-.191,.006);
         float op=smoothstep(.053,.737,reach)*(1.-.71*smoothstep(.767,1.,reach));
         if(leading)op=(.36+.64*reach)*(1.-smoothstep(1.25,1.72,abs(gripTarget.w)));
         if(id<14.){
           float curve=smoothstep(.0,.121,hinge.y-p.y);
           float fan=(id-11.5)*(.136*op+(outer?.122:.014)*(1.-run));
           float hook=side*(fan-(outer?.032+.313*curve:.024+.113*curve)*(1.-op*.888));
           p.xy=hinge.xy+spin(hook)*(p.xy-hinge.xy);
           n.xy=spin(hook)*n.xy;
           float curl=.402*op-.291*run-.083*cos(t*1.87+id*.239);
           curl-=action*(leafHero?.47:.82);
           if(leading){
             float grip=smoothstep(1.13,1.93,gripTarget.w);
             curl-=grip*(.63+.27*curve)+.57*clamp(gripTarget.w-2.,0.,1.);
           }
           p.yz=hinge.yz+spin(curl)*(p.yz-hinge.yz);
           n.yz=spin(curl)*n.yz;
           p.x+=side*(id-11.5)*.012*op*curve;
         }else{
           if(outer){
             float spread=-.413*(1.-run)*(1.-reach);
             vec2 root=wrist.xy+vec2(-.058,-.074);
             p.xy=root+spin(spread)*(p.xy-root);
             n.xy=spin(spread)*n.xy;
           }
           vec2 base=wrist.xz+vec2(-side*.087,.028);
           p.xz=base+spin(side*.56*op)*(p.xz-base);
           n.xz=spin(side*.56*op)*n.xz;
         }
       }
       // The resting palm faces the hip. The reaching wrist pronates
       // as the fingers spread, then returns when they close.
       float turn=side*((leafHero&&side>.0?.123:.918)-.27*run)*(1.-.88*reach);
       p.xz=wrist.xz+spin(turn)*(p.xz-wrist.xz);
       n.xz=spin(turn)*n.xz;
       float flick=side*(.113*run+.041*sin(t*3.)+reach*(leafHero?.434:.264));
       if(leafHero&&side>.0)flick+=.742*(1.-run)*(1.-reach);
       p.xy=wrist.xy+spin(flick)*(p.xy-wrist.xy);
       n.xy=spin(flick)*n.xy;
     }
     vec3 fingerPose=p,fingerNormal=n;
     if(id>3.){
       float curl=-run*(.58+.365*max(0.,-motionPhase))-.316*jump;
       curl=mix(curl,leafHero?-.633:-.372,reach);
       curl=mix(curl,-1.47,wind);
       curl=mix(curl,leafHero?-.74:-.52,cut);
       p.yz=elbow.yz+spin(curl)*(p.yz-elbow.yz);
       n.yz=spin(curl)*n.yz;
       float extend=side*reach*(leafHero?.246:.111);
       if(leafHero&&side>0.)extend+=.467*(1.-run)*(1.-reach);
       p.xy=elbow.xy+spin(extend)*(p.xy-elbow.xy);
       n.xy=spin(extend)*n.xy;
     }
     float rest=(1.-smoothstep(.0,.563,run))*(1.-jump);
     float lift=.026+.039*sin(1.76*t+side)+.124*run+.51*jump;
     lift+=rest*(leafHero?(side>.0?.039:.012):.063);
     lift-=lateral*stride*.147*run;
     lift=mix(lift,leafHero?.192:.327,reach);
     float pump=(.95-.512*abs(lateral))*motionPhase+.257*run+.067*cos(1.91*t+side)+.237*jump*side;
     pump=mix(pump,leafHero?-1.379:-.898,reach);
     // Open the shoulder during anticipation. The forearm follows through
     // across the body and uncurls into the trailing side of the arc.
     lift=mix(lift,1.26,wind);
     lift=mix(lift,.39+brace*.42,cut);
     pump=mix(pump,.49-1.6*dive,wind);
     pump=mix(pump,-1.28+.57*brace,cut);
     p-=shoulder;
     p.xy=spin(side*lift)*p.xy;n.xy=spin(side*lift)*n.xy;
     p.yz=spin(pump)*p.yz;n.yz=spin(pump)*n.yz;
     float crossBody=side*(cut*.93-wind*.31);
     p.xz=spin(crossBody)*p.xz;n.xz=spin(crossBody)*n.xz;
     p+=shoulder;
     bool pinch=pose.z>=2.&&side<0.&&pose.x<2.;
     if(inhale>.0||leading||pinch){
       // Solve both wrists against the neck. Targets are converted from the
       // glass frame into the bind pose before the final hip rotation.
       float neck=(1.399-hip)*sin(${drawAngle})+${facePivot}*cos(${drawAngle});
       vec2 hold=spin(-${drawAngle})*vec2(.762+side*.047-hip,neck-.152);
       vec3 handle=leading?gripTarget.xyz:vec3(side*.173,hip+hold.x,hold.y);
       if(paired&&leading)handle.x*=side;
       // Index and middle fingers hold the paper just ahead of the roach.
       // Place the wrist relative to that point, then solve the elbow as
       // for the glass. The other hand has already moved away at ignition.
       mat2 turnHand=spin(2.26);
       if(pinch){
         float lower=1.-min(pose.x,1.);
         vec2 pad=turnHand*vec2(towelHero?.047:.033,towelHero?-.279:leafHero?-.268:-.317);
         handle=vec3(.017+.102*lower,1.389-.144*lower,(towelHero?.27:.312)+.083+.135*lower);
         handle.xy-=pad;
         handle.z-=.032;
       }
       vec3 target,rotated;
       if(id>=9.&&pinch){
         vec3 local=position-wrist;
         float bend=smoothstep(.15,.295,-local.y);
         if(id==10.)local.x+=.028*bend;
         if(id==11.)local.x-=.024*bend;
         if(id>=12.&&id<14.){
           float curl=bend*1.04;
           local.yz=vec2(-.155,.0)+spin(-curl)*(local.yz-vec2(-.155,.0));
         }
         target=handle+vec3(turnHand*local.xy,local.z);
         rotated=vec3(turnHand*normal.xy,normal.z);
       }else if(id>=9.&&leading&&gripTarget.w>3.5){
         vec3 local=position-wrist;
         bool pinchNeck=gripTarget.w<4.5;
         bool roundGrip=gripTarget.w<6.5;
         float bend=smoothstep(.143,.315,-local.y);
         vec3 basis=normal;
         if(id>=10.&&id<14.){
           float len=leafHero?(side>.0?.189:.165):.191;
           float fold=pinchNeck?(gripTarget.w>4.1?.76:1.):roundGrip?.225:.065;
           float curl=fold*(.87+.081*(id-10.));
           float mid=.54*curl*smoothstep(len+.021,len+.089,-local.y);
           vec2 pivot=vec2(-len-.069,.009);
           local.yz=pivot+spin(-mid)*(local.yz-pivot);
           basis.yz=spin(-mid)*basis.yz;
           float hinge=.74*curl*smoothstep(len-.039,len+.063,-local.y);
           local.yz=vec2(-len,.0)+spin(-hinge)*(local.yz-vec2(-len,.0));
           basis.yz=spin(-hinge)*basis.yz;
           local.x*=1.+(pinchNeck?.071:.214)*bend;
         }else if(id==14.){
           float angle=side*(pinchNeck?.68:.34)*smoothstep(.067,.181,-local.y);
           vec2 base=vec2(-side*.076,.018);
           local.xz=base+spin(-angle)*(local.xz-base);
           basis.xz=spin(-angle)*basis.xz;
         }
         if(pinchNeck){
           target=handle+vec3(-local.z,local.x,-local.y);
           rotated=vec3(-basis.z,basis.x,-basis.y);
           target.xz=handle.xz+spin(.33)*(target.xz-handle.xz);
           rotated.xz=spin(.33)*rotated.xz;
         }else{
           float cup=paired&&roundGrip?side*.814:0.;
           target=handle+vec3(spin(cup)*local.xz,-local.y);
           rotated=vec3(spin(cup)*basis.xz,-basis.y);
         }
       }else if(id>=9.&&!leading){
         vec3 local=position-wrist;
         target=handle+vec3(-side*local.z,side*local.x,-local.y);
         rotated=vec3(-side*normal.z,side*normal.x,-normal.y);
         target.yz=handle.yz+spin(-${drawAngle})*(target.yz-handle.yz);
         rotated.yz=spin(-${drawAngle})*rotated.yz;
         target.x-=side*.057*smoothstep(.15,.31,-local.y);
       }else{
         float a=length(elbow-shoulder),b=length(wrist-elbow),d=length(handle-shoulder);
         float reach=(a*a+d*d-b*b)/(2.*d);
         vec3 u=normalize(handle-shoulder);
         vec3 pole=vec3(side*.81,-1.,-.12);
         vec3 hinge=shoulder+u*reach+normalize(pole-dot(pole,u)*u)*sqrt(max(0.,a*a-reach*reach));
         vec3 pivot=id==3.?shoulder:elbow;
         vec3 joint=id==3.?shoulder:hinge;
         vec3 from=normalize((id==3.?elbow:wrist)-pivot);
         vec3 toGrip=normalize((id==3.?hinge:handle)-joint);
         if(id>=9.){
           pivot=wrist;
           joint=handle;
           from=vec3(.0,-1.,.0);
           toGrip=u;
         }
         vec3 axis=cross(from,toGrip);
         float k=1./max(.001,1.+dot(from,toGrip));
         vec3 x=(id>=9.?fingerPose:position)-pivot;
         vec3 basis=id>=9.?fingerNormal:normal;
         target=joint+x+cross(axis,x+cross(axis,x)*k);
         rotated=basis+cross(axis,basis+cross(axis,basis)*k);
       }
       float engage=pinch?min(1.,2.-pose.x):leading?reach:inhale;
       p=mix(p,target,engage);
       n=mix(n,rotated,engage);
     }
   }else if(towelHero&&id==0.){
     float loose=1.-smoothstep(.42,1.31,position.y);
     float bend=sin(t*2.7+position.y*4.6+position.x*1.72);
     float gust=run*(.16+.066*cycle)+.18*jump+.052*abs(strokePose.x);
     p.z-=loose*(gust+.042*bend)*(position.z<.0?1.:.42);
     p.x+=loose*(.052*bend-.091*lateral);
     p.y+=loose*(run*.077+.036*jump+.021*sin(t*3.1+position.x*6.));
     if(uv.x>=34.&&uv.x<35.) p.y+=.013*sin(t*2.64+2.*sign(position.x))+.035*brace;
     if(uv.x>=36.&&uv.x<37.)p.y=1.399+(p.y-1.399)*(1.+.45*brace+.24*run+.66*inhale+.12*sin(2.83*t));
   }else if(id==0. && uv.x>=28. && uv.x<30.){
     // A shared bend field keeps both scarf tails and their individual
     // fringe strands connected while running or swinging an arm.
     float drop=(leafHero?1.116:1.886)-position.y;
     float loose=smoothstep(.126,leafHero?.57:.66,drop);
     float sway=sin(3.2*t-5.3*drop);
     p.z-=loose*(.025+.027*sway+run*(.159+.042*stride)+.093*jump);
     p.x+=loose*(.034*sway-.072*lateral+.058*strokePose.x);
     p.y+=loose*run*(.038+.013*cycle);
   }else if(id==8.5){
     vec3 pivot=vec3(0.,1.399,${facePivot});
     float opening=smoothstep(.13,.96,inhale);
     vec3 local=(p-pivot)*opening;
     if(towelHero)local.xy*=.78+.22*smoothstep(.0,.072,p.z-${facePivot});
     float angle=(1.57079633-${drawAngle})*smoothstep(.0,.066,p.z-${facePivot});
     local.yz=spin(angle)*local.yz;
     n.yz=spin(angle)*n.yz;
     p=pivot+local;
   }else if(id==6.){
     // The stem is anchored just behind the belt. The outer laminae bend
     // downwind by their distance from it and ripple independently.
     float tip=length(position.xy-vec2(0.,.947));
     float flex=tip*tip;
     // Fold the right fan back while the glove carries a guest.
     float fold=grasp*smoothstep(.15,1.08,position.x)*smoothstep(.5,1.,gripTarget.w);
     p.xz=spin(.62*fold)*p.xz;
     n.xz=spin(.62*fold)*n.xz;
     p.z+=flex*(.021*sin(t*2.7+position.x*5.)-.081*run+.021*cycle*run);
     p.y+=flex*.008*cos(t*2.18+position.x*5.79);
     p.x+=tip*.012*sin(t*2.53+position.y*1.31);
   }else if(id==7.||id==8.){
     float loose=1.-smoothstep(.634,.895,position.y);
     p.x+=loose*(.0038*cos(3.21*t)+.019*run*sin(1.26*pose.x+1.));
     p.z+=loose*(.0047*sin(t*3.1)+.031*run*cycle);
   }
   float upper=arm?1.:smoothstep(hip-.127,hip+.164,position.y);
   float twist=upper*(run*.084*cycle+strokePose.x);
   p.xz=spin(twist)*p.xz;n.xz=spin(twist)*n.xz;
   float lean=upper*(.23*brace+.119*dive+run*.119+.084*sprint+.037*grasp+${drawAngle}*inhale-.065*jump);
   p.yz=vec2(hip,0.)+spin(lean)*(p.yz-vec2(hip,0.));
   n.yz=spin(lean)*n.yz;
   // Roll the torso around the hip instead of tipping the soles into
   // the ground when strafing.
   float bank=upper*(-.141*strokePose.x-lateral*.157+.058*cycle*run);
   p.xy=vec2(0.,hip)+spin(bank)*(p.xy-vec2(0.,hip));n.xy=spin(bank)*n.xy;
   p.y+=upper*(1.-run)*(1.-inhale)*.009*sin(t*2.16);
 }
 p.y+=bounce;
}
`
