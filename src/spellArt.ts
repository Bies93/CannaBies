import type { Game } from './game'
import type { Point } from './physics'
import { front, type Strike } from './combat'
import type { Field, Gust } from './reign'
import { type P, add, mul, sub, unit, cross, clamp, sin, cos, tau, pi } from './geo'
import { omen, source, nova, sigil } from './eventLight'
import { light } from './lighting'
import { Regalia } from './regalia'
import { arena, pump, braziers } from './layout'
import { bowlLip } from './cityBong'
export const surf: P = [0.078, 0.822, 1],
  amber: P = [1, 0.243, 0.027],
  jade: P = [0.219, 1, 0.48],
  violet: P = [0.673, 0.272, 1]
const honey: P = [1, 0.72, 0.161],
  ash: P = [0.286, 0.177, 0.196],
  white: P = [0.87, 0.98, 1]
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
    omen.set(0, 0, 0, omen.w)
    for (const v of [source, nova, sigil]) v.set(0, 0, 0, 0)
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
    if (r > 1.8 && this.waves.length < 3) this.g.throws.impacts.scatter(at.x, at.z, Math.min(2.14, r * 0.35))
    if (this.waves.length < 16) this.waves.push({ x: at.x, z: at.z, r, age: 0, color })
  }
  // The smoke ribbon grows from the glove when the player deliberately
  // grabs someone outside normal arm's reach. It follows the lift in Grip.
  smokeGrip(hand: P, start: P, t: number, lift: number) {
    const delta = sub(start, hand)
    const spread = sin(pi * t)
    const width = 0.116 * spread
    const hue = this.g.towel ? surf : this.g.leaf ? jade : amber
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
        tip[1] += arc * 0.19 * cos(k) + f * lift
        tip[2] -= sin(yaw) * arc * 0.17 * sin(k)
        const span: P = [0.68 * width * cos(yaw), width, -0.68 * width * sin(yaw)]
        this.g.fx.strip(last, tip, span, span, (i - 1) / 13, f, hue, spread * 0.94, this.g.leaf ? 26 : 22, t)
        if (i % 3 === 0) this.sprite(tip, 0.16, 0.12, hue, 0.24 * spread, 1, t, i)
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
    // Keep the harbour at sunset through every level. Only the blood moon gives the
    // sky a short red tint in sync with the wave leaving the player.
    const moon = menu ? 0 : 0.59 * sin((pi * this.eclipseTime) / 1.8) ** 2 * g.motionScale
    const power = menu ? 0 : r.tier * 0.25
    if (menu) sigil.set(0.14, 0, 0, 0)
    else
      sigil.set(
        g.skillWait ? 0.19 * clamp(1 - g.skillWait / g.cooldownMax) : 1,
        g.havoc.rage,
        r.castPose,
        r.bong && r.joint ? -1 : r.bong ? 2 : r.joint ? 1 : 0,
      )
    omen.set(moon, power, t, omen.w)
    const intensity = menu ? 0 : 0.18 + 0.29 * power + 0.43 * r.castPose
    source.set(p.x, p.y + 1.73, p.z, g.towel ? 2 + intensity : g.leaf ? -intensity : intensity)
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
    const color = g.towel ? surf : g.leaf ? jade : honey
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
  // Connected, tapered edges. A broken sightline cuts the ribbon itself,
  // so an occluded sector never looks like a valid hit.
  slash(s: Strike) {
    const g = this.g,
      t = clamp(front(s)),
      ring = s.beat === 3
    const age = s.age,
      end = ring ? 0.64 : 0.46
    const side = s.beat === 2 ? -1 : 1,
      color = s.towel ? surf : s.leaf ? jade : amber
    const fade = clamp((end - age) * 8)
    if (t === 0) {
      const wind = age / (ring ? 0.185 : 0.108)
      for (const sign of ring ? [-1, 1] : [side]) {
        const a = g.yaw + sign * (1.64 - wind * 0.76)
        const palm: P = [s.x + sin(a) * 0.89, s.y + (s.leaf ? 1.06 : 1.43) + wind * 0.17, s.z + cos(a) * 0.89]
        this.sprite(palm, 0.43, 0.45, color, 0.76 * wind)
      }
      return
    }
    const count = (light.z > 1 ? 34 : 18) * (ring ? 2 : 1)
    let last: P | undefined,
      span: P = [0, 0, 0],
      tail: P = [0, 0, 0],
      ridge: P = [0, 0, 0]
    const range = t * s.length
    for (let i = 0; i <= count; i++) {
      const f = i / count,
        u = 2 * f - 1,
        a = s.yaw + u * s.arc
      const x = sin(a),
        z = cos(a)
      const y =
        s.y * (1 - t) +
        0.51 +
        0.52 * (1 - t) +
        (ring ? 0.18 * sin(5 * a + age * 13) : side * u * (0.31 + 0.12 * t)) +
        0.057 * sin(a * 8 + t * 4)
      const pt: P = [s.x + x * range, y, s.z + z * range]
      if (!g.town.sight(s, { x: pt[0], z: pt[2] }, s.y + 1.12, 0.51)) {
        last = undefined
        continue
      }
      const h = (ring ? 0.71 : 0.55) * (0.42 + 0.58 * sin(f * pi)) * (1 + 0.11 * sin(a * 18 + age * 31))
      const w: P = [x * h * 0.53, h, z * h * 0.53]
      const trail = add(pt, [-x * 0.52, 0.034, -z * 0.52])
      const wake: P = [x * 0.59, 0.116, z * 0.59]
      if (last) {
        const prev = (i - 1) / count
        g.fx.strip(
          tail,
          trail,
          ridge,
          wake,
          prev,
          f,
          s.towel ? [0.04, 0.24, 0.68] : s.leaf ? [0.11, 0.59, 0.22] : [0.93, 0.074, 0.009],
          0.64 * fade,
          22,
          age * 0.63,
        )
        g.fx.strip(last, pt, span, w, prev, f, color, fade, 22, age)
        if (s.empowered || ring) {
          const offset = (u: number): P => [0, 0.21 + 0.105 * sin(tau * u + age * 11), 0]
          g.fx.strip(
            add(last, offset(prev)),
            add(pt, offset(f)),
            mul(span, 0.33),
            mul(w, 0.33),
            prev,
            f,
            honey,
            fade * 0.9,
            22,
            age + 1.41,
          )
        }
      }
      if (i % 3 === 1) {
        this.sprite(pt, 0.49, 0.59, color, 0.36 * fade)
        if (s.leaf) {
          const thorn: P = [pt[0] - 0.85 * x, pt[1] - 0.42, pt[2] - 0.85 * z]
          this.stripe(thorn, add(pt, [0.37 * x, 0.41, 0.37 * z]), 0.23, jade, fade, 3)
        } else if (s.towel) this.sprite(pt, 0.088, 0.18, white, fade * 0.9, 2, age, i)
        else this.sprite(pt, 0.36, 0.33 + 0.17 * sin(a * 21 + age * 32), amber, fade * 0.88, 17, age, i)
      }
      last = pt
      span = w
      tail = trail
      ridge = wake
    }
  }
  private column(f: Field, fade: number) {
    const g = this.g,
      t = f.age / f.delay,
      k = f.age - f.delay,
      leaf = f.leaf
    const count = light.z === 1 ? 4 : 8,
      steps = light.z === 1 ? 10 : 17
    const lift = clamp(f.age * 4.9)
    const close = clamp(1 + k * 4.37) ** 2
    for (let j = 0; j < count; j++) {
      const phase = (tau * j) / count
      let previous: P = [0, 0, 0],
        edge: P = [0, 0, 0]
      for (let i = 0; i <= steps; i++) {
        const u = i / steps
        const a = phase + f.age * (leaf ? 0.4 : 2.6) + u * (leaf ? 0.89 : 3.26)
        const radius =
          f.radius * (leaf ? 1 - u * (0.72 * close + 0.23) : (0.98 - 0.87 * u) * (1 - 0.66 * clamp(t)))
        const h = lift * (leaf ? 1.34 + 0.85 * close : 0.59 + 0.9 * clamp(t))
        const y = 0.054 + u * h + 0.26 * sin(pi * u) + u * u * clamp(k * 5) * (2.18 + 0.8 * sin(phase * 3))
        const p: P = [f.x + sin(a) * radius, y, f.z + cos(a) * radius]
        const width = (leaf ? 0.112 : 0.214) * (0.48 + sin(pi * u)) * (1 + close)
        const next: P = [cos(a) * width, width * 0.82, -sin(a) * width]
        if (i)
          g.fx.strip(
            previous,
            p,
            edge,
            next,
            (i - 1) / steps,
            u,
            leaf ? [0.24, 0.76, 0.35] : amber,
            fade * (leaf ? 1 : 0.85),
            leaf ? 26 : 22,
            f.age + phase,
          )
        if (leaf && i % 4 === 2)
          this.stripe(
            p,
            add(p, [-sin(a) * 0.36, 0.33, -cos(a) * 0.36]),
            0.093,
            [0.81, 0.62, 0.27],
            fade * 0.79,
            3,
          )
        previous = p
        edge = next
      }
    }
  }
  moon(x: number, y: number, z: number, r: number, age: number, fade: number) {
    if (r < 0.24) return
    const count = light.z === 1 ? 24 : 48
    const color: P = [1, 0.041, 0.016]
    for (let i = 0; i < count; i++) {
      const angle = (tau * i) / count + age * 0.32
      const dx = sin(angle),
        dz = cos(angle)
      const height = (0.35 + sin(i * 7.41) ** 4 * 1.17) * fade
      const foot: P = [x + r * dx, y + 0.06, z + r * dz]
      const tip: P = [x + (r - 0.54) * dx, y + height, z + (r - 0.54) * dz]
      this.stripe(foot, tip, 0.11, color, fade * 0.82)
      this.sprite(foot, 0.28, height * 0.76, color, fade * 0.62, 17, age, i)
      if (i % 2 === 0) this.sprite(tip, 0.195, 0.184, honey, 0.77 * fade)
    }
  }
  wind(gust: Gust) {
    const { x, y, z, age, yaw, reach } = gust
    for (let j = 0; j < 3; j++) {
      const t = clamp((age - 0.038 * j) / 0.24),
        r = 0.56 + (reach - 0.56) * (1 - (1 - t) ** 2)
      if (!t || t >= 1) continue
      let prev: P | undefined
      for (let i = 0; i <= 16; i++) {
        const a = yaw + (i - 8) * 0.081
        const tip: P = [
          x + r * sin(a),
          y + 0.77 + 0.24 * j - 0.42 * t + 0.069 * sin(i * 0.85 + j),
          z + r * cos(a),
        ]
        if (prev)
          this.stripe(prev, tip, 0.05 + 0.08 * t, white, 0.84 * sin(pi * t) * sin((pi * (i - 0.5)) / 16))
        prev = tip
      }
    }
  }
  private breaker(f: Field) {
    const { dx, dz } = f.wave!,
      age = f.age
    const collapse = clamp((age - f.delay) * 2.65),
      fade = clamp(age * 5) * (1 - collapse)
    if (!fade) return
    const count = light.z > 1 ? 24 : 14
    let prev: P = [0, 0, 0],
      span: P = prev,
      lip: P = prev
    for (let i = 0; i <= count; i++) {
      const v = i / count,
        u = 2 * v - 1,
        arch = 1 - u * u
      const length = f.radius * u,
        along = 1.1 * arch - 0.68 + collapse
      const x = f.x + dz * length + dx * along,
        z = f.z - dx * length + dz * along
      const h = (0.46 + 0.33 * arch + 0.068 * sin(u * 13 + age * 7) + 0.043 * sin(u * 32 - age * 14)) * fade
      const lean = 0.26 + 0.16 * collapse
      const p: P = [x, 0.037 + h, z],
        width: P = [dx * lean, h, dz * lean]
      const tip: P = [x + dx * lean, 0.037 + 1.77 * h, z + dz * lean]
      if (i) {
        this.g.fx.strip(prev, p, span, width, (i - 1) / count, v, surf, fade, 33, age)
        this.stripe(lip, tip, 0.11, white, 0.84 * fade * arch, 15)
      }
      if (i % 2 === 1) {
        const leap = (age * 2.4 + i * 1.41) % 1
        this.sprite(tip, 0.33, 0.23, white, 0.56 * fade * arch, 1, leap, i)
        this.sprite(
          add(tip, [dx * leap, 0.55 * sin(leap * pi), dz * leap]),
          0.046,
          0.072,
          white,
          fade * sin(leap * pi),
          2,
        )
        this.sprite([x - dx * 0.33, 0.11, z - dz * 0.33], 0.31, 0.2, surf, 0.65 * fade * arch)
      }
      prev = p
      span = width
      lip = tip
    }
    this.disc(f.x, f.z, f.radius, surf, fade * 0.57, 8, 2.1, 0.052)
  }
  rift(f?: Field) {
    this.regalia.thorns(f)
    if (!f) return
    if (f.wave) return this.breaker(f)
    const g = this.g,
      t = f.age / f.delay,
      k = f.age - f.delay,
      color = f.leaf ? jade : amber
    const fade = clamp(f.age * 5) * clamp((0.76 - k) * 1.9)
    const R = f.radius
    this.column(f, fade)
    this.disc(f.x, f.z, R * 1.09, color, fade * 0.56, 24, Math.max(0, k), 0.029)
    this.disc(f.x, f.z, R, color, fade * 0.58, 13, g.clock, 0.058, -f.age * 0.62)
    this.disc(f.x, f.z, R * 1.207, color, fade * 0.72, 8, 2.48, 0.081)
    const count = light.z > 1 ? 24 : 14
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count
      const radius = R * (f.leaf ? 1 : Math.max(0.034, 1 - t * t + 0.14 * sin(i * 8 + f.age * 2)))
      const x = f.x + sin(a + f.age) * radius,
        z = f.z + cos(a + f.age) * radius
      const h =
        k < 0
          ? 0.29 + 0.33 * sin(i * 42) ** 2 + Math.min(t, 1) * 0.52
          : 0.36 + fade * (1.3 + 1.92 * sin(i * 367) ** 2)
      if (!f.leaf) {
        this.sprite([x, h * 0.62, z], k < 0 ? 0.52 : 1.03, h, amber, 0.9 * fade, 17, g.clock, i)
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
    if (k > 0) {
      this.sprite([f.x, 1.09, f.z], 2.42, 3.67, color, fade * 0.49)
      for (let j = 0; j < 7; j++) {
        const a = 2.399 * j
        this.sprite(
          [f.x + 0.42 * sin(a), 0.53 + k * 4.7, f.z + 0.42 * cos(a)],
          1.26 + k * 0.86,
          1.67 + k * 1.44,
          f.leaf ? [0.14, 0.29, 0.12] : ash,
          clamp(k * 6) * fade * 0.54,
          25,
          k,
          j,
        )
      }
    }
  }
}
