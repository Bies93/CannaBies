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
varying vec2 paperUV;
varying vec4 C;
void main(){
 vec3 p=position;
 C=color;N=normal;paperUV=p.xy;
 if(color.a<.5){
   float u=p.x,q=p.y;
   float t=phase.x;
   // The far edge tucks under the near one before the glued edge closes.
   float tuck=sin(t*3.14159);
   float a=q*mix(1.09,3.37,t)+.27*tuck*q*q;
   float crimp=.0016*sin(27.*q+u*6.)*sin(u*77.+q*7.)+.00064*cos(q*48.-u*18.);
   float core=.027+.021*u;
   float radius=(core+crimp)/mix(.306,1.,t);
   radius+=.0018*smoothstep(.864,1.,q)*t;
   float tip=smoothstep(.94,1.,u);
   radius*=1.-.086*tip+.044*tip*sin(q*30.);
   p=vec3(.62*u-.31,radius*(1.-cos(a))-core,radius*sin(a));
   p.x+=tip*.005*sin(33.*q)+.0006*sin(19.*q);
   N=vec3(-.03,-cos(a),sin(a));
 }else if(color.a>2.5){
   // Each strip carries its own release time in the fourth colour component.
   // Fall onto the sheet, bounce, then compact as the two edges meet.
   float seed=color.a-3.;
   float age=phase.z-(.19+.735*seed);
   float fall=clamp(age/.29,0.,1.);
   float bounce=sin(clamp((age-.29)*22.,0.,3.14159))*.012;
   float remain=1.-fall*fall;
   // Fan out from a pinch in the palm. Early strands form a loose bed.
   p.x+=remain*(.181-.31*seed-p.x*.82+.018*sin(171.*seed));
   p.y+=.232*remain+bounce;
   p.z+=remain*(.025*cos(93.*seed)-.059);
   p.z*=mix(1.,.51,phase.x);
   p.y=mix(p.y,p.y*.46-.004,phase.x);
   if(age<0. || phase.x>.963)p=vec3(0.);
 }else if(color.a>1.5){
   p.yz*=smoothstep(.42,.91,phase.x);
 }
 // Consume the wrapper from the glowing end towards the roach.
 float front=.31-phase.w*.49;
 if(color.a<.5)p.x=min(p.x,front+.003*sin(position.y*34.));
 else if(color.a>1.5 && color.a<2.5){
    p.x-=phase.w*.49;
    p.yz*=.826-.29*phase.w;
 }
 P=p;
 gl_Position=worldViewProjection*vec4(p,1.);
}`
const fragmentSource = `
precision highp float;
uniform vec4 phase;
varying vec3 P,N;
varying vec2 paperUV;
varying vec4 C;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float grain(vec2 p){
 vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
}
void main(){
 vec2 uv=C.a<.5?paperUV*vec2(.62,.136):vec2(P.x,P.y+P.z*.53);
 float fibers=grain(uv*vec2(165.,640.))+.67*grain(uv*vec2(810.,1070.));
 float mottled=grain(uv*92.)*.42+grain(uv*35.)*.58;
 vec3 n=normalize(N);
 float diffuse=.57+.45*abs(dot(n,normalize(vec3(-.4,.86,-.65))));
 vec3 col=C.rgb*(.82+.13*fibers+.16*mottled)*diffuse;
 if(C.a<.5){
   float band=step(P.x,-.225);
   float joint=1.-smoothstep(.0,.015,abs(paperUV.y-.925));
   vec2 st=uv*vec2(64.,113.);
   float wrinkle=grain(st+sin(uv*16.)*.88);
   float thin=grain(uv*vec2(289.,42.));
   float shadow=grain(st*.31)*.27+wrinkle*.26;
   vec3 tint=mix(vec3(1.,.95,.85),vec3(.54,.331,.174),shadow);
   col*=mix(vec3(1.,.984,.94),tint,phase.x);
   col*=.921+.18*thin+.143*(wrinkle-.46)-.09*joint;
   col=mix(col,col*vec3(.72,.5,.31),band);
   if(abs(P.x+.232)<.002||abs(P.x+.255)<.001)col=vec3(.26,.12,.068);
   if(abs(P.x+.244)<.005)col=mix(vec3(.228,.115,.058),vec3(.84,.642,.256),step(.46,fract(paperUV.y*44.)))*diffuse;
   // Soft contact occlusion from the guest and the loose blend.
   float bed=smoothstep(.21,1.05,phase.z)*(1.-smoothstep(.21,.89,phase.x));
   col*=1.-.52*bed*exp(-abs(P.z)*19.)*(1.-smoothstep(.2,.3,abs(P.x)));
 }else if(C.a>2.5){
   col*=.85+.22*fibers+.23*sin(850.*(P.x+P.z));
 }
 col*=vec3(1.,.964,.914);
 float tip=.31-phase.w*.49;
 float dist=tip-P.x+.018*(mottled-.51)+.004*(fibers-.75);
 float heat=phase.y*(.93+.091*sin(phase.z*32.)+.074*sin(phase.z*53.+fibers));
 vec3 coal=mix(vec3(.037,.022,.021),vec3(.58,.56,.52),smoothstep(.33,.86,.52*mottled+.36*fibers));
 float crack=1.-smoothstep(.022,.111,abs(fibers*.49+mottled*.73-.63));
 float ring=exp(-abs(dist-.04)*131.);
 float charred=phase.y*(1.-smoothstep(.042,.072,dist));
 col=mix(col,coal*(.41+.6*smoothstep(.0,.032,.039-dist)),charred);
 col+=vec3(1.83,.42,.043)*(crack*.82+ring*1.35)*heat*charred;
 col+=vec3(.75,.27,.055)*exp(-abs(dist-.043)*37.)*heat;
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
  model.rod('b5865c', [-0.318, 0, 0], [-0.228, 0, 0], 0.026, 0.029, 36)
  model.rod('43291e', [-0.319, 0, 0], [-0.318, 0, 0], 0.022, 0.022, 32)
  for (let i = 0; i < 5; i++) {
    const y = 0.017 - i * 0.0085
    model.rod('d2ab77', [-0.32, y, -0.012], [-0.32, y - 0.004, 0.013], 0.0016, 0.0012, 4)
  }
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
  for (let i = 0; i < 1110; i++) {
    const seed = random()
    model.bone = 3 + seed
    const x = -0.206 + random() * 0.493,
      z = (random() - 0.5) * 0.136
    const y =
      -0.021 + 0.016 * Math.abs(z) * 13 + (0.034 + 0.025 * seed) * random() * (1 - 0.64 * Math.abs(z) * 13)
    const w = 0.0017 + 0.0039 * random(),
      l = 0.012 + 0.028 * random(),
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
  private angle = 0
  private distance = 0
  private pivot = new V()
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
    this.sheet.parent = this.g.camera
    this.sheet.renderingGroupId = 1
    this.sheet.scaling.setAll(1)
    this.distance = 0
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
    this.sheet.parent = this.g.camera
    this.sheet.renderingGroupId = 1
    this.sheet.scaling.setAll(1)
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
    const curl = ramp((t - 1.22) / 0.86)
    const draw = ramp((t - 2.09) / 0.39)
    const hot = ramp((t - 2.12) / 0.31)
    const enter = 1 - ramp(t / 0.34)
    const pour = ramp((t - 0.18) / 0.21) * (1 - ramp((t - 0.87) / 0.31))
    if (t >= 0.33 && t - dt < 0.33) g.sound.foley('paper', 0.66)
    if (t >= 1.18 && t - dt < 1.18) g.sound.foley('paper', 1.42)
    if (t >= 2.04 && t - dt < 2.04) {
      g.sound.foley('ember', 1.8)
      g.sound.play('latch', 0.56, 1.61)
    }
    if (t >= 3.28 && t - dt < 3.28) g.sound.play('wave', 0.66, 0.76)
    const consume = ramp((t - 2.53) / 0.82)
    this.phase.set(curl, hot, t, consume)
    const roll = this.sheet
    roll.position.set(
      0.035 * draw,
      -0.079 - 0.44 * enter - 0.056 * draw + 0.013 * sin(9 * t),
      0.635 - 0.087 * draw + 0.021 * sin(t * 4.8),
    )
    roll.rotation.set(
      -0.589 + curl * 2.85 + 0.17 * sin(curl * 12.56),
      -0.069 + 0.45 * draw,
      0.04 + 0.037 * sin(t * 5.32) + 0.157 * draw,
    )
    const n = g.carried
    if (n) {
      const k = ramp((t - 0.08) / 0.35)
      const scale = 0.246 * (1 - 0.75 * ramp((curl - 0.18) / 0.77))
      n.mesh.position.set(0.033 - 0.68 * scale, 0.028 + 0.016 * pour + 0.48 * (1 - k) - 0.014 * curl, 0)
      n.mesh.rotation.set(-0.14, Math.PI, Math.PI * 0.5 * k + 0.04 * sin(18 * t))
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
        s * (0.312 - press * 0.041 - draw * 0.077 + release * 0.19),
        roll.position.y - 0.104 - release * 0.26 + press * 0.038 + 0.017 * sin(13 * t) * press,
        roll.position.z - 0.099 - draw * 0.037,
      )
      hand.base.rotation.set(-0.45 + 0.11 * sin(t * 12), -s * (0.52 + press * 0.22), s * (0.88 + curl * 0.46))
      hand.knuckles.rotation.x = -0.67 - 0.48 * press
      if (s > 0) {
        hand.base.position.y += pour * (0.365 + 0.013 * sin(34 * t))
        hand.base.position.x -= pour * (0.108 + 0.267 * ramp((t - 0.18) / 0.8) + 0.018 * cos(t * 13))
        hand.base.rotation.z += pour * (1.36 + 0.13 * sin(34 * t))
        hand.knuckles.rotation.x += pour * 0.46
      }
    }
    if (t >= 2.39) this.profile(t, consume)
    if (hot > 0 && t < 3.41) {
      const tip = V.TransformCoordinates(new V(0.318 - 0.49 * consume, 0, 0), roll.computeWorldMatrix(true))
      this.puff -= dt
      if (this.puff < 0) {
        this.puff = 0.041
        g.fx.smoke(tip.x, tip.y, tip.z, 0.062)
        if (t < 2.46 || t > 3.18) g.fx.burst(tip.x, tip.y, tip.z, 2)
      }
    }
  }

  // Cut on the lift, while the roach is still moving. Pick the clear
  // shoulder once so a passing visitor cannot flip the shot mid-draw.
  private profile(t: number, consume: number) {
    const g = this.g,
      p = g.player,
      c = g.camera,
      hero = g.at,
      h = hero.mesh
    if (!this.distance) {
      for (const delta of [1.01, -1.01, 0.45, -0.45, 1.42, -1.42, 0]) {
        const a = g.yaw + delta
        const safe = 2.04 * g.town.boom(p.x, p.y + 1.47, p.z, 2.04 * sin(a), 0.13, 2.04 * cos(a))
        if (safe > this.distance) {
          this.distance = safe
          this.angle = a
        }
        if (safe > 1.92) break
      }
    }
    const lift = ramp((t - 2.39) / 0.27),
      puff = ramp((t - 3.23) / 0.33)
    const breath = sin(Math.PI * consume)
    const a = this.angle + 0.048 * lift - 0.04 * puff
    const dist = Math.max(0.82, this.distance) * (0.98 - 0.099 * breath)
    // Keep a clear silhouette at the edges of alleyways as well.
    c.position.set(p.x + sin(a) * dist, p.y + 1.51 + 0.115 * lift, p.z + cos(a) * dist)
    c.fov = 0.875 + 0.305 * puff + 0.32 * clamp(1.68 - dist)
    c.setTarget(this.pivot.set(p.x + sin(g.yaw) * 0.294, p.y + 1.49 + 0.097 * puff, p.z + cos(g.yaw) * 0.294))
    h.layerMask = c.layerMask
    g.cam.handRig.update(false, 0)
    const pitch = -0.048 * breath - 0.073 * puff
    h.rotation.x = pitch
    // During this cut the stride channel carries the lift, then release.
    hero.pose.set(lift + ramp((t - 3.13) / 0.37), 0, 2 + breath, 0)
    hero.motion.set(0, 0, 0, g.clock)
    const sheet = this.sheet
    sheet.parent = h
    sheet.renderingGroupId = 0
    const y = 1.399 + 0.009 * sin(g.clock * 2.16)
    const z = g.towel ? 0.27 : 0.312
    const turn = -1.24 - 0.15 * lift,
      angle = -0.39 + 0.29 * lift
    const len = 0.311
    sheet.rotation.set(0, turn, angle)
    sheet.position.set(
      len * cos(turn) * cos(angle) + 0.086 * (1 - lift),
      y + len * sin(angle) - 0.115 * (1 - lift),
      z - len * sin(turn) * cos(angle) + 0.141 * (1 - lift),
    )
    const end = ramp((t - 3.31) / 0.154)
    // The damp filter drops clear, leaving a final curl of ash.
    sheet.position.y -= end * 0.46
    sheet.position.z += end * 0.117
    sheet.rotation.z -= end * 1.12
    sheet.scaling.setAll(1 - end)
    sheet.setEnabled(end < 1)
    const mouth = V.TransformCoordinates(new V(0, y, z), h.computeWorldMatrix(true))
    const dx = sin(g.yaw),
      dz = cos(g.yaw)
    for (let i = 0; i < 13; i++) {
      const age = t - 3.245 - i * 0.027
      if (age <= 0) continue
      const d = 0.025 + age * (2.76 - age * 1.92)
      const r = 0.064 + 0.46 * age
      const side = 0.13 * age * sin(i * 2.4 + age * 7)
      g.fx.quad(
        mouth.x + d * dx + dz * side,
        mouth.y + 0.16 * age + 0.81 * age * age + age * 0.068 * cos(i * 3),
        mouth.z + d * dz - dx * side,
        [cos(a) * r, 0, -sin(a) * r],
        [0, r * 0.892, 0],
        [0.85, 0.878, 0.904],
        0.52 * clamp(1 - age * 1.6),
        1,
        age,
        i,
      )
    }
  }
}
