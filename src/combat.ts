import type { Game } from './game'
import type { Point } from './physics'
import { Vector4, clamp, sin } from './geo'

// The visible leading edge and the swept collision test use the same clock.
export type Strike = Point & {
  y: number
  age: number
  yaw: number
  leaf: boolean
  towel: boolean
  length: number
  arc: number
  targets: number
  hits: number
  empowered: boolean
  jumps: number
  beat: number
}
export function front(s: Strike, age = s.age) {
  return s.beat === 3 ? (age - 0.185) / 0.338 : (age - 0.108) / 0.263
}
const ramp = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const pulse = (t: number, peak: number, end: number) => ramp(t / peak) * (1 - ramp((t - peak) / (end - peak)))

// Shared by the body, the first person hands and the sun shadow.
export class Combat {
  // Torso twist, right and left strokes, weight on the knees.
  readonly pose = new Vector4()
  // Wetness on the gauntlet, boots, opposite glove and pattern seed.
  readonly stains = new Vector4()
  private freeze = 0
  private recovery = 0
  private landing = 0
  private reaction = 0
  private strength = 0
  // Short compression, then a smaller elastic return. Keep sustained
  // damage from restarting this camera movement on every tick.
  get recoil() {
    const t = this.reaction
    return this.strength * (pulse(t, 0.046, 0.128) - 0.36 * pulse(t - 0.086, 0.074, 0.206))
  }
  private crush = 0
  kick = 0
  side = 0
  private blend = 1
  reset() {
    this.pose.set(0, 0, 0, 0)
    this.stains.set(0, 0, 0, 0)
    this.reaction = this.strength = 0
    this.side = 0
    this.blend = 1
    this.freeze = this.recovery = this.kick = this.landing = this.crush = 0
  }
  impact(power: number, side = 0) {
    if (power >= this.kick) this.side = side * power
    this.kick = Math.max(this.kick, power)
    if (this.recovery <= 0) {
      this.freeze = Math.max(this.freeze, 0.026 + 0.055 * power)
      this.strength = this.reaction < 0.034 ? Math.max(this.strength, power) : power
      this.reaction = 0.012
    }
  }
  get landingRecoil() {
    return this.landing && sin((1 - this.landing) * Math.PI * 2) * this.landing
  }
  stomp(hits: number) {
    this.landing = 1
    if (hits) this.stains.y = Math.max(this.stains.y, 0.95)
  }
  squeeze() {
    this.crush = 1
    this.stains.x = 1
  }
  spray(amount: number) {
    const s = this.stains
    if (Math.max(s.x, s.y, s.z) < 0.06) s.w = Math.random() * 29
    s.x = clamp(s.x + amount * 0.75)
    s.y = clamp(s.y + amount * 0.84)
    s.z = clamp(s.z + amount * 0.46)
  }
  advance(dt: number, g: Game) {
    // No slow motion in timed runs. Several contacts in a crowd share a
    // single accent. Apply it only to the part of this frame it occupies.
    const hold = Math.min(this.freeze, dt)
    if (hold > 0) this.recovery = 0.36
    this.freeze -= hold
    this.recovery -= dt
    this.reaction = Math.min(0.31, this.reaction + dt)
    if (g.mode === 'free' && !g.smoke) dt -= hold * 0.77 * g.motionScale
    this.side *= Math.exp(-dt * 13)
    this.blend = 1 - Math.exp(-dt * 48)
    this.kick *= Math.exp(-dt * 11)
    this.crush = Math.max(0, this.crush - dt * 3.7)
    this.landing = Math.max(0, this.landing - dt * 3.3)
    const s = this.stains
    s.x = Math.max(0, s.x - dt * 0.051)
    s.y = Math.max(0, s.y - dt * 0.035)
    s.z = Math.max(0, s.z - dt * 0.049)
    return dt
  }
  animate(g: Game, s: Strike | undefined) {
    const shape = this.pose
    if (g.smoke) return shape.set(0, 0, 0, 0)
    let twist = 0,
      right = 0,
      left = 0,
      weight = 0
    const f = g.reign.field
    const moon = g.havoc.moonAge
    if (s && !g.holding) {
      const t = s.age
      if (s.beat === 3) {
        const wind = pulse(t, 0.157, 0.29)
        const release = pulse(t - 0.155, 0.144, 0.49)
        // Plant the leading side, whip the trailing arm through, then
        // counter-rotate the shoulders as the weight comes back up.
        const recover = pulse(t - 0.37, 0.123, 0.27)
        right = release - 0.89 * wind - 0.36 * recover
        left = 1.04 * pulse(t - 0.201, 0.169, 0.429) - 0.64 * wind
        twist = -0.61 * wind + 0.67 * release - 0.26 * recover
        weight = 0.86 * wind + 0.41 * release + 0.17 * recover
      } else {
        const wind = pulse(t, 0.087, 0.19)
        const strike = pulse(t - 0.079, 0.121, 0.38)
        const settle = pulse(t - 0.22, 0.094, 0.233)
        const hand = strike - wind * 0.76 - 0.19 * settle
        const side = s.beat === 1 ? 1 : -1
        twist = side * (0.68 * strike - 0.52 * wind - 0.138 * settle)
        right = side > 0 ? hand : -0.25 * hand
        left = side < 0 ? hand : -0.25 * hand
        weight = 0.42 * wind + 0.19 * strike + 0.108 * settle
      }
    } else if (f) {
      const wind = pulse(f.age, 0.14, 0.29)
      const push = pulse(f.age - 0.116, 0.162, 0.49)
      const fire = pulse(f.age - f.delay + 0.072, 0.17, 0.48)
      const hold = ramp((f.age - 0.26) / 0.27) * (1 - ramp((f.age - f.delay) / 0.24))
      right = 0.76 * push - wind - 0.33 * hold + 0.93 * fire
      left = push - 0.58 * wind + hold * (0.53 + 0.065 * sin(f.age * 8)) - 0.35 * fire
      twist = -0.27 * hold + 0.46 * fire
      weight = 0.74 * wind + 0.23 * push + 0.34 * fire
    }
    if (moon < 0.68) {
      const wind = pulse(moon, 0.15, 0.308)
      const pulseOut = pulse(moon - 0.148, 0.16, 0.53)
      left = right = pulseOut - wind
      twist = 0.24 * (wind - pulseOut)
      weight = 0.97 * wind
    }
    const special = g.special.active
    if (special && special.kind === g.character && !s && moon >= 0.68) {
      const t = special.age,
        power = g.special.intensity
      if (special.kind === 'joint') {
        const pull = pulse(t, 0.143, 0.29)
        left = right = 0.48 * power - 0.98 * pull
        weight = 0.43 * power + 0.31 * pull
        twist = 0.052 * power * sin(t * 19)
      } else if (special.kind === 'leaf') {
        const cock = pulse(t, 0.136, 0.274),
          cut = pulse(t - 0.127, 0.141, 0.49)
        const catchBack = pulse(t - 1.19, 0.18, 0.41)
        left = right = 0.85 * cut - cock + 0.53 * catchBack
        weight = 0.65 * cock + 0.41 * cut + 0.35 * catchBack
        twist = 0.36 * cut - 0.28 * cock
      } else {
        const release = pulse(t - special.releaseAt + 0.074, 0.113, 0.342)
        left = right = -0.59 * power + release
        twist = -0.42 * pulse(t, 0.109, 0.33) + 0.24 * release
        weight = 0.39 * power + 0.54 * release
      }
    }
    if (g.movement.diving) {
      left = right = -0.92
      weight = -1
    }
    if (this.landing > 0) {
      weight = Math.max(weight, ramp(this.landing))
      left = right = 0.68 * weight
    }
    if (this.crush > 0) right = 0.76 * ramp(this.crush)
    if (g.holding || g.throws.swing) {
      right = twist = weight = 0
      left += 0.39 * g.throws.winding - 0.42 * g.throws.swing + 0.56 * g.havoc.squeeze
    }
    const k = g.holding || g.throws.swing ? 1 : this.blend
    return shape.set(
      shape.x + (twist - shape.x) * k,
      shape.y + (clamp(right, -1, 1) - shape.y) * k,
      shape.z + (clamp(left, -1, 1) - shape.z) * k,
      shape.w + (weight - shape.w) * k,
    )
  }
}
