import type { Game } from './game'
import { Geo, ShaderMaterial, V, Vector4, clamp, cos, sin, tau, rng, type Mesh } from './geo'

const ramp = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))

// A curved sheet closes into a tapered tube. The filter, filling and coal
// share its local frame so the hands can rotate the whole roll towards the eye.
const vertexSource = `
precision highp float;
attribute vec3 position,normal;
attribute vec4 color;
uniform mat4 worldViewProjection;
uniform vec4 phase;
varying vec3 N,P;
varying vec4 C;
void main(){
 vec3 p=position;
 C=color;N=normal;
 if(color.a<.5){
   float u=p.x,q=p.y;
   float t=phase.x;
   float a=q*mix(1.13,3.226,t);
   float crimp=.0009*sin(31.*q+u*5.)*sin(u*121.+q*9.);
   float radius=(.037+u*.021+crimp)/mix(.35,1.,t);
   float tip=smoothstep(.957,1.,u);
   radius*=1.-.085*tip;
   p=vec3(.62*u-.31,radius*(1.-cos(a))-(.037+u*.021),radius*sin(a));
   p.x+=tip*.003*sin(33.*q)+.001*sin(19.*q);
   N=vec3(-.03,-cos(a),sin(a));
 }else if(color.a>2.5){
   // Each strip carries its own release time in the fourth colour component.
   // Fall onto the sheet, bounce, then compact as the two edges meet.
   float seed=color.a-3.;
   float age=phase.z-(.30+.54*seed);
   float fall=clamp(age/.348,0.,1.);
   float bounce=sin(clamp((age-.348)*17.,0.,3.14159))*.013;
   float remain=1.-fall*fall;
   p.x+=remain*(.242-p.x*.59+.07*sin(171.*seed));
   p.y+=.46*remain+bounce;
   p.z+=remain*(.037*cos(93.*seed)+.048*sin(phase.z*11.+seed*21.));
   p.z*=mix(1.,.51,phase.x);
   p.y=mix(p.y,p.y*.52-.002,phase.x);
   if(age<0. || phase.x>.99)p=vec3(0.);
 }else if(color.a>1.5){
   p.yz*=smoothstep(.42,.91,phase.x);
 }
 P=p;
 gl_Position=worldViewProjection*vec4(p,1.);
}`
const fragmentSource = `
precision highp float;
uniform vec4 phase;
varying vec3 P,N;
varying vec4 C;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float grain(vec2 p){
 vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
}
void main(){
 vec2 uv=vec2(P.x,P.y+P.z*.53);
 float fibers=grain(uv*vec2(165.,640.))+.67*grain(uv*vec2(810.,1070.));
 float mottled=grain(uv*92.)*.42+grain(uv*35.)*.58;
 vec3 n=normalize(N);
 float diffuse=.57+.45*abs(dot(n,normalize(vec3(-.4,.86,-.65))));
 vec3 col=C.rgb*(.82+.13*fibers+.16*mottled)*diffuse;
 if(C.a<.5){
   float band=step(P.x,-.227);
   col=mix(col,col*vec3(.76,.54,.32),band);
   if(abs(P.x+.233)<.002||abs(P.x+.249)<.0008)col=vec3(.29,.16,.08);
   if(abs(P.x+.240)<.003)col=vec3(.94,.69,.27)*diffuse;
   col*=1.-.13*pow(.5+.5*sin(P.x*173.+P.y*26.+mottled*7.),13.);
 }
 col*=vec3(1.,.96,.89);
 float ash=phase.y*smoothstep(.253,.296,P.x+.021*mottled);
 float heat=phase.y*(.63+.2*sin(phase.z*32.)+.17*sin(phase.z*53.+fibers));
 vec3 coal=mix(vec3(.067,.043,.039),vec3(.45,.44,.43),.48*mottled+.19*fibers);
 float crack=smoothstep(.54,.77,.31*fibers+.67*mottled);
 float ring=1.-smoothstep(.0,.015,abs(P.x-.288+.012*mottled));
 col=mix(col,coal+vec3(1.95,.49,.038)*(crack+ring)*heat,ash);
 col+=vec3(.98,.31,.06)*smoothstep(.196,.294,P.x)*heat*.3;
 gl_FragColor=vec4(col,1.);
}`

function paper() {
  const model = new Geo()
  const across = 52,
    length = 72
  for (let i = 0; i <= length; i++) {
    for (let j = 0; j <= across; j++) {
      const k = model.pos.length / 3
      model.v([i / length, (2 * j) / across - 1, 0], [0, 1, 0], 'efdfbf')
      if (i && j) model.idx.push(k, k - 1, k - across - 1, k - across - 1, k - 1, k - across - 2)
    }
  }
  model.bone = 1
  model.rod('bc8854', [-0.318, 0, 0], [-0.228, 0, 0], 0.035, 0.038, 36)
  model.rod('533426', [-0.319, 0, 0], [-0.318, 0, 0], 0.026, 0.026, 32)
  model.bone = 2
  model.rod('4a3825', [0.278, 0, 0], [0.313, 0, 0], 0.053, 0.052, 36)
  const random = rng(2412)
  for (let i = 0; i < 128; i++) {
    const a = random() * tau,
      r = Math.sqrt(random()) * 0.049
    const size = 0.003 + random() * 0.006
    model.ball(
      i % 3 ? '774325' : '5c522a',
      0.311 + random() * 0.008,
      r * cos(a),
      r * sin(a),
      size,
      size,
      size,
      6,
      4,
    )
  }
  // Curled ribbons catch the light along their folded edges. All fibres
  // are part of the same mesh as the paper, filter and burning tip.
  const blend = ['936033', '6e361b', 'b47734', 'a95420', '593419', 'ab8048', '65421f', '77481f', 'bc8a45']
  for (let i = 0; i < 420; i++) {
    const seed = random()
    model.bone = 3 + seed
    const x = -0.204 + random() * 0.48,
      z = (random() - 0.5) * 0.117
    const y = -0.03 + 0.048 * (1 - Math.abs(z) * 11) * random() + 0.036 * Math.abs(z) * 12
    const w = 0.0012 + 0.0029 * random(),
      l = 0.008 + 0.021 * random(),
      a = random() * tau
    const col = blend[Math.floor(random() * blend.length)]
    for (let k = 0; k <= 5; k++) {
      const u = k / 5 - 0.5,
        dx = l * u,
        dz = sin(seed * 394 + u * 5) * w * 1.52
      const h = y + u * u * 0.014 + 0.0016 * cos(a + 11 * u)
      const j = model.pos.length / 3
      for (const s of [-1, 1]) {
        const v = dz + s * w * (1 - 0.82 * u * u)
        model.v(
          [x + dx * cos(a) - v * sin(a), h + s * w * 0.56, z + dx * sin(a) + v * cos(a)],
          [-0.41 * sin(a), 0.83, 0.41 * cos(a)],
          col,
        )
      }
      if (k) model.idx.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
  }
  return model
}

export class Rolling {
  active = false
  joints = 0
  readonly sheet: Mesh
  private phase = new Vector4()
  private puff = 0
  constructor(private g: Game) {
    const mat = new ShaderMaterial(
      'Seidenpapier und Glut',
      g.scene,
      { vertexSource, fragmentSource },
      {
        attributes: ['position', 'normal', 'color'],
        uniforms: ['worldViewProjection', 'phase'],
      },
    )
    mat.backFaceCulling = false
    mat.setVector4('phase', this.phase)
    this.sheet = paper().mesh(g.scene, 'Strandmischung', mat)
    this.sheet.renderingGroupId = 1
    this.sheet.alwaysSelectAsActiveMesh = true
    this.sheet.parent = g.camera
    this.sheet.setEnabled(false)
  }
  start() {
    this.active = true
    this.puff = 0
    this.sheet.setEnabled(true)
    const n = this.g.carried
    if (n) {
      n.mesh.parent = this.sheet
      n.mesh.renderingGroupId = 1
    }
    this.g.sound.foley('paper')
  }
  close() {
    if (!this.active) return
    this.active = false
    this.sheet.setEnabled(false)
    const n = this.g.carried
    if (n) {
      n.mesh.parent = null
      n.mesh.renderingGroupId = 0
    }
  }
  view(dt: number) {
    const g = this.g,
      t = g.smoke,
      c = g.camera,
      p = g.player
    c.position.set(p.x, p.y + 1.64, p.z)
    c.rotation.set(0.18 + 0.04 * sin(t * 2.7), g.yaw, 0)
    c.fov = 1.02
    g.at.mesh.layerMask = 0
    g.cam.handRig.update(true, 1)
    const curl = ramp((t - 1.18) / 0.87)
    const draw = ramp((t - 2.17) / 0.56)
    const out = ramp((t - 2.95) / 0.53)
    const hot = ramp((t - 2.02) / 0.28)
    const enter = 1 - ramp(t / 0.34)
    const pour = ramp((t - 0.18) / 0.21) * (1 - ramp((t - 0.87) / 0.31))
    if (t >= 0.33 && t - dt < 0.33) g.sound.foley('paper', 0.66)
    if (t >= 1.18 && t - dt < 1.18) g.sound.foley('paper', 1.42)
    if (t >= 2.04 && t - dt < 2.04) {
      g.sound.foley('ember', 1.8)
      g.sound.play('latch', 0.56, 1.61)
    }
    if (t >= 2.86 && t - dt < 2.86) g.sound.play('wave', 0.66, 0.76)
    this.phase.set(curl, hot, t, 0)
    const roll = this.sheet
    roll.position.set(
      0.071 * draw,
      -0.084 - 0.44 * enter + draw * 0.028 - out * 0.47,
      0.651 - 0.224 * draw + 0.045 * sin(t * 4.8),
    )
    roll.rotation.set(-0.49 + curl * 2.67, -0.12 - 1.025 * draw, 0.063 + 0.09 * sin(t * 5.32))
    const n = g.carried
    if (n) {
      const k = ramp((t - 0.08) / 0.35)
      const scale = 0.253 * (1 - 0.91 * curl)
      n.mesh.position.set(0.033 - 0.68 * scale, 0.012 + 0.022 * pour + 0.48 * (1 - k) - 0.014 * curl, 0)
      n.mesh.rotation.set(-0.14, Math.PI, Math.PI * 0.5 * k + 0.09 * sin(18 * t))
      n.mesh.scaling.setAll(scale)
      n.mesh.setEnabled(curl < 0.89)
      const beat = t * n.life.rhythm * 14 + n.id
      n.life.acting.set(0, 0, 1, (0.51 + 0.34 * sin(beat * 0.66)) * (1 - curl))
      n.pose.set(beat, 0.81 * (1 - curl), 1, -curl)
      n.motion.set(0.3, 0, 0.67 * sin(beat * 0.49), g.clock)
    }
    // Slide the right hand clear when the ember catches.
    for (const hand of g.cam.handRig.hands) {
      if (hand.hero !== g.character) continue
      const s = hand.s,
        release = s > 0 ? draw : 0
      const press = sin(curl * Math.PI)
      hand.base.position.set(
        s * (0.298 - press * 0.077 - draw * 0.147 + release * 0.23),
        roll.position.y - 0.076 - release * 0.28 + press * 0.041,
        roll.position.z - 0.134 - draw * 0.141,
      )
      hand.base.rotation.set(-0.45 + 0.11 * sin(t * 12), -s * (0.52 + press * 0.22), s * (0.88 + curl * 0.46))
      hand.knuckles.rotation.x = -0.67 - 0.48 * press
      if (s > 0) {
        hand.base.position.y += pour * (0.325 + 0.025 * sin(34 * t))
        hand.base.position.x -= pour * (0.067 + 0.034 * cos(t * 13))
        hand.base.rotation.z += pour * (1.36 + 0.13 * sin(34 * t))
        hand.knuckles.rotation.x += pour * 0.46
      }
    }
    if (hot > 0 && out < 0.55) {
      const tip = V.TransformCoordinates(new V(0.318, 0, 0), roll.computeWorldMatrix(true))
      this.puff -= dt
      if (this.puff < 0) {
        this.puff = 0.042
        g.fx.smoke(tip.x, tip.y, tip.z, 0.088)
        if (t < 2.39) g.fx.burst(tip.x, tip.y, tip.z, 3)
      }
    }
    if (t > 2.95 && t < 3.44) {
      const a = (t - 2.95) * 2
      const right: [number, number, number] = [cos(g.yaw), 0, -sin(g.yaw)]
      const r = 0.145 + a * 0.53,
        d = 0.46 + a * 1.79
      g.fx.quad(
        p.x + sin(g.yaw) * d,
        p.y + 1.49 + a * 0.29,
        p.z + cos(g.yaw) * d,
        [right[0] * r, 0, right[2] * r],
        [0, r, 0],
        [0.88, 0.95, 0.82],
        1 - a * a,
        7,
        a,
        0.47,
      )
    }
  }
}
