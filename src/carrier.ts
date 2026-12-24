import type { Guest } from './gameplayCrowd'
import { Geo, type Scene, type Mesh, shader, V, Vector4, rng, sin, cos, clamp, pi } from './geo'
import { bowlLip, bowlAxis } from './cityBong'
import { Quaternion } from '@babylonjs/core/Maths/math.vector'

export const capacity = 4
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
type Portion = { n: Guest; from: V; age: number; value: number; bounty: boolean; angle: number }

// All four guests settle into one changing surface. No inventory or individual
// sockets. The same geometry recedes down the bowl as the contents burn.
export class Bowl {
  private mound: Mesh
  private phase = new Vector4()
  private pile: Portion[] = []
  private normal = new V()
  private basis = new Quaternion()
  private point = new V()
  private rotation = new Quaternion()
  private offset = new V()
  private seed = 0
  get count() {
    return this.pile.length
  }
  get full() {
    return this.count === capacity
  }
  get value() {
    return this.pile.reduce((sum, p) => sum + p.value, 0)
  }
  constructor(scene: Scene) {
    const g = new Geo(),
      rand = rng(1411)
    g.cyl('382916', 0, -0.53, 0, 0.41, 1, 0.995, 52)
    g.ball('201c19', 0, -0.05, 0, 0.99, 0.1, 0.99, 38, 10)
    // The top has a broken, granular silhouette, even in the close-up.
    for (let i = 0; i < 514; i++) {
      const a = i * 2.39996,
        r = 0.94 * Math.sqrt((i + 0.5) / 514)
      const x = r * cos(a),
        z = r * sin(a),
        h = 0.042 * (1 - r * r) + rand() * 0.044
      const color = ['37302d', '63534b', '221d21', '544944', '282222', '403332', '6a5246'][
        Math.floor(rand() * 7)
      ]
      g.ball(color, x, h, z, 0.033 + 0.038 * rand(), 0.021 + 0.067 * rand(), 0.032 + 0.071 * rand(), 6, 4)
      if (i % 4 === 0)
        g.rod('8c563d', [x, h, z], [x + 0.059 * cos(8 * a), h + 0.081, z + 0.05 * sin(8 * a)], 0.012, 0.003, 4)
    }
    const mat = shader(scene, 'Glut im Kopf', 'BOWL')
    mat.setVector4('pose', this.phase)
    this.mound = g.mesh(scene, 'Gemeinsame Füllung', mat)
    this.mound.rotationQuaternion = this.basis
    this.mound.setEnabled(false)
  }
  put(n: Guest, value: number, bounty: boolean, direct = false) {
    if (this.full) throw new Error('Bongkopf bereits voll')
    if (!this.count) this.seed = n.id * 1.713
    const from = n.mesh.position.clone()
    from.y += 0.596 * n.size
    if (direct)
      from.set(...bowlLip).addInPlaceFromFloats(bowlAxis[0] * 0.15, bowlAxis[1] * 0.15, bowlAxis[2] * 0.15)
    const angle = this.seed + 2.51 * this.count + 0.092 * sin(n.id)
    n.mode = 'packed'
    n.mesh.rotationQuaternion = Quaternion.Identity()
    this.pile.push({ n, from, age: direct ? 0.328 : 0, value, bounty, angle })
  }
  empty() {
    const items = this.pile
    this.pile = []
    for (const { n } of items) {
      n.mesh.rotationQuaternion = null
      n.mesh.rotation.setAll(0)
      n.mesh.scaling.setAll(n.size)
      n.mesh.setEnabled(false)
    }
    this.mound.setEnabled(false)
    return items
  }
  draw(dt: number, clock: number, heat: number, burn: number) {
    if (!this.count) return
    const normal = this.normal.set(...bowlAxis)
    Quaternion.RotationYawPitchRollToRef(Math.atan2(normal.x, normal.z), Math.acos(normal.y), 0, this.basis)
    let volume = 0
    for (const p of this.pile) {
      p.age += dt
      volume += ease((p.age - 0.32) / 0.24)
    }
    // The bowl narrows towards the screen. Uniform increments in volume
    // correspond to a cube-root rise of the surface, not equal heights.
    const level = (volume / capacity) * (1 - burn)
    const rise = (Math.cbrt(0.046 + 0.954 * level) - 0.358) / 0.642
    const height = -0.216 + 0.286 * rise
    const width = 0.132 + 0.264 * rise
    const top = this.point
      .set(...bowlLip)
      .addInPlaceFromFloats(normal.x * height, normal.y * height, normal.z * height)
    this.phase.set(level, clock, heat, 0)
    this.mound.setEnabled(level > 0.001)
    this.mound.position.copyFrom(top)
    this.mound.scaling.set(width, 0.096 + 0.135 * rise, width)
    for (const { n, age, angle, from } of this.pile) {
      const t = ease(age / 0.52)
      const spent = ease((burn - 0.079 * (1 + sin(angle * 3.1))) / 0.842)
      const a = angle + 0.082 * sin(clock * 2.9 + angle) + spent * 1.31
      const r = width * (0.452 + 0.081 * sin(angle * 14))
      const size = (1 - t) * n.size + t * (0.345 + 0.018 * sin(19 * angle)) * (1 - 0.83 * spent)
      const q = n.mesh.rotationQuaternion!
      Quaternion.RotationYawPitchRollToRef(
        -a + 0.24 * sin(19 * angle),
        1.28 + 0.205 * sin(5 * clock + angle) + burn,
        0.41 * cos(clock * 6 + angle),
        this.rotation,
      )
      this.basis.multiplyToRef(this.rotation, q)
      this.offset
        .set(r * cos(a), 0.067 + 0.013 * sin(9 * clock + angle) - 0.139 * spent, r * sin(a))
        .applyRotationQuaternionInPlace(this.basis)
      const p = n.mesh.position.copyFrom(top).addInPlace(this.offset)
      this.offset.set(0, 0.543 * size, 0).applyRotationQuaternionInPlace(q)
      p.subtractInPlace(this.offset)
      if (t < 1) {
        // Carry the last visible pose from the hand, clearing the rim when
        // depositing from behind the glass or from the other side of the plaza.
        const over = from.z > 2.65
        const u = over ? ease((age - 0.055) / 0.39) : t
        p.x = from.x + (p.x - from.x) * u
        p.z = from.z + (p.z - from.z) * u
        p.y = from.y + (p.y - from.y) * t + (over ? 4.5 : 1.04) * sin(pi * t)
        p.subtractInPlace(this.offset.scale(1 - t))
      }
      n.mesh.setEnabled(spent < 0.989)
      n.mesh.scaling.setAll(size)
      const pulse = clock * n.life.rhythm + angle
      const effort = (0.53 + 0.44 * sin(4.12 * pulse)) * (1 - burn)
      n.life.acting.set(0, 0, 0.83, effort * (0.51 + 0.29 * sin(10 * pulse)))
      n.pose.set(12 * pulse + sin(3.8 * pulse), 0.26 + 0.58 * effort, 1, -0.8)
      n.motion.set(0.12 + 0.42 * effort, 0.1, 0.6 * sin(4.12 * pulse), clock)
    }
  }
}
