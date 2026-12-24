import { Scene, Geo, ShaderMaterial, type P, sin, cos, tau, clamp, Mesh } from './geo'
import { specialSurfaces } from './specialArt'
import { ribbons, wetSurface } from './fxMaterial'
import { light } from './lighting'
type Particle = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  age: number
  life: number
  r: number
  c: P
  a: number
  style: number
  spin: number
}
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
]
// Shared by particles and ground decals. 26, 27 and 28 are reserved
// by ribbons in fxMaterial for briars, shoe prints and wall runoff.
export const chip = { glass: 29, paper: 30, grit: 31, scuff: 32 } as const
const pool = 4352
const dark: P = [0.066, 0.045, 0.049],
  mint: P = [0.56, 1, 0.2],
  amber: P = [1, 0.72, 0.098]
const shader = `
precision highp float;
varying vec2 U;varying vec4 C;varying vec3 fx,worldPos;
uniform vec3 eye;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vapor(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 float d=dot(U,U);
 vec2 p=abs(U);
 float a=1.-smoothstep(.01,1.,d);
 vec3 c=C.rgb;
 if(fx.x>38.5){
   vec2 st=U*7.7+fx.z;
   float fuel=.58*vapor(st)+.27*vapor(st*2.7)+.15*vapor(st*6.2);
   float coal=smoothstep(.33,.66,fuel-.33*d-.21*fx.y);
   c=mix(vec3(.096,.027,.014),vec3(1.,.192,.026),coal)+vec3(.69,.66,.097)*coal*coal;
   a=(1.-smoothstep(.15,.92,d+.22*fuel))*(.45+.53*fuel);
 }else if(fx.x>37.5){
   // Fold five facets around the vertical axis of the Christmas star.
   float sector=abs(mod(atan(U.x,U.y+.00001)+.6283185,1.256637)-.6283185);
   float edge=length(U)*(cos(sector)+2.52*sin(sector));
   float enamel=1.-smoothstep(.76,1.,edge);
   a=max(enamel,.43*exp(-3.2*d));
   c+=vec3(.39,.34,.31)*(.4+.6*U.y+.71*enamel)*(1.-smoothstep(.21,.89,edge));
 }else ${specialSurfaces} if(fx.x>32.5){
   // Continuous coordinates across the entire breaking lip, even on low detail.
   vec2 st=vec2(19.*fx.z,U.y*2.7-fx.y*4.8);
   float roll=vapor(st)*.58+vapor(st*2.7+fx.y*3.)*.28+vapor(st*6.2)*.14;
   float foam=smoothstep(.55,.89,U.y+roll*.71-.24);
   float lace=1.-smoothstep(.012,.091,abs(roll-.59));
   c=mix(c*vec3(.39,.41,.69),c*1.14,roll*1.4);
   c=mix(c,vec3(.88,1.08,1.16),min(1.,foam+lace*.25));
   a=(.57+foam*.43+lace*.14)*smoothstep(-1.,-.66,U.y)*(1.-smoothstep(.72,1.02,U.y+.34*(roll-.5)));
   a*=smoothstep(0.,.11,min(fx.z,1.-fx.z));
 }else if(fx.x>${chip.scuff}.0-.5){
   // A shallow pressure trough. Break up both the centre and the lip.
   float soil=vapor(7.*U+fx.z);
   float rim=d+.39*(soil-.5);
   a=(1.-smoothstep(.48,.91,rim))*(.36+.56*soil);
   c+=vec3(.497,.492,.451)*smoothstep(.33,.628,rim)*(.71-.32*U.y);
 }else if(fx.x>${chip.grit}.0-.5){
   float chipEdge=max(.79*p.x+.47*p.y,p.y-.17*U.x);
   a=1.-smoothstep(.49,.81,chipEdge);
   c*=.81+.24*U.y+.21*step(.14,U.x+.31*U.y);
 }else if(fx.x>${chip.glass}.0-.5){
   float flicker=sin(fx.z+fx.y*22.);
   if(fx.x<${chip.paper}.0-.5){
     float edge=max(p.x-.84,p.y*.98+.32*U.x-.32);
     a=(1.-smoothstep(-.06,.02,edge))*.85;
     c+=vec3(.73,.92,1.)*(.46*smoothstep(-.15,-.04,edge)+.69*pow(abs(flicker),9.));
   }else{
     float edge=max(p.x-.75,p.y-.15-.23*abs(flicker));
     a=1.-smoothstep(-.081,.02,edge);
     c*=.77+.34*flicker+.15*sign(U.y);
   }
 }else if(fx.x>.5 && fx.x<1.5){
   vec2 q=U*2.7+vec2(fx.z,-fx.y*1.52);
   float b=vapor(q)*.61+vapor(q*2.3)*.28+vapor(q*4.77)*.11;
   a*=smoothstep(.19,.62,b+.26-.42*d);
   c*=.886+b*.24+U.y*.071;
 }else if(fx.x>1.5 && fx.x<2.5){
   // A narrow burning centre and soft outer glow. The long axis is
   // aligned to the projected particle velocity below.
   float ember=dot(U*vec2(1.,2.83),U*vec2(1.,2.83));
   float core=exp(-ember*4.32);
   a=(core+.39*exp(-ember*.757)+.091*exp(-d*2.7))*(1.-smoothstep(.52,1.,d));
   c=mix(c,vec3(1.,.954,.726),core*.83);
   c+=.216*core;
 }else if(fx.x>2.5 && fx.x<3.5){
   // A tapered sliver with a folded midrib and irregular margin.
   float fold=abs(U.y+.113*sin(U.x*3.1));
   float width=(1.-U.x*U.x)*(.292+.061*sin(U.x*32.+fx.z));
   a=(1.-smoothstep(width-.092,width+.011,fold))*(1.-smoothstep(.78,.97,p.x));
   c*=.81+.22*sign(U.y+.113*sin(U.x*3.1))+.091*sin(fx.z+fx.y*14.);
   c+=vec3(.16,.126,.069)*(1.-smoothstep(.01,.067,fold));
 }else if(fx.x>3.5 && fx.x<4.5){
   a=(1.-smoothstep(.002,.93,U.y*U.y))*smoothstep(-1.,-.74,U.x)*(1.-smoothstep(.62,1.,U.x));
   c+=.25*(1.-abs(U.y));
 }else if(fx.x>4.5 && fx.x<5.5){
   float dist=length(U);
   a=(.039/(dist*dist+.04)-.035)*(1.-smoothstep(.87,1.,dist));
   c=1.28*c+.195*a;
 }else ${ribbons}
 }else if(fx.x>20.5){
   // A cooling scorch with thin fractures radiating from the impact.
   float radius=length(U);
   float fuel=vapor(U*4.3+fx.z)*.62+vapor(U*16.+fx.z)*.38;
   float edge=radius+fuel*.39;
   float heat=exp(-.84*fx.y);
   float angle=atan(U.y,U.x);
   float fissure=abs(sin(angle*6.+vapor(U*8.6+fx.z)*3.1));
   float lava=exp(-fissure*19.)*smoothstep(.09,.28,radius)+.83*exp(-abs(edge-.781)*25.);
   a=(1.-smoothstep(.701,1.095,edge))*(.49+.44*fuel);
   c=vec3(.113,.064,.071)*(.49+.76*fuel)+c*heat*(lava*2.53+.207);
 }else if(fx.x>16.5){
   // Rising fuel breaks into separate tongues. The base rolls off
   // radially so the bottom of a floating flame never reveals the quad.
   float h=U.y*.5+.5;
   vec2 q=vec2(U.x*1.52,U.y*1.24)+vec2(fx.z,-fx.y*3.1);
   float twist=vapor(q*1.7);
   q.x+=.66*twist+.11*sin(q.y*4.+fx.z);
   float fuel=.58*vapor(q*2.7)+.29*vapor(q*5.7)+.13*vapor(q*12.);
   float shape=length(vec2(U.x+.44*(twist-.5),U.y+.18));
   float heat=.68*fuel-.66*shape+.39-.36*h;
   float lick=smoothstep(.03,.38,heat);
   a=lick*(1.-smoothstep(.59,.99,d))*(.62+.38*fuel);
   c=mix(c*vec3(.78,.28,.18),c*1.14+vec3(.16,.29,.12),smoothstep(.07,.53,heat));
   c+=vec3(.08,.31,.25)*smoothstep(.47,.69,heat);
 }else if(fx.x>14.5){
   float strip=abs(U.y+.16*sin(U.x*3.14159));
   float line=exp(-strip*11.);
   float fall=1.-smoothstep(.774,1.,p.x);
   c=mix(c*1.25,vec3(1.,.94,.76),line*.94);
   a=(line+.4*exp(-strip*3.41))*fall;
 }else if(fx.x>13.5){
   float radius=length(U);
   c=mix(c,vec3(.11,.048,.095),smoothstep(.48,.71,radius));
   a=1.-smoothstep(.73,1.,radius);
 }else if(fx.x>12.5){
   // Expanding sigil with two rings of runes and a sweeping inner flare.
   float r=length(U),angle=atan(U.y,U.x);
   float star=abs(r-(.43+.14*cos(angle*6.)));
   float sigil=min(min(abs(r-.855),abs(r-.976)),min(star,abs(r-.597)));
   vec2 rune=vec2(fract(angle*4.77465+.5)-.5,(r-.731)*7.);
   float stroke=min(abs(rune.x),abs(abs(rune.x*1.49)+abs(rune.y)-.35));
   float ink=1.-smoothstep(.0,.015,sigil);
   ink+=step(abs(rune.y),.37)*(1.-smoothstep(.015,.056,stroke));
   float rays=sin(angle*39.+fx.y*9.+vapor(U*18.)*6.);
   a=clamp(ink+.079/(.032+sigil*6.)+.29*(1.-r)+.083*rays,0.,1.)*(1.-smoothstep(.979,1.,r));
   c+=vec3(.39,.23,.038)*ink;
 }else if(fx.x>10.5 && fx.x<11.5){
   vec2 smear=vec2((U.x+.082*U.y*U.y)*(1.12-.285*U.y),U.y+.052);
   float edge=length(smear)+.081*(vapor(U*3.1+fx.z)-.5);
   a=1.-smoothstep(.76,.97,edge);
   c=c*(1.15-.65*edge)+vec3(.376,.204,.188)*exp(-42.*dot(U+vec2(.31,-.34),U+vec2(.31,-.34)));
 }else if(fx.x>9.5){
${wetSurface}
 }else if(fx.x>8.5){
   a=1.-smoothstep(.85,1.,max(p.x,p.y));
   c+=.17*U.x;
 }else if(fx.x>7.5){
   float dist=length(U);
   float rim=abs(dist-.82)*max(.8,fx.y);
   a=(1.-smoothstep(.007,.039,rim))+.36*(1.-smoothstep(.016,.194,rim));
   c+=.265*a;
 }else if(fx.x>6.5){
   float mist=vapor(U*4.9+fx.z+fx.y*1.38)*.7+vapor(U*10.+fx.y*2.73)*.3;
   float drift=max(0.,fx.y-.19);
   float r=length(U)+.21*(mist-.45);
   float band=abs(r-.717);
   float body=1.-smoothstep(.029,.121+.115*drift,band);
   a=body*(.57+.66*mist)*(1.-.33*fx.y);
   c=mix(c,vec3(1.,1.,.98),.82*body);
 }else if(fx.x>5.5){
   float r=length(U);
   float cloud=vapor(U*5.7+fx.z+fx.y*2.)*.641+vapor(U*12.3-fx.y*3.1)*.359;
   float line=abs(r-.566+.28*(cloud-.5));
   a=(1.-smoothstep(.063,.359,line))*smoothstep(.203,.74,cloud)*.55;
 }
 if(fx.x>21.5 || (fx.x>10.5 && fx.x<11.5)){
   float nearPlane=distance(eye,worldPos);
   a*=smoothstep(.17,fx.x>24.5?.92:.52,nearPlane);
 }
 gl_FragColor=vec4(c,C.a*a);
}`
export class FX {
  particles: Particle[] = []
  mesh: Mesh
  count = 0
  data = new Float32Array(pool * 12)
  colors = new Float32Array(pool * 16)
  attr = new Float32Array(pool * 12)
  motionScale = 1
  time = 0
  constructor(scene: Scene) {
    const m = new ShaderMaterial(
      'Rauch, Wirbel & Glut',
      scene,
      {
        vertexSource: `
    precision highp float;
    attribute vec3 position,normal;attribute vec4 color;attribute vec2 uv;uniform mat4 viewProjection;
    varying vec2 U;varying vec4 C;varying vec3 fx,worldPos;
    void main(){gl_Position=viewProjection*vec4(position,1.);U=uv;C=color;fx=normal;worldPos=position;}`,
        fragmentSource: shader,
      },
      {
        attributes: ['position', 'normal', 'color', 'uv'],
        uniforms: ['viewProjection', 'eye'],
        needAlphaBlending: true,
      },
    )
    m.setVector3('eye', scene.activeCamera!.position)
    m.backFaceCulling = false
    m.disableDepthWrite = true
    const g = new Geo()
    for (let j = 0; j < pool; j++)
      g.face(
        'ffffff',
        [
          [0, 0, 0],
          [1, 0, 0],
          [1, 1, 0],
          [0, 1, 0],
        ],
        [0, 0, 1],
        [-1, -1, 1, -1, 1, 1, -1, 1],
      )
    this.mesh = g.mesh(scene, 'Effekte', m)
    this.mesh.alwaysSelectAsActiveMesh = true
    this.mesh.setVerticesData('position', this.data, true)
    this.mesh.setVerticesData('normal', this.attr, true)
    this.mesh.setVerticesData('color', this.colors, true)
  }
  quad(x: number, y: number, z: number, X: P, Y: P, c: P, a: number, style = 0, age = 0, seed = 0) {
    if (this.count >= pool || a < 0.006) return
    for (let j = 0; j < 4; j++) {
      let k = this.count * 4 + j,
        [s, t] = corners[j]
      this.data[k * 3] = x + s * X[0] + t * Y[0]
      this.data[k * 3 + 1] = y + s * X[1] + t * Y[1]
      this.data[k * 3 + 2] = z + s * X[2] + t * Y[2]
      this.colors[k * 4] = c[0]
      this.colors[k * 4 + 1] = c[1]
      this.colors[k * 4 + 2] = c[2]
      this.colors[k * 4 + 3] = a
      this.attr[k * 3] = style
      this.attr[k * 3 + 1] = age
      this.attr[k * 3 + 2] = seed
    }
    this.count++
  }
  // Share each pair of edges exactly, including depth and UVs. This avoids
  // gaps and the bright seams produced by overlapping individual sprites.
  strip(a: P, b: P, x: P, y: P, start: number, end: number, c: P, opacity: number, style: number, age: number) {
    if (this.count >= pool || opacity < 0.006) return
    for (let i = 0; i < 4; i++) {
      const k = this.count * 4 + i,
        atEnd = i === 1 || i === 2,
        side = i < 2 ? -1 : 1
      const center = atEnd ? b : a,
        span = atEnd ? y : x
      for (let j = 0; j < 3; j++) {
        this.data[k * 3 + j] = center[j] + span[j] * side
        this.colors[k * 4 + j] = c[j]
      }
      this.colors[k * 4 + 3] = opacity
      this.attr[k * 3] = style
      this.attr[k * 3 + 1] = age
      this.attr[k * 3 + 2] = atEnd ? end : start
    }
    this.count++
  }
  // A soft ellipse aligned with the actual sole fades as the foot rises.
  // Quads share the particle buffer and do not add a per-character draw.
  sole(
    x: number,
    z: number,
    yaw: number,
    side: number,
    forward: number,
    w: number,
    d: number,
    height: number,
    strength: number,
    turn = 0,
  ) {
    const opacity = strength * clamp(1 - height / d) ** 2
    if (opacity < 0.009) return
    x += cos(yaw) * side + sin(yaw) * forward
    z += cos(yaw) * forward - sin(yaw) * side
    const a = sin(yaw + turn),
      b = cos(yaw + turn)
    this.quad(x, 0.012, z, [w * b, 0, -w * a], [d * a, 0, d * b], dark, opacity)
  }
  shadow(x: number, z: number, k: number, y = 0) {
    if (light.z < 1.5)
      this.quad(
        x + 0.39 * k,
        0.017,
        z - 0.25 * k,
        [0.81 * k, 0, -0.52 * k],
        [0.143 * k, 0, 0.224 * k],
        dark,
        0.26,
      )
    this.quad(x, 0.021, z, [0.46 * k, 0, 0], [0, 0, 0.373 * k], dark, 0.391 / (1 + y * 4))
  }
  spawn(
    style: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    r: number,
    c: P,
    life: number,
    a = 1,
  ) {
    if (this.particles.length >= pool * 0.5) return
    this.particles.push({ x, y, z, vx, vy, vz, r, c, life, age: 0, a, style, spin: Math.random() * 10 - 5 })
  }
  smoke(x: number, y: number, z: number, r = 0.25, green = false) {
    const a = Math.random() * tau
    this.spawn(
      light.z === 1 ? 0 : 1,
      x,
      y,
      z,
      0.097 + sin(a) * r * 0.48,
      0.37 + r * Math.random() * 1.7,
      cos(a) * r * 0.38,
      r,
      green ? [0.827, 0.874, 0.823] : [0.872, 0.856, 0.824],
      1 + Math.random() * 0.86,
      0.657,
    )
    if (!green && r < 0.28 && Math.random() < 0.58)
      this.spawn(2, x, y, z, 0.17 * sin(a), 0.58, 0.17 * cos(a), 0.03, amber, 0.63)
  }
  burst(x: number, y: number, z: number, n = 16, leaf = false) {
    const scale = light.z < 1.5 ? 0.6 : 1
    for (let i = 0; i < n * scale; i++) {
      let a = Math.random() * tau,
        r = Math.random() * 2.68
      this.spawn(
        leaf && i % 3 === 0 ? 3 : 2,
        x,
        y,
        z,
        cos(a) * r,
        Math.random() * 3.24,
        sin(a) * r,
        (leaf && i % 3 === 0 ? 0.077 : 0.027) + Math.random() * 0.038,
        leaf ? (i % 2 ? [0.591, 0.744, 0.201] : [0.875, 0.76, 0.262]) : i % 2 ? amber : [1, 0.367, 0.115],
        0.296 + Math.random() * 0.392,
      )
    }
    if (n >= 8) {
      this.spawn(
        6,
        x,
        y,
        z,
        0,
        0.92,
        0,
        0.679,
        leaf ? [0.788, 0.839, 0.487] : [0.963, 0.781, 0.598],
        0.294,
        0.763,
      )
      this.spawn(5, x, y, z, 0, 0.85, 0, 0.557, leaf ? [0.885, 0.943, 0.361] : [1, 0.551, 0.181], 0.183, 0.826)
    }
  }
  impactWave(radius: number, load: boolean, origin: { x: number; z: number }) {
    // Concentric rings trace the radius used by the physics front. They are
    // drawn in world space so the hero and the street furniture occlude them.
    if (radius > 0.06 && radius < 8.5) {
      const f = 0.62 * clamp((8.5 - radius) * 0.41) * clamp((radius - 1.42) * 1.6)
      for (let j = 0; j < 2; j++) {
        const r = (radius - j * 0.39) / 0.82
        if (r <= 0) continue
        this.quad(
          origin.x,
          0.067,
          origin.z,
          [r, 0, 0],
          [0, 0, r],
          j ? mint : [0.59, 1, 0.91],
          (j ? 0.41 : 0.93) * f,
          8,
          radius,
        )
      }
      for (let j = 0; j < 42; j++) {
        const a = 2.4 * j + radius * 0.061,
          t = 0.5 + 0.5 * sin(radius * 0.714 + j * 2)
        const r = radius - t * 0.86,
          b = 0.057 + 0.06 * t
        this.quad(
          origin.x + r * cos(a),
          0.111 + t * 0.47,
          origin.z + r * sin(a),
          [b * cos(a), 0, b * sin(a)],
          [0, b * 1.6, 0],
          j % 4 ? mint : amber,
          f * 0.86,
          2,
        )
      }
    } else if (load) {
      const r = 3.92 / 0.82
      // A steady outline marks the distance for depositing a guest.
      this.quad(0, 0.041, 3, [r, 0, 0], [0, 0, r], mint, 0.47, 8, 2)
    }
  }
  render(dt: number, yaw: number) {
    this.time += dt
    const u = cos(yaw),
      w = -sin(yaw)
    for (let j = this.particles.length - 1; j >= 0; j--) {
      const p = this.particles[j]
      p.age += dt
      if (p.age >= p.life) {
        this.particles.splice(j, 1)
        continue
      }
      const t = p.age / p.life
      {
        if (p.style === 2 || p.style === 3 || p.style >= chip.glass) {
          p.vy -= 8.7 * dt
          if (p.y < 0.032 && p.vy < 0) {
            p.y = 0.032
            p.vy *= p.style === chip.grit ? -0.145 : -0.27
          }
        }
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt
      }
      const r =
        p.r *
        (p.style <= 1 || p.style === 25 ? 0.37 + t * 1.77 : p.style === 6 ? 0.26 + t * 0.99 : 1 - t * 0.37)
      const angle = p.style === 2 ? Math.atan2(p.vy, p.vx * u + p.vz * w) : p.spin * (0.31 + t * 0.75),
        b = r * cos(angle),
        a = r * sin(angle)
      const alpha = p.a * (1 - t)
      this.quad(p.x, p.y, p.z, [u * b, a, w * b], [-u * a, b, -w * a], p.c, alpha, p.style, t, p.spin)
    }
    // Keep a single buffer allocation even during a crowd hit.
    // The unused indices would otherwise draw thousands of empty quads.
    this.mesh.subMeshes[0].indexCount = this.count * 6
    if (this.count) {
      // The mesh keeps its full allocation and the CPU copies for context
      // restoration. Upload just the live prefix of each stream.
      const engine = this.mesh.getScene().getEngine()
      const bytes = this.count * 4 * Float32Array.BYTES_PER_ELEMENT
      engine.updateDynamicVertexBuffer(
        this.mesh.getVertexBuffer('position')!.getBuffer()!,
        this.data,
        0,
        bytes * 3,
      )
      engine.updateDynamicVertexBuffer(
        this.mesh.getVertexBuffer('color')!.getBuffer()!,
        this.colors,
        0,
        bytes * 4,
      )
      engine.updateDynamicVertexBuffer(
        this.mesh.getVertexBuffer('normal')!.getBuffer()!,
        this.attr,
        0,
        bytes * 3,
      )
    }
    this.count = 0
  }
}
