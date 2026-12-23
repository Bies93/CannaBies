import type { Game } from './game'
import type { Point } from './physics'
import type { Field } from './reign'
import { type P, add, mul, sub, unit, cross, clamp, sin, cos, tau, pi } from './geo'
import { omen, source, nova, sigil } from './eventLight'
import { light } from './lighting'
import { Regalia } from './regalia'
import { arena, pump, braziers } from './layout'
import { bowlLip } from './cityBong'
export const amber: P = [1, 0.243, 0.027],
  jade: P = [0.219, 1, 0.48],
  violet: P = [0.673, 0.272, 1]
const honey: P = [1, 0.72, 0.161],
  ash: P = [0.286, 0.177, 0.196],
  white: P = [0.87, 0.98, 1]
type Slash = Point & {
  y: number
  age: number
  arc: number
  length: number
  yaw: number
  leaf: boolean
  empowered: boolean
}
type Arc = { from: P; to: P; age: number; color: P }
type Wave = Point & { age: number; r: number; color: P }

export class SpellArt {
  readonly regalia: Regalia
  private eclipseTime = 0
  private arcs: Arc[] = []
  private waves: Wave[] = []
  constructor(private g: Game) {
    this.regalia = new Regalia(g)
  }
  reset() {
    this.eclipseTime = 0
    this.arcs.length = this.waves.length = 0
    this.regalia.reset()
    for (const v of [omen, source, nova, sigil]) v.set(0, 0, 0, 0)
  }
  private sprite(a: P, w: number, h: number, c: P, alpha: number, style = 5, age = 0, seed = 0) {
    const yaw = this.g.camera.rotation.y
    this.g.fx.quad(...a, [cos(yaw) * w, 0, -sin(yaw) * w], [0, h, 0], c, alpha, style, age, seed)
  }
  private disc(x: number, z: number, r: number, c: P, alpha: number, style: number, t = 0, y = 0.044, a = 0) {
    const u = cos(a) * r,
      v = sin(a) * r
    this.g.fx.quad(x, y, z, [u, 0, v], [-v, 0, u], c, alpha, style, t)
  }
  private stripe(a: P, b: P, w: number, c: P, alpha: number, style = 15) {
    const cam = this.g.camera.position
    const tangent = mul(sub(b, a), 0.56)
    const normal = unit(cross(tangent, [cam.x - a[0], cam.y - a[1], cam.z - a[2]]))
    this.g.fx.quad(...mul(add(a, b), 0.5), tangent, mul(normal, w), c, alpha, style)
  }
  bolt(from: P, to: P, color: P) {
    if (this.arcs.length < 12) this.arcs.push({ from, to, age: 0, color })
  }
  shock(at: Point, r: number, color: P = amber) {
    if (this.waves.length < 16) this.waves.push({ x: at.x, z: at.z, r, age: 0, color })
  }
  // The smoke ribbon grows from the glove when the player deliberately
  // grabs someone outside normal arm's reach. It follows the lift in Grip.
  smokeGrip(hand: P, start: P, t: number) {
    const delta = sub(start, hand)
    const spread = sin(pi * t)
    const width = 0.092 * spread
    const yaw = this.g.yaw
    for (const side of [-1, 1]) {
      let last = hand
      for (let i = 1; i <= 13; i++) {
        const f = i / 13
        const reach = f * (1 - t) * clamp(t * 16)
        const tip = add(hand, mul(delta, reach))
        const arc = side * sin(pi * f) * spread
        const k = f * 7.7 - t * 9.2
        tip[0] += cos(yaw) * arc * 0.17 * sin(k)
        tip[1] += arc * 0.19 * cos(k)
        tip[2] -= sin(yaw) * arc * 0.17 * sin(k)
        this.stripe(last, tip, width, jade, 0.48 * spread, 4)
        if (i % 3 === 0) this.sprite(tip, 0.16, 0.12, jade, 0.24 * spread, 1, t, i)
        last = tip
      }
    }
  }
  flare(at: P, c: P, power: number) {
    const g = this.g
    const strength = power * 0.72
    if (nova.w < strength) nova.set(...at, strength)
    for (let i = 0; i < Math.round(power * (light.z === 1 ? 10 : 21)); i++) {
      const a = i * 2.399 + at[0],
        v = (1.61 + 2.6 * Math.random()) * power
      g.fx.spawn(
        i % 6 === 0 ? 1 : 2,
        ...at,
        sin(a) * v,
        2 + Math.random() * 4.7,
        cos(a) * v,
        i % 6 === 0 ? 0.37 : 0.062 + Math.random() * 0.097,
        i % 6 === 0 ? ash : i % 5 === 1 ? honey : c,
        0.26 + 0.47 * Math.random(),
        i % 6 === 0 ? 0.42 : 0.99,
      )
    }
    g.fx.spawn(5, ...at, 0, 0, 0, power * 0.82, c, 0.21, 0.72)
  }
  eclipse() {
    this.eclipseTime = 1.8
  }
  private trails(dt: number) {
    for (let j = this.waves.length - 1; j >= 0; j--) {
      const m = this.waves[j]
      m.age += dt
      const t = clamp(m.age / 0.69),
        r = m.r * (1 - (1 - t) ** 3)
      this.disc(m.x, m.z, r * 1.22, m.color, 1 - t * t, 8, Math.max(1, r * 0.48), 0.06)
      this.disc(m.x, m.z, r * 1.33, m.color, 0.76 * (1 - t), 7, t, 0.19)
      if (t >= 1) this.waves.splice(j, 1)
    }
    for (let j = this.arcs.length - 1; j >= 0; j--) {
      const m = this.arcs[j]
      m.age += dt
      let q = m.from
      const k = clamp(1 - m.age / 0.39),
        step = Math.floor(m.age * 23)
      for (let i = 1; i <= 13; i++) {
        const f = i / 13,
          h = sin(pi * f)
        const b = add(m.from, mul(sub(m.to, m.from), f))
        b[0] += 0.217 * sin(i * 8 + step * 4) * h
        b[1] += (0.424 + 0.21 * sin(i * 5.2 + step * 8)) * h
        b[2] += 0.197 * cos(i * 9.7 - step * 2) * h
        this.stripe(q, b, 0.12, m.color, 0.78 * k, 4)
        this.stripe(q, b, 0.024, white, k, 4)
        q = b
      }
      if (!k) this.arcs.splice(j, 1)
    }
  }
  private harbour(t: number) {
    const { camera } = this.g
    const eye = camera.position
    const near = (p: Point, reach: number) => clamp((reach - Math.hypot(p.x - eye.x, p.z - eye.z)) / 6)
    const ring = near(arena, 37),
      high = light.z > 1
    if (ring > 0) {
      for (const [x, h, z] of braziers) {
        const y = h + 0.14,
          S = x * 476 + z * 13
        const reach = 0.86 + 0.093 * sin(t * 9.72 + S) + 0.064 * cos(t * 18 - S)
        this.sprite([x, y + 0.32, z], 1.52, 1.81, amber, ring * 0.41)
        this.sprite([x, y + 0.63 * reach, z], 0.711, reach, amber, ring * 0.97, 17, t, S)
        this.sprite([x, y + 0.24 * reach, z], 0.48, reach * 0.43, honey, ring, 17, t * 1.38, -S)
        if (high)
          for (let i = 0; i < 7; i++) {
            const a = (t * (0.58 + 0.14 * cos(i)) + i * 0.28673 + S * 0.44 + 5000) % 1
            this.sprite(
              [
                x + 0.29 * sin(S + i * 3.4 + t * 2) + a * 0.381,
                y + 0.32 + a * reach * 2.15,
                z + 0.29 * cos(S + i * 2.1 + t),
              ],
              0.021,
              0.067,
              honey,
              ring * sin(pi * a),
              2,
            )
          }
      }
      this.sprite([0, 6.34, arena.z - 8.42], 1.49, 1.49, honey, ring * 0.19)
    }
    const east = near(pump, 39)
    if (east > 0) {
      const { x, z } = pump
      for (let i = 0; i < (high ? 8 : 4); i++) {
        const f = (t * 0.289 + i * 0.27491) % 1
        this.sprite(
          [x + f * (1.72 + 0.23 * sin(i * 3 + t)), 9 + 3.46 * f, z + sin(t + i) * f * 0.462],
          0.524 + f,
          1.62 * f + 0.61,
          [0.83, 0.87, 0.94],
          east * 0.4 * sin(pi * f),
          1,
          f,
          i,
        )
      }
    }
  }
  environment(dt: number, menu: boolean) {
    const g = this.g,
      r = g.reign,
      p = g.player,
      t = g.clock
    const smoke = g.smoke ? sin(pi * clamp(g.smoke / g.smokeDuration)) : 0
    this.eclipseTime = Math.max(0, this.eclipseTime - dt)
    // Keep the harbour at sunset through every level. Only C gives the
    // sky a short red tint in sync with the wave leaving the player.
    const moon = menu ? 0 : 0.49 * sin((pi * this.eclipseTime) / 1.8) ** 2 * g.motionScale
    const power = menu ? 0 : r.tier * 0.25
    if (menu) sigil.set(0.14, 0, 0, 0)
    else
      sigil.set(
        g.skillWait ? 0.19 * clamp(1 - g.skillWait / g.cooldownMax) : 1,
        g.havoc.rage,
        r.castPose,
        r.bong && r.joint ? -1 : r.bong ? 2 : r.joint ? 1 : 0,
      )
    omen.set(moon, power, t, 0)
    if (menu) source.set(0, 0, 0, 0)
    else source.set(p.x, p.y + 1.73, p.z, (g.leaf ? -1 : 1) * (0.18 + 0.29 * power + 0.43 * r.castPose))
    nova.w = Math.max(0, nova.w - dt * 4.25)
    this.regalia.draw(power, menu)
    if (menu || g.finished) return
    this.trails(dt)
    this.harbour(t)
    if (g.smoke && !g.roll.active) {
      const hue: P = [0.298, 1, 0.613]
      this.sprite(bowlLip, 0.93, 0.95, honey, smoke * 0.73)
      for (let i = 0; i < 4; i++) {
        const a = t * 1.82 + i * pi * 0.5,
          r = 1.23 + 0.29 * cos(t * 2.3)
        const at: P = [sin(a) * r, 1.25 + ((g.smoke * 0.92 + i * 0.919) % 3.45), 3 + cos(a) * r]
        this.sprite(at, 0.29, 0.35, hue, smoke * 0.68, 1, t, i)
      }
    }
  }
  aura(rising: number) {
    const g = this.g,
      p = g.player
    if (g.smoke || rising <= 0 || g.first) return
    // Short, upward streaks at the player's feet. No incoming tracers,
    // target circles, camera kick or screen flash when levelling up.
    const f = 1 - clamp(rising / 1.52)
    const color = g.leaf ? jade : honey
    for (let i = 0; i < 16; i++) {
      const angle = (tau * i) / 16 + f * 1.72
      const u = clamp(f * 1.6 - (0.61 * (i % 4)) / 3)
      const radius = 0.49 + 0.24 * sin(u * pi)
      const pos: P = [
        p.x + sin(angle) * radius,
        p.y + 0.13 + u * (1.12 + 0.74 * sin(i * 7.5) ** 2),
        p.z + cos(angle) * radius,
      ]
      this.sprite(pos, 0.037, 0.131, color, 0.86 * sin(pi * u), 2)
    }
  }
  slash(s: Slash) {
    const g = this.g
    const t = clamp((s.age - 0.074) / 0.315),
      h = clamp((0.49 - s.age) * 6.14)
    const color = s.leaf ? jade : amber
    if (t <= 0) return
    const steps = light.z > 1 ? 28 : 17
    for (let i = 0; i < steps; i++) {
      const u = ((i + 0.5) * 2) / steps - 1
      const a = s.yaw + u * s.arc
      const reach = t * s.length
      const d = reach * (1 - 0.047 * u * u)
      const x = s.x + sin(a) * d,
        z = s.z + cos(a) * d
      if (!g.town.sight(s, { x, z }, s.y + 1.1, 0.55)) continue
      const y = 0.53 + s.y * (1 - t) + 0.44 * (1 - t) + 0.38 * u + 0.077 * sin(4 * u + 7 * t)
      const half = ((d * s.arc) / steps) * 1.43
      const f = h * (1 - u * u * 0.63)
      g.fx.quad(x, y, z, [cos(a) * half, 0.019, -sin(a) * half], [0, 0.39, 0], color, f, 15)
      this.stripe(
        [x, y, z],
        [x - sin(a) * 0.723, y + 0.02, z - cos(a) * 0.723],
        0.117,
        color,
        f * 0.62,
        s.leaf ? 3 : 4,
      )
      if (s.empowered) {
        // A second gilded edge moves outwards with the player's slash.
        const rim = 0.51 * (1 - t)
        g.fx.quad(
          x - rim * sin(a),
          y + 0.24,
          z - rim * cos(a),
          [cos(a) * half, 0.019, -sin(a) * half],
          [0, 0.27, 0],
          honey,
          f * 0.86,
          15,
        )
      }
      if (i % 3 === 0) {
        this.sprite([x, y, z], 0.381, 0.41, color, f * 0.68)
        if (s.leaf) this.stripe([x, 0.06, z], [x + 0.28 * sin(a), 1.52, z + 0.28 * cos(a)], 0.179, jade, f, 3)
        else this.sprite([x, y, z], 0.285, 0.49, amber, f * 0.74, 17, g.clock, i)
      }
    }
  }
  rift(f?: Field) {
    this.regalia.thorns(f)
    if (!f) return
    const g = this.g,
      t = f.age / f.delay,
      k = f.age - f.delay,
      color = f.leaf ? jade : amber
    const fade = clamp(f.age * 5) * clamp((0.76 - k) * 1.9)
    const R = f.radius
    this.disc(f.x, f.z, R, color, fade * 0.78, 13, g.clock, 0.058, -f.age * 0.62)
    this.disc(f.x, f.z, R * 1.207, color, fade, 8, 1.57, 0.081)
    const count = light.z > 1 ? 24 : 14
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count
      const radius = R * (f.leaf ? 1 : Math.max(0.034, 1 - t * t))
      const x = f.x + sin(a + f.age) * radius,
        z = f.z + cos(a + f.age) * radius
      const h =
        k < 0
          ? 0.29 + 0.33 * sin(i * 42) ** 2 + Math.min(t, 1) * 0.52
          : 0.36 + fade * (1.3 + 1.92 * sin(i * 367) ** 2)
      if (!f.leaf) {
        this.sprite([x, h * 0.62, z], k < 0 ? 0.25 : 0.84, h, amber, 0.79 * fade, 17, g.clock, i)
        const angle = a + f.age * 2.17
        const r = R * ((f.age * 1.1 + i * 0.754) % 1)
        this.stripe(
          [f.x + sin(angle) * r, 0.39, f.z + cos(angle) * r],
          [f.x + sin(angle + 0.22) * r, 0.26, f.z + cos(angle + 0.22) * r],
          0.055,
          honey,
          fade * 0.91,
        )
      } else {
        this.sprite([x, h * 0.47, z], 0.21, h * 0.72, jade, fade * 0.52)
        if (k > -0.18)
          this.stripe([f.x + R * sin(a), 0.1, f.z + R * cos(a)], [f.x, h * 0.58, f.z], 0.12, jade, 0.87 * fade)
      }
    }
    if (k > 0) this.sprite([f.x, 1.09, f.z], 2.42, 3.67, color, fade * 0.74)
  }
}
