import { Scene, Geo, ShaderMaterial, type P, sin, cos, tau, clamp, Mesh } from './geo'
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
const pool = 1650
const dark: P = [0.066, 0.045, 0.049],
  mint: P = [0.56, 1, 0.2],
  lime: P = [0.87, 1, 0.21],
  amber: P = [1, 0.72, 0.098]
const shader = `
precision highp float;
varying vec2 U;varying vec4 C;varying vec3 fx;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vapor(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 float d=dot(U,U);
 vec2 p=abs(U);
 float a=1.-smoothstep(.01,1.,d);
 vec3 c=C.rgb;
 if(fx.x>.5 && fx.x<1.5){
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
   vec2 smear=vec2(U.x*(1.37-.58*U.y),U.y+.08);
   float edge=length(smear)+.23*(vapor(U*3.1+fx.z)-.5);
   a=1.-smoothstep(.76,.97,edge);
   c=c*(1.15-.65*edge)+vec3(.47,.27,.25)*exp(-25.*dot(U+vec2(.31,-.34),U+vec2(.31,-.34)));
 }else if(fx.x>9.5){
   // Directional spray, separate beads and a wet rim which darkens as it sets.
   vec2 q=U+vec2(0.,-.075);
   float r=length(q);
   float angle=atan(q.y,q.x);
   float streak=pow(vapor(vec2(angle*14.,fx.z)),3.);
   float tide=.51+.29*(vapor(U*5.2+fx.z)-.5)+.086*vapor(U*19.+fx.z)+.31*streak;
   float pool=r-tide;
   vec2 cell=q*14.;
   float bead=length(fract(cell)-.5)-.28*pow(hash(floor(cell)+fx.z),5.);
   float spots=(1.-smoothstep(-.03,.024,bead))*step(.74,hash(floor(cell)+fx.z));
   a=max(1.-smoothstep(-.007,.014,pool),spots)*(1.-smoothstep(.87,.99,r));
   if(fx.x>11.5){
     float f=hash(vec2(floor(U.x*32.),fx.z));
     float drips=abs(fract(U.x*32.)-.5);
     float reach=.37+(.22+.39*f)*(1.-exp(-fx.y*(.69+.66*f)));
     a=max(a,(1.-smoothstep(.015,.108,drips))*step(.63,f)*step(-reach,U.y)*step(U.y,-.19)*step(abs(U.x),.43));
   }
   float wet=exp(-.067*fx.y);
   float ridges=vapor(q*43.+fx.z)*.46+vapor(q*106.)*.26+vapor(q*10.+fx.z)*.28;
   c*=.39+.38*ridges+.23*wet+.25*smoothstep(-.06,.02,pool);
   c+=vec3(.31,.23,.21)*wet*smoothstep(.71,.86,ridges);
   c+=vec3(.38,.22,.21)*wet*(1.-smoothstep(.0,.015,abs(pool+.019)))*smoothstep(.27,.75,vapor(24.*q));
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
 gl_FragColor=vec4(c,C.a*a);
}`
export class FX {
  particles: Particle[] = []
  mesh: Mesh
  count = 0
  data = new Float32Array(pool * 12)
  colors = new Float32Array(pool * 16)
  attr = new Float32Array(pool * 12)
  anchor: P = [0, 0, 0]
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
    varying vec2 U;varying vec4 C;varying vec3 fx;
    void main(){gl_Position=viewProjection*vec4(position,1.);U=uv;C=color;fx=normal;}`,
        fragmentSource: shader,
      },
      {
        attributes: ['position', 'normal', 'color', 'uv'],
        uniforms: ['viewProjection'],
        needAlphaBlending: true,
      },
    )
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
    if (light.z < 1.5 || light.x > 0.01)
      this.quad(
        x + 0.39 * k,
        0.017,
        z - 0.25 * k,
        [0.81 * k, 0, -0.52 * k],
        [0.143 * k, 0, 0.224 * k],
        dark,
        light.x > 0.01 ? 0.16 : 0.26,
      )
    this.quad(x, 0.021, z, [0.456 * k, 0, 0], [0, 0, 0.315 * k], dark, 0.359 / (1 + y * 4))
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
    if (this.particles.length >= pool * 0.77) return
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
  skill(x: number, y: number, z: number, leaf: boolean, yaw: number) {
    this.anchor = [x, y, z]
    const n = light.z > 1.5 ? 54 : 24
    if (leaf) {
      for (let i = 0; i < n; i++)
        this.spawn(
          7,
          x,
          y,
          z,
          Math.random() * tau,
          0.16 + Math.random() * 1.8,
          1.4 + Math.random() * 4.43,
          0.063 + Math.random() * 0.08,
          i % 4 ? [0.63, 0.784, 0.231] : [0.898, 0.839, 0.357],
          0.65 + Math.random() * 0.58,
        )
    } else {
      for (let i = 0; i < n * 0.64; i++) {
        const a = 2.2 * (Math.random() - 0.5) + yaw
        this.spawn(
          2,
          x,
          y + Math.random(),
          z,
          -sin(a) * 3,
          1 + Math.random() * 2,
          -cos(a) * 3,
          0.073,
          i % 2 ? amber : [1, 0.34, 0.15],
          0.3 + Math.random() * 0.26,
        )
      }
    }
  }
  follow(x: number, y: number, z: number, yaw: number, dash: number, vortex: number, dt: number) {
    this.anchor = [x, y, z]
    if (vortex > 0) {
      const strength = clamp(vortex * 3) * clamp((1.17 - vortex) * 8)
      const steps = light.z > 1 ? 26 : 14
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < steps; i++) {
          const f = i / steps,
            t = this.time * 6.28 + f * 4.9 + j * 2.0944
          const radius = 1.11 + f * 2.88
          const a = ((0.691 * tau) / steps) * radius
          this.quad(
            x + radius * sin(t),
            y + 0.24 + 1.48 * f,
            z + radius * cos(t),
            [a * cos(t) + 0.064 * sin(t), 0.042, -a * sin(t) + 0.064 * cos(t)],
            [0, 0.063, 0],
            j === 1 ? lime : mint,
            (1 - f) * 0.463 * strength,
            4,
          )
        }
    }
    if (dash > 0) {
      const emit = Math.random() < Math.min(1, dt * 61)
      for (let j of [-1, 1]) {
        let u = x + cos(yaw) * j * 0.32,
          w = z - sin(yaw) * j * 0.32
        if (emit)
          this.spawn(
            1,
            u,
            y + 0.21,
            w,
            -sin(yaw) * 1.61,
            0.62 + Math.random(),
            -cos(yaw) * 1.61,
            0.51,
            Math.random() > 0.5 ? amber : [1, 0.263, 0.077],
            0.43,
            0.79,
          )
        if (emit)
          this.spawn(
            2,
            u,
            y + 0.31,
            w,
            -sin(yaw) * 4 + j * 1.1,
            1.42 + Math.random(),
            -cos(yaw) * 4,
            0.088,
            amber,
            0.43,
          )
        this.quad(
          u - sin(yaw),
          y + 0.28,
          w - cos(yaw),
          [1.45 * sin(yaw), -0.17, 1.45 * cos(yaw)],
          [0, 0.23, 0],
          [1, 0.475, 0.052],
          0.93,
          4,
        )
      }
    }
  }
  impactWave(radius: number, load: boolean, time: number, origin: { x: number; z: number }) {
    // Concentric rings trace the radius used by the physics front. They are
    // drawn in world space so the hero and the street furniture occlude them.
    if (radius > 0.06 && radius < 8.5) {
      const f = clamp((8.5 - radius) * 0.41) * clamp((radius - 1.42) * 1.6)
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
      const pulse = sin(time * 5)
      this.quad(0, 0.041, 3, [r, 0, 0], [0, 0, r], mint, 0.66 + 0.226 * pulse, 8, 2)
      // Small lights move inwards at the four compass points.
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8,
          u = cos(a),
          v = sin(a)
        for (let j = 0; j < 3; j++) {
          const t = (0.97 * time + j * 0.21) % 1,
            d = 4.37 - 0.87 * t
          this.quad(
            u * d,
            0.087,
            v * d,
            [v * 0.108, 0, -u * 0.108],
            [u * 0.091, 0, v * 0.091],
            lime,
            0.93 * sin(t * 3.1416),
            3,
          )
        }
      }
    }
  }
  render(dt: number, yaw: number) {
    this.time += dt
    const u = cos(yaw),
      w = -sin(yaw)
    const [x, y, z] = this.anchor
    if (light.x > 0 && light.z > 1.5) {
      for (const s of [-1, 1]) {
        for (const [a, b] of [
          [4.61, -15.4],
          [4.61, -0.28],
          [4.61, 11.45],
          [13.63, -10.7],
          [13.63, -0.83],
          [13.63, 6.73],
          [13.63, 12.26],
        ]) {
          this.quad(a * s, 3.83, b, [u * 1.22, 0, w * 1.22], [0, 1.22, 0], [1, 0.595, 0.241], 0.32 * light.x, 5)
        }
      }
    }
    for (let j = this.particles.length - 1; j >= 0; j--) {
      const p = this.particles[j]
      p.age += dt
      if (p.age >= p.life) {
        this.particles.splice(j, 1)
        continue
      }
      const t = p.age / p.life
      if (p.style === 7) {
        const ang = p.vx + 8.81 * t,
          rad = 0.47 + p.vz * (1 - t * t)
        p.x = x + sin(ang) * rad
        p.z = z + cos(ang) * rad
        p.y = y + p.vy + 0.15 * sin(t * 9) + 0.37 * t
      } else {
        if (p.style === 2 || p.style === 3) {
          p.vy -= 8.7 * dt
          if (p.y < 0.032 && p.vy < 0) {
            p.y = 0.032
            p.vy *= -0.27
          }
        }
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt
      }
      const r = p.r * (p.style <= 1 ? 0.37 + t * 1.77 : p.style === 6 ? 0.26 + t * 0.99 : 1 - t * 0.37)
      const angle = p.style === 2 ? Math.atan2(p.vy, p.vx * u + p.vz * w) : p.spin * (0.31 + t * 0.75),
        b = r * cos(angle),
        a = r * sin(angle)
      const alpha = p.a * (1 - t) * (p.style === 7 ? clamp(t * 10) : 1)
      this.quad(
        p.x,
        p.y,
        p.z,
        [u * b, a, w * b],
        [-u * a, b, -w * a],
        p.c,
        alpha,
        p.style === 7 ? 3 : p.style,
        t,
        p.spin,
      )
    }
    this.data.fill(0, this.count * 12)
    this.mesh.updateVerticesData('position', this.data)
    this.mesh.updateVerticesData('color', this.colors)
    this.mesh.updateVerticesData('normal', this.attr)
    this.count = 0
  }
}
