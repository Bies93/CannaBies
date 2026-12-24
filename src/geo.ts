import { packaging } from './packaging'
import { glassLibrary, glassSurface } from './glassShader'
import { bindDistrict } from './surfaces'
import { light, sunProject, lightingLibrary, surfaceLighting, lightFinish } from './lighting'
import { equipmentSurface } from './equipment'
import { eventGrade, eventUniforms, omen, source, nova, fireLight, sigil } from './eventLight'
import { actorMotion, actorSurface, skinMotion } from './actorShader'
import { heroMotion, heroSurface } from './heroShader'
import { cityMotion } from './cityShader'
import { Scene } from '@babylonjs/core/scene'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Vector3 as V, Vector4 } from '@babylonjs/core/Maths/math.vector'
import type { Texture } from '@babylonjs/core/Materials/Textures/texture'
export { V, Vector4, Mesh, Scene, ShaderMaterial }
export type P = [number, number, number]
export const pi = Math.PI,
  tau = pi * 2,
  sin = Math.sin,
  cos = Math.cos,
  clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export function rng(seed = 42) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function tone(hex: string, f: number) {
  const n = parseInt(hex, 16)
  return [16, 8, 0]
    .map((i) =>
      Math.round(clamp(((n >> i) & 255) * f, 0, 255))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
}
export const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const mul = (a: P, t: number): P => [a[0] * t, a[1] * t, a[2] * t]
export const unit = (a: P) => mul(a, 1 / (Math.hypot(...a) || 1))
export const cross = (a: P, b: P): P => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const rgb = new Map<string, number[]>()
export class Geo {
  pos: number[] = []
  col: number[] = []
  norm: number[] = []
  uv: number[] = []
  idx: number[] = []
  bone = 0
  origin: P = [0, 0, 0]
  angle = 0
  private sine = 0
  private cosine = 1
  at(x: number, y: number, z: number, a: number, fn: () => void) {
    const o = this.origin,
      d = this.angle
    this.origin = this.point([x, y, z])
    this.angle += a
    const s = this.sine,
      c = this.cosine
    this.sine = sin(this.angle)
    this.cosine = cos(this.angle)
    fn()
    this.origin = o
    this.angle = d
    this.sine = s
    this.cosine = c
  }
  dir(p: P): P {
    const c = this.cosine,
      s = this.sine
    return this.angle ? [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s] : p
  }
  point(p: P) {
    return add(this.origin, this.dir(p))
  }
  v(p: P, n: P, c: string, u = 0, v = 0) {
    // Avoid allocating two temporary vectors for every vertex.
    const o = this.origin
    if (this.angle) {
      const s = this.sine,
        c = this.cosine
      this.pos.push(o[0] + (p[0] * c + p[2] * s), o[1] + p[1], o[2] + (p[2] * c - p[0] * s))
      this.norm.push(n[0] * c + n[2] * s, n[1], n[2] * c - n[0] * s)
    } else {
      this.pos.push(o[0] + p[0], o[1] + p[1], o[2] + p[2])
      this.norm.push(n[0], n[1], n[2])
    }
    let t = rgb.get(c)
    if (!t) {
      let h = parseInt(c, 16)
      t = [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
      rgb.set(c, t)
    }
    this.col.push(t[0], t[1], t[2], this.bone)
    this.uv.push(u, v)
  }
  face(c: string, p: P[], n?: P, uv?: number[]) {
    let i = this.pos.length / 3
    n ??= unit(cross(sub(p[1], p[0]), sub(p[2], p[0])))
    for (let j = 0; j < p.length; j++) {
      this.v(p[j], n, c, uv?.[j * 2], uv?.[j * 2 + 1])
      if (j > 1) this.idx.push(i, i + j - 1, i + j)
    }
  }
  box(c: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      f = z + d / 2,
      k = z - d / 2
    this.face(
      c,
      [
        [l, b, k],
        [r, b, k],
        [r, t, k],
        [l, t, k],
      ],
      [0, 0, -1],
    )
    this.face(
      c,
      [
        [l, b, f],
        [r, b, f],
        [r, t, f],
        [l, t, f],
      ],
      [0, 0, 1],
    )
    this.face(
      c,
      [
        [l, t, k],
        [r, t, k],
        [r, t, f],
        [l, t, f],
      ],
      [0, 1, 0],
    )
    this.face(
      c,
      [
        [l, b, k],
        [r, b, k],
        [r, b, f],
        [l, b, f],
      ],
      [0, -1, 0],
    )
    for (let s of [-1, 1]) {
      let a = s < 0 ? l : r
      this.face(
        c,
        [
          [a, t, k],
          [a, t, f],
          [a, b, f],
          [a, b, k],
        ],
        [s, 0, 0],
      )
    }
  }
  // A surface of revolution between two arbitrary points
  rod(c: string, a: P, b: P, r: number, R = r, N = 9, caps = true) {
    let axis = sub(b, a),
      u = unit(axis),
      v = unit(cross(u, Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1])),
      w = cross(u, v)
    const slope = (r - R) / (Math.hypot(...axis) || 1),
      i = this.pos.length / 3
    for (let j = 0; j <= N; j++) {
      let t = (j * tau) / N,
        n = add(mul(v, cos(t)), mul(w, sin(t))),
        nn = unit(add(n, mul(u, slope)))
      this.v(add(a, mul(n, r)), nn, c)
      this.v(add(b, mul(n, R)), nn, c)
      if (j) {
        let k = i + j * 2
        this.idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
      }
    }
    if (caps)
      for (let s of [0, 1]) {
        let p: P[] = []
        for (let j = 0; j < N; j++) {
          let t = (j * tau) / N
          p.push(add(s ? b : a, mul(add(mul(v, cos(t)), mul(w, sin(t))), s ? R : r)))
        }
        this.face(c, p, mul(u, s ? 1 : -1))
      }
  }
  cyl(c: string, x: number, y: number, z: number, r: number, h: number, R = r, N = 16) {
    this.rod(c, [x, y - h / 2, z], [x, y + h / 2, z], r, R, N)
  }
  ball(c: string, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, N = 10, M = 7) {
    let k = this.pos.length / 3
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        let a = (i * tau) / N,
          t = (pi * j) / M,
          n: P = [cos(a) * sin(t), cos(t), sin(a) * sin(t)]
        this.v([x + n[0] * rx, y + n[1] * ry, z + n[2] * rz], unit([n[0] / rx, n[1] / ry, n[2] / rz]), c)
        if (i && j) this.idx.push(k, k - 1, k - N - 1, k - N - 1, k - N - 2, k - 1)
        k++
      }
  }
  path(c: string, p: P[], r: number, N = 6) {
    for (let i = 1; i < p.length; i++) this.rod(c, p[i - 1], p[i], r, r, N, false)
  }
  mesh(scene: Scene, name: string, mat: ShaderMaterial, dynamicIndices?: Uint32Array) {
    const m = new Mesh(name, scene),
      v = new VertexData()
    v.positions = new Float32Array(this.pos)
    if (!dynamicIndices) v.indices = this.idx
    v.normals = new Float32Array(this.norm)
    v.colors = new Float32Array(this.col)
    v.uvs = new Float32Array(this.uv)
    v.applyToMesh(m)
    if (dynamicIndices) m.setIndices(dynamicIndices, null, true)
    m.material = mat
    m.isPickable = false
    m.hasVertexAlpha = false
    return m
  }
}
export const vertexProgram = `
precision highp float;
attribute vec3 position,normal;
attribute vec4 color;
attribute vec2 uv;
uniform mat4 world,viewProjection;
uniform float localCapture;
uniform vec4 omen;
uniform vec4 lighting;
varying float surface;
${sunProject}
uniform vec4 pose,rig,complexion;
#if defined(PROP) && !defined(OCCLUSION)
uniform vec3 eye;
uniform vec4 pickup;
varying float propCover,propFocus;
varying vec3 propLocal;
#endif
#if defined(HERO) || defined(HAND)
uniform vec4 gripTarget,strokePose;
#endif
#if defined(ACTOR) && !defined(HERO)
varying vec3 rest;
uniform vec4 leftLeg,rightLeg,stepMix;
${skinMotion}
#endif
uniform float clock; uniform vec4 motion;
#if defined(HERO) || defined(HAND) || defined(FRAGMENT) || defined(RUBBLE)
varying vec3 bindPoint;
uniform vec4 stains;
#endif
varying vec3 N,W,C;
varying vec2 U;
mat2 spin(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
void main(){
 #if defined(HERO) || defined(HAND) || defined(FRAGMENT) || defined(RUBBLE)
 bindPoint=position;
 #endif
 vec3 p=position,n=normal;C=color.rgb;U=uv;surface=color.a;
 #ifdef HAND
 // Local glove coordinates run from the knuckles along +Z. Apply the
 // distal joint first, then carry it with the middle joint and metacarpal.
 float finger=abs(color.a);
 if(finger>=10.&&finger<14.){
    float side=sign(color.a),i=finger-10.;
    float len=i<.5?.095:i<1.5?.105:i<2.5?.099:.078;
    float spread=side*(i-1.5)*strokePose.w;
    float curl=strokePose.x*(.81+.133*i);
    vec2 dip=vec2(-.017,len*.77),pip=vec2(-.004,len*.41);
    float bend=strokePose.y*smoothstep(.62,.85,p.z/len);
    p.yz=dip+spin(bend)*(p.yz-dip);n.yz=spin(bend)*n.yz;
    bend=curl*smoothstep(.29,.55,p.z/len);
    p.yz=pip+spin(bend)*(p.yz-pip);n.yz=spin(bend)*n.yz;
    vec2 root=vec2(side*(i-1.5)*.0313,.0);
    p.xz=root+spin(-spread)*(p.xz-root);n.xz=spin(-spread)*n.xz;
 }else if(finger==14.){
    float close=strokePose.z*smoothstep(.044,.109,p.z);
    vec2 joint=vec2(-sign(color.a)*.049,-.018);
    float turn=sign(color.a)*.77*close;
    p.xy=joint+spin(turn)*(p.xy-joint);
    n.xy=spin(turn)*n.xy;
    vec2 tip=vec2(-.034,.089);
    p.yz=tip+spin(.46*close)*(p.yz-tip);n.yz=spin(.46*close)*n.yz;
 }
 // Keep the end of the sleeve behind the camera when turning the palm up.
 if(p.z<-.043&&gripTarget.w>.0){
    float u=clamp((-p.z-.043)*gripTarget.w,0.,1.);
    p+=gripTarget.xyz*u*smoothstep(0.,.32,u);
 }
 #endif
 #ifdef RUBBLE
 {
   // All vertices of a shard have one seed. Advance the collision front,
   // one ballistic flight and a damped bounce in the same space as the sun.
   float i=color.a;
   vec3 jitter=fract(vec3(.754877,.56984,.381966)*i+pose.w*vec3(.132,.53,.74));
   float angle=i*2.399963+pose.w+jitter.z*.32;
   float ring=pose.y*(.115+.42*jitter.y);
   float age=pose.x-ring*.043;
   float t=max(0.,age);
   float launch=(1.87+3.46*jitter.x)*pose.z;
   float fly=launch/8.225;
   float bounce=max(0.,t-fly);
   float height=max(0.,t*(launch-8.225*t))+max(0.,bounce*(.31*launch-8.225*bounce));
   float travel=min(t,fly)+.48*min(bounce,.31*fly);
   float turn=angle+travel*(jitter.z-.51)*24.;
   float size=pose.z*smoothstep(-.018,.024,age)*(1.-smoothstep(fly*1.29+.065,fly*1.29+.35,t));
   if(lighting.z<1.5 && i>31.5)size=0.;
   p*=size;
   p.xy=spin(turn)*p.xy;n.xy=spin(turn)*n.xy;
   p.xz=spin(angle)*p.xz;n.xz=spin(angle)*n.xz;
   p.xz+=vec2(cos(angle),sin(angle))*(ring+travel*(1.37+1.79*jitter.z));
   p.y+=height+size*(i<13.?.078:.034);
   U=vec2(t,position.y);
 }
 #endif
 #ifdef TOWN
 if(color.a>39.5 && color.a<40.5){p.x+=.055*sin(clock*2.1+p.z*1.47+p.y*.63);p.y+=.041*cos(clock*1.93+p.x*1.49);}
 #endif
 #ifdef TOWN
${cityMotion}
 #endif
 #ifdef COAST
 if(color.a>50.5){
  float seed=color.a-51.;
  p.x+=sin(clock*.057+seed*3.)*5.2;p.y+=.87*sin(clock*.3+seed*1.713);
 }else if(color.a>40.5){
  float seed=color.a-41.;
  float t=clock*1.18+seed*12.93;
  float roll=.071*sin(t)+.024*cos(t*1.846);
  p.yz=spin(roll*.56)*(p.yz-vec2(0.,uv.y))+vec2(0.,uv.y);
  p.xy=spin(roll)*(p.xy-vec2(uv.x,0.))+vec2(uv.x,.081*cos(t*1.17));
  p.x+=sin(clock*.095+seed*16.98)*2.12;
 }else if(color.a>24.5){
  float seed=color.a-25.;
  float glide=sin(seed*2.17+clock*.79);
  float ang=clock*(.126+.019*sin(seed*13.9))+seed*.216+.102*cos(seed*2.77);
  float sweep=sin(seed*3.189+clock*5.821)*smoothstep(-.73,.63,glide);
  p.y+=abs(p.x)*(.413*sweep+.067);
  p.xy=spin(.27*glide)*p.xy;
  p.xz=spin(ang)*p.xz;n.xz=spin(ang)*n.xz;
  p+=vec3((22.+3.93*sin(seed*12.3))*cos(ang),6.39+glide*1.126+1.273*sin(seed*4.18)+seed*.267,29.+(11.+sin(seed*7.28)*3.79)*sin(ang));
 }else if(color.a>8.5){
  vec3 axis=vec3(.983844,0.,.17903);
  float a=clock*.104;
  vec2 delta=spin(-a)*uv-uv;
  float roll=-a;
  if(color.a>10.5){
    float angle=(color.a-11.)*.523598776;
    vec2 arm=vec2(sin(angle),cos(angle))*6.312;
    // A pendulum returning towards vertical. The second component is a
    // common gust and the outward bias follows the acceleration of the rim.
    roll=.024*sin(clock*3.48+angle*5.)+.019*sin(clock*.93+angle*.1)+.007*sin(angle+a);
    delta=spin(-a)*arm-arm+spin(roll)*uv-uv;
  }
  p+=axis*delta.x+vec3(0.,delta.y,0.);
  vec2 d=vec2(dot(n,axis),n.y);
  vec2 dn=spin(roll)*d-d;
  n+=axis*dn.x+vec3(0.,dn.y,0.);
 }
 #endif
 #ifdef ACTOR
 #ifdef HERO
${heroMotion}
 #else
${actorMotion}
 #endif
 #endif
 W=(world*vec4(p,1.)).xyz;
 N=mat3(world)*n;
 #if defined(PROP) && !defined(OCCLUSION)
 propLocal=position;
 // Test the centre, so each panel, valve and seam fades as one unit.
 vec3 offset=world[3].xyz-eye;
 propFocus=distance(world[3].xyz,pickup.xyz)<.005 ? pickup.w : 0.;
 propCover=propFocus<0.?1.:smoothstep(.412,.94,length(offset));
 if(pose.w>.5&&propFocus>=0.){
   vec3 axis=pose.xyz-eye;
   float reach=max(.01,length(axis));
   vec3 ray=axis/reach;
   float along=dot(offset,ray);
   vec3 delta=(offset-ray*along)*vec3(1.,.704,1.);
   float block=(1.-smoothstep(reach-.59,reach-.09,along))*(1.-smoothstep(.249,.634,length(delta)));
   propCover*=1.-block*.951;
 }
 #endif
 #ifdef OCCLUSION
 gl_Position=vec4(shadowUV(W)*2.-1.,.92-W.y*.076,1.);
 #else
 gl_Position=viewProjection*vec4(W,1.);
 #ifdef ACTOR
 if(localCapture>.5){
   vec3 delta=W-vec3(0.,2.38,3.);
   float d=max(.06,length(delta));
   vec3 q=delta/d;
   gl_Position=vec4(q.xz*(.792*inversesqrt(max(.002,1.-q.y))),.93-.293/d,1.);
 }
 #endif
 #endif
 #ifdef ACTOR
 if(uv.x>=28.&&uv.x<32.&&omen.w<.5)gl_Position=vec4(0.,0.,-2.,1.);
 #endif
}`
const fs = `
precision highp float;
#if defined(HERO) || defined(HAND) || defined(FRAGMENT) || defined(RUBBLE)
varying vec3 bindPoint;
uniform vec4 stains;
#endif
varying vec3 N,W,C;
varying vec2 U;
uniform vec3 eye;
#ifdef PROP
varying float propCover,propFocus;
varying vec3 propLocal;
#endif
uniform float outfit;
uniform sampler2D tex,shade,heroMap;
uniform vec4 pose,rig,complexion;
#if defined(ACTOR) && !defined(HERO)
varying vec3 rest;
uniform vec4 dissolve,acting,wear;
uniform float inReach;
uniform sampler2D prints;
#endif
${lightingLibrary}
${eventUniforms}
${glassLibrary}
uniform float clock; uniform vec4 motion;
void main(){
 vec3 col=C;
 float opacity=1.;
 #if defined(ACTOR) && !defined(HERO)
 float facePart=floor(U.x+.03);
 if(facePart>16.5&&facePart<27.){
   vec4 line=texture2D(heroMap,vec2(fract(U.x)*1.333333,U.y));
   if(facePart<17.5){
    col*=clamp(line.rgb*1.987,vec3(.113),vec3(1.527));
   }else if(facePart<18.5){
    col=vec3(.186,.054,.041);
   }else if(facePart<19.5){
    col=line.rgb*vec3(.887,.987,1.027)+.034;
   }else if(facePart>21.5){
    if(line.a<.362)discard;
    col*=clamp(line.r*2.013,.16,1.945);
   }else{
    if(line.a<.178)discard;
    float density=smoothstep(.165,.99,line.a);
    col=mix(complexion.rgb*.944,line.rgb*.714+.095*complexion.rgb,density*(facePart>20.5?.96:.86));
   }
 }
 #endif
 #ifdef EVERGREEN
 if(surface>47.5){
   vec4 spray=texture2D(tex,U);
   if(spray.a<.405)discard;
   col*=spray.rgb/spray.a;
 }
 #endif
 #ifdef PRINT
 vec4 ink=texture2D(tex,U);if(ink.a<.4)discard;col=ink.rgb;
 #endif
 #ifdef FLOOR
 col=texture2D(tex,U).rgb;
 #endif
 #if defined(PROP) || defined(TOWN)
 if(surface>35.5&&surface<37.5)col=texture2D(heroMap,U).rgb;
 #endif
${surfaceLighting}
 #if defined(PROP) || defined(TOWN)
 if(surface>35.5&&surface<36.5){
    float coat=pow(max(0.,dot(n,normalize(sun+v))),34.);
    lit=col*(illumination*.77+.296)+sky*(.092*fres+.33*coat);
 }else if(surface>36.5&&surface<37.5){
    lit=col*1.14+vec3(.039,.112,.127)+.101*fres;
 }else if(abs(surface-38.)<.1){
    // Offset rows of stamped metallic stars on the wrapping paper.
    vec2 grid=U*vec2(7.,5.);
    float aa=clamp(length(fwidth(grid)),.001,.3);
    grid.x+=.5*mod(floor(grid.y),2.);
    vec2 q=abs(fract(grid)-.5);
    float d=min(q.x+q.y*3.1,q.y+q.x*3.1);
    float star=1.-smoothstep(.248-aa,.267+aa,d);
    float printFade=1.-smoothstep(.14,.31,aa);
    float fibre=hash21(floor(U*409.));
    lit*=.92+.137*fibre;
    lit=mix(lit,vec3(.876,.687,.318)*(.49+.46*key*mask+fres),printFade*star*.93);
    lit*=.69+.31*smoothstep(0.,.19,1.-U.y);
 }else if(abs(surface-39.)<.1){
    float satin=pow(abs(dot(n,normalize(sun+v))),18.);
    lit=col*(illumination+.187)+vec3(.98,.791,.453)*(.31*fres+.59*satin);

 }
 #endif
 #ifdef ACTOR
 #ifdef HERO
${heroSurface}
 #else
${actorSurface}
 if(dissolve.w>0.){
   vec2 crust=rest.xy*vec2(23.4,17.2)+rest.zz*vec2(11.,-8.);
   float fleck=.5*valueNoise(crust)+.3*valueNoise(crust*2.7)+.2*valueNoise(crust*.43);
   float cut=rest.y+rest.x*mix(.57,-.57,step(.81,dissolve.g));
   float lip=clamp(abs(cut-.67)*1.13+.44*(fleck-.27),.01,1.)-dissolve.w;
   if(lip<0.) discard;
   float hot=exp(-lip*11.4);
   lit=lit*mix(.83,.19,hot)+dissolve.rgb*(hot*1.6+.17)+vec3(1.,.87,.55)*exp(-lip*61.);
 }
 #endif
 #endif
${equipmentSurface}
 #ifdef RUBBLE
 float grit=hash21(floor((bindPoint.xz+bindPoint.y*vec2(.59,-.76))*112.));
 lit*=.78+.38*grit;
 float fractured=1.-smoothstep(-.044,.016,U.y+.021*grit);
 lit+=complexion.rgb*fractured*exp(-U.x*5.7)*1.57;
 #endif
 #ifdef FRAGMENT
 vec2 fleshUV=bindPoint.xy*52.+bindPoint.z*vec2(36.,-43.);
 float fleck=valueNoise(fleshUV)+.44*valueNoise(fleshUV*3.1);
 float tendon=exp(-abs(fleck-.71)*37.);
 float wet=U.x<.5?1.:U.y;
 lit*=mix(.964+.052*fleck,.41+.65*fleck,wet);
 lit+=vec3(.33,.096,.068)*tendon*wet+.079*fres*sky;
 lit+=vec3(.93,.68,.51)*pow(max(0.,dot(n,normalize(sun+v))),46.)*(.46+.47*fleck)*wet;
 #endif
 #if defined(HERO) || defined(HAND)
 {
 // Bind-space spatter sticks to the animated leather and the rubber soles.
 #ifdef HAND
 float wetness=motion.z>0.?stains.x:stains.z;
 vec3 q=bindPoint*1.41;
 #else
 float partId=abs(surface);
 float wetness=partId==5.?stains.y:partId>=9.?(surface>0.?stains.x:stains.z):0.;
 vec3 q=bindPoint;
 #endif
 if(wetness>.003){
   vec2 st=(q.xy+vec2(.66,-.81)*q.z)*18.+stains.w;
   float mass=valueNoise(st*.47)*.44+valueNoise(st*1.46)*.33+valueNoise(st*4.2)*.23;
   vec2 cell=st*1.72;
   float bead=length(fract(cell)-.5);
   float trail=1.-smoothstep(.07,.17,bead);
   mass=max(mass,trail*step(.74,hash21(floor(cell))));
   float edge=.824-.268*wetness;
   vec3 tint=vec3(.46,.018,.033)*(.43+.74*key*mask+.39*mass);
   tint+=wetness*(.38*fres*sky+.62*pow(max(0.,dot(reflect(-v,n),sun)),28.));
   lit=mix(lit,tint,smoothstep(edge-.025,edge+.023,mass)*smoothstep(.0,.26,wetness)*.95);
 }
 }
 #endif
 #ifdef BOWL
 float fire=pose.z;
 float grain=hash21(floor(W.xy*617.+W.z*325.));
 vec2 ashUV=W.xy*27.+W.z*vec2(12.,-21.);
 float ash=valueNoise(ashUV+valueNoise(ashUV*2.1)*.84);
 float coal=valueNoise(ashUV*.54+pose.y*.96)+.25*sin(pose.y*5.+W.z*22.);
 float glow=smoothstep(.21,.76,coal+.37*fire)*fire;
 float fissure=1.-smoothstep(.013,.18,abs(ash-.52));
 lit*=.73+.33*grain+.32*ash;
 lit=mix(lit,vec3(.225,.179,.142)*(.44+.65*grain),fire*smoothstep(.31,.77,ash)*.92);
 lit+=vec3(1.86,.383,.033)*glow*(.21+fissure*.92+.163*grain);
 lit+=vec3(.73,.41,.13)*glow*pow(fissure,6.);
 #endif
${glassSurface}
${eventGrade}
 #ifdef ACTOR
 if(U.x>=28.&&U.x<32.){
   float t=floor(U.x);
   float thread=hash21(floor(vec2(fract(U.x)*560.,U.y*157.)));
   vec3 cloth=col;
   #ifdef HERO
   if(t==28.&&col.r>.35){
     float band=abs(fract(U.y*2.+.5)-.5);
     float motif=abs(fract(U.x*46.)-.5)+band*1.94;
     float stripe=step(.24,band)*step(band,.29);
     float jacquard=max(stripe,1.-smoothstep(.277,.34,motif));
     cloth=mix(col,vec3(.99,.859,.631),jacquard*.936);
   }
   #endif
   lit=cloth*(illumination+.077)*(.836+thread*.302)+.126*fres;
   if(t==30.)lit+=vec3(.941,.742,.237)*(.17+.85*pow(max(0.,dot(n,normalize(sun+v))),21.));
   if(t==31.)lit=cloth*1.5+vec3(.113,.071,.043);
 }
 #ifndef HERO
 // A grazing catchlight follows only the guest that E would actually grab.
 // Keep the eyes, skin tone and clothing readable against the snow.
 if(inReach>.5){
   float edgeLight=1.-smoothstep(.06,.53,abs(dot(n,v)));
   lit+=vec3(1.,.698,.261)*(.036+.415*edgeLight)*(.87+.13*sin(clock*6.));
 }
 #endif
 #endif
${lightFinish}
}`
export function shader(scene: Scene, name: string, mode = '', tex?: Texture, shade?: Texture) {
  const m = new ShaderMaterial(
    name,
    scene,
    { vertexSource: vertexProgram, fragmentSource: fs },
    {
      needAlphaBlending: mode === 'GLASS',
      attributes: ['position', 'normal', 'color', 'uv'],
      uniforms: [
        'world',
        'viewProjection',
        'localCapture',
        'captureRange',
        'eye',
        'pose',
        'rig',
        'complexion',
        'gripTarget',
        'strokePose',
        'stains',
        'leftLeg',
        'rightLeg',
        'stepMix',
        'dissolve',
        'inReach',
        'acting',
        'wear',
        'clock',
        'motion',
        'pickup',
        'lighting',
        'omen',
        'sourceLight',
        'nova',
        'fireLight',
        'sigil',
        'outfit',
      ],
      samplers: [
        'tex',
        'shade',
        'sundial',
        'architecture',
        'heroMap',
        'prints',
        'filmMap',
        'district',
        'grain',
        'stone',
        'stoneNormal',
        'seafront',
        'movingReflection',
      ],
      defines: name === 'Held' ? ['#define ACTOR', '#define HERO'] : mode ? ['#define ' + mode] : [],
    },
  )
  m.backFaceCulling = false
  m.setVector4('lighting', light)
  m.setVector4('omen', omen)
  m.setVector4('sourceLight', source)
  m.setVector4('nova', nova)
  m.setVector4('fireLight', fireLight)
  m.setVector4('sigil', sigil)
  m.metadata = { pass: mode, reflectionOrigin: null }
  if (mode === 'ACTOR') m.setFloat('localCapture', 0).setFloat('inReach', 0)
  bindDistrict(m, scene, mode)
  if (mode === 'ACTOR' || mode === 'HAND') m.setFloat('outfit', 0)
  if (mode === 'PROP' || mode === 'TOWN') m.setTexture('heroMap', packaging(scene))
  if (tex) m.setTexture('tex', tex)
  if (shade) m.setTexture('shade', shade)
  m.onBindObservable.add(() =>
    m.setVector3(
      'eye',
      m.metadata.reflectionOrigin ?? scene._forcedViewPosition ?? scene.activeCamera!.globalPosition,
    ),
  )
  return m
}
