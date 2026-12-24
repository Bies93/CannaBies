import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import type { Hero } from './heroes'
import { specials } from './heroes'
import { type Point, dist } from './physics'
import { clamp, sin, cos, pi, tau } from './geo'
import { amber, jade, surf } from './spellArt'
import { vulnerable } from './reign'
import { drawSpecial } from './specialArt'

export type Tip = Point & { y: number }
export type Blade = {
  side: number
  at: Tip
  history: Tip[]
  home?: Tip
  turn: number
  gone: boolean
}
type Base = { age: number; hits: number; reach: number; touched: Set<number>; pulse: number }
export type Fire = Base & {
  kind: 'joint'
  from: Tip
  end: Tip
  yaw: number
  width: number
  lastBurn?: Tip
  endAt: number
}
export type Saws = Base & { kind: 'leaf'; from: Tip; yaw: number; blades: Blade[]; returns: number }
export type Spin = Base & { kind: 'towel'; guests: Set<Guest>; released: boolean; releaseAt: number }
export type Cast = Fire | Saws | Spin

const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const root = (g: Game) => ({ x: g.player.x, y: g.player.y + 1.35, z: g.player.z })

// Sweep the segment between consecutive blade positions, not just its end.
// Vertical tolerance covers the whole guest, including an airborne ragdoll.
function contact(a: Tip, b: Tip, p: Point, y: number, r: number, vertical: number) {
  const x = b.x - a.x,
    z = b.z - a.z
  const f = clamp(((p.x - a.x) * x + (p.z - a.z) * z) / Math.max(0.00001, x * x + z * z))
  return (
    Math.abs(y - mix(a.y, b.y, f)) < vertical && (p.x - a.x - f * x) ** 2 + (p.z - a.z - f * z) ** 2 < r * r
  )
}

export class Special {
  active?: Cast
  private outgoing: Cast[] = []
  private cooldown = { joint: 0, leaf: 0, towel: 0 }
  constructor(private g: Game) {}
  get wait() {
    return this.cooldown[this.g.character]
  }
  get name() {
    return specials[this.g.character].name
  }
  get intensity() {
    const s = this.active
    if (!s || s.kind !== this.g.character) return 0
    if (s.kind === 'leaf') return sin(pi * clamp(s.age / 0.58))
    const release = s.kind === 'towel' ? s.releaseAt : s.endAt
    return ease(s.age / 0.21) * (1 - ease((s.age - release + 0.06) / (s.kind === 'towel' ? 0.37 : 0.23)))
  }
  get rotation() {
    const s = this.active
    if (s?.kind !== 'towel' || !this.g.towel) return 0
    // Release on the current frame of the spin. A Hermite coast keeps the
    // angular velocity continuous and brings the feet back to facing forward.
    const u = clamp((Math.min(s.age, s.releaseAt) - 0.1) / 1.56)
    const turns = 3 * ease(u)
    if (!s.released) return tau * turns
    const v = clamp((s.age - s.releaseAt) / 0.34)
    const momentum = (18 * u * (1 - u) * 0.34) / 1.56
    const stop = Math.max(Math.ceil(turns), Math.round(turns + momentum * 0.55))
    return tau * (turns + (stop - turns) * ease(v) + momentum * v * (1 - v) ** 2)
  }
  reset() {
    this.cancel()
    this.recharge()
  }
  // No occupied hand or guest is transferred to a spell. A cutscene
  // releases swirling guests back to ordinary ragdoll physics.
  cancel() {
    this.active = undefined
    this.outgoing.length = 0
  }
  // The hero may change instantly, but launched projectiles keep their
  // own lifetime. Channelled effects dissipate without orphaning guests.
  private retire(s: Cast) {
    if (s.kind === 'towel') this.fling(s)
    if (s.kind === 'joint') s.endAt = Math.min(s.age, s.endAt)
    this.outgoing.push(s)
    this.active = undefined
  }
  recharge() {
    for (const hero of Object.keys(this.cooldown) as Hero[]) this.cooldown[hero] = 0
  }
  start() {
    const g = this.g,
      h = g.character
    if (g.finished || g.smoke || g.havoc.crushing || g.throws.aiming || g.movement.diving) return
    if (g.holding) return g.say('Für ' + this.name + ' brauchst du freie Hände.', 0.95, true)
    if (this.active?.kind === 'towel' && !this.active.released && g.towel) {
      this.active.releaseAt = Math.min(this.active.releaseAt, Math.max(0.33, this.active.age + 0.046))
      return
    }
    if (this.wait > 0) return g.say(this.name + ' · Noch ' + Math.ceil(this.wait) + ' s', 0.73, true)
    if (this.active) {
      if (this.active.kind === h) return
      this.retire(this.active)
    }
    g.reign.interruptStrike()
    this.cooldown[h] = specials[h].seconds * g.reign.recovery
    const boost = 0.043 * g.reign.tier + (g.reign.bong ? 0.21 : 0)
    const base = { age: 0, hits: 0, pulse: 0, touched: new Set<number>() }
    const yaw = g.yaw,
      from = root(g)
    if (h === 'joint') {
      this.active = {
        ...base,
        kind: h,
        reach: 12.3 * (1 + boost),
        endAt: 1.56,
        width: 0.69 + 0.32 * boost,
        from,
        end: from,
        yaw,
      }
      g.sound.foley('ember', 1.22)
      g.sound.play('vortex', 0.54, 1.42)
    } else if (h === 'leaf') {
      const blades = [-1, 1].map((side) => ({ side, at: from, history: [], turn: 0, gone: false }))
      this.active = { ...base, kind: h, reach: 9.6 * (1 + boost), blades, from, yaw, returns: 0 }
      g.sound.cue('briar')
    } else {
      this.active = {
        ...base,
        kind: h,
        reach: 4.7 * (1 + boost),
        guests: new Set(),
        released: false,
        releaseAt: 1.48,
      }
      g.sound.play('vortex', 0.73, 0.86)
      g.sound.play('bubble', 0.41, 1.49)
    }
  }
  private sweep(s: Fire | Saws, from: Tip, to: Tip, width: number, returning = false) {
    const g = this.g,
      fire = s.kind === 'joint'
    const hue = fire ? amber : jade
    for (const n of g.guests) {
      if (!vulnerable(n)) continue
      const y = n.lift + n.size * 0.57
      if (!contact(from, to, n, y, width + 0.14, fire ? 1.09 : 0.78) || !g.town.sight(from, n, from.y, y))
        continue
      if (!s.hits) g.combat.impact(fire ? 0.55 : returning ? 0.74 : 0.63, fire ? 0 : returning ? -0.62 : 0.62)
      const angle = Math.atan2(to.x - from.x, to.z - from.z)
      g.reign.destroy(n, hue, from, returning ? 165 : 110, {
        kind: fire ? 'fire' : 'blade',
        angle,
        tilt: returning ? -1 : 1,
        speed: fire ? 9.8 : returning ? 18 : 15,
      })
      if (returning && s.kind === 'leaf') s.returns++
      s.hits++
    }
    for (const [i, b] of g.props.bodies.entries()) {
      if (
        !g.props.loose(b) ||
        s.touched.has(i) ||
        !contact(from, to, b, b.y, width + b.r, 0.97 + b.r) ||
        !g.town.sight(from, b, from.y, b.y)
      )
        continue
      s.touched.add(i)
      const force = (fire ? 9 : 6.4) / Math.max(0.04, dist(from, to))
      b.vx = (to.x - from.x) * force
      b.vz = (to.z - from.z) * force
      b.vy = fire ? 3.8 : 5.2
      b.angle = Math.atan2(b.vx, b.vz)
      b.spin = 16
      b.quiet = 0.26
      b.kicked = 1.8
    }
  }
  private jet(s: Fire, dt: number) {
    const g = this.g,
      t = s.age
    s.from = root(g)
    // Follow the player's aim, with a little inertia. The unpitched beam
    // grazes the crowd instead of passing over the smallest heads.
    const delta = g.yaw - s.yaw
    s.yaw += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * 17))
    const pitch = 0.078 + 0.227 * g.cam.firstMix - g.look
    const rise = clamp(Math.sign(pitch) * Math.max(0, Math.abs(pitch) - 0.092) * 0.86, -0.89, 0.84)
    const dx = sin(s.yaw),
      dz = cos(s.yaw)
    const reach = s.reach * ease((t - 0.18) / 0.21) * (1 - ease((t - 1.56) / 0.17))
    const start = s.from
    let end = start
    for (let d = Math.min(0.14, reach); d > 0; d = Math.min(reach, d + 0.14)) {
      const x = start.x + dx * d,
        z = start.z + dz * d
      const y = start.y + rise * d - 0.68 * (1 - Math.exp(-d * 0.65))
      if (!g.town.clear(x, z, 0.11, y) || y < 0.059) break
      end = { x, y, z }
      if (d >= reach) break
    }
    s.end = end
    const length = dist(start, end)
    if (length < 0.1) return
    this.sweep(s, start, end, s.width)
    if (s.pulse <= 0) {
      s.pulse = 0.087
      g.demolition.hit(end, 0.67, 2.1, s)
      if (end.y < 0.85 && (!s.lastBurn || dist(s.lastBurn, end) > 0.65)) {
        s.lastBurn = end
        g.throws.impacts.scorch(end.x, end.z, s.yaw)
      }
      g.fx.smoke(end.x, end.y, end.z, 0.27)
      g.fx.burst(end.x, end.y, end.z, 4)
    }
  }
  private blades(s: Saws) {
    const g = this.g,
      t = s.age - 0.18
    if (t < 0) {
      s.from = root(g)
      s.yaw = g.yaw
      for (const b of s.blades) b.at = s.from
      return
    }
    const dx = sin(s.yaw),
      dz = cos(s.yaw)
    for (const b of s.blades) {
      if (b.gone) continue
      const last = b.at
      let goal: Tip
      if (!b.home) {
        const f = clamp(t / 0.67),
          forward = s.reach * sin(f * pi * 0.5)
        const across = b.side * (0.28 + sin(f * pi) * 2.68)
        goal = {
          x: s.from.x + dx * forward + dz * across,
          z: s.from.z + dz * forward - dx * across,
          y: mix(s.from.y, 0.59, ease(f * 3)) + 0.16 * sin(f * tau),
        }
      } else {
        // Home on the current player: strafing steers the return cut.
        const f = clamp((t - b.turn) / 0.64),
          k = f * f * (2 - f),
          back = root(g)
        const across = -b.side * sin(pi * f) * 1.13
        goal = {
          x: mix(b.home.x, back.x, k) + dz * across,
          z: mix(b.home.z, back.z, k) - dx * across,
          y: mix(b.home.y, back.y, ease((f - 0.62) / 0.38)) + 0.19 * sin(pi * f),
        }
      }
      const steps = Math.max(1, Math.ceil(dist(last, goal) / 0.13))
      let blocked = false
      for (let i = 1; i <= steps; i++) {
        const f = i / steps,
          x = mix(last.x, goal.x, f),
          z = mix(last.z, goal.z, f),
          y = mix(last.y, goal.y, f)
        if (!g.town.clear(x, z, 0.145, y)) {
          blocked = true
          break
        }
        b.at = { x, y, z }
      }
      b.history.push(last)
      if (b.history.length > 8) b.history.shift()
      const radius = 0.92 * clamp((t + 0.03) * 8) * (b.home ? clamp((0.64 - t + b.turn) * 8) : 1)
      if (radius > 0.1) {
        this.sweep(s, last, b.at, radius, !!b.home)
        if (blocked || s.pulse <= 0) g.demolition.hit(b.at, radius, 1.72, b.home ?? b)
      }
      if (!b.home && (t >= 0.67 || blocked)) {
        b.turn = t
        b.home = b.at
        g.reign.art.flare([b.at.x, b.at.y, b.at.z], jade, 0.63)
        g.sound.play('dash', 0.39, 1.19, b.side * 0.47)
      } else if (b.home && (blocked || t - b.turn >= 0.64)) {
        b.gone = true
        g.fx.burst(b.at.x, b.at.y, b.at.z, 7, true)
      }
    }
    if (s.pulse <= 0) s.pulse = 0.055
  }
  private spin(s: Spin, dt: number) {
    if (s.released) return
    const g = this.g,
      p = g.player
    if (s.age >= s.releaseAt) {
      this.fling(s)
      return
    }
    const r = s.reach * ease((s.age - 0.04) / 0.32)
    if (r < 0.1) return
    const cap = 8
    const rate = ease(s.age / 0.52)
    for (const n of g.guests) {
      if (s.guests.size >= cap) break
      if (
        !vulnerable(n) ||
        s.guests.has(n) ||
        dist(p, n) > r ||
        Math.abs(n.lift - p.y) > 2.38 ||
        !g.town.sight(p, n, p.y + 1, n.lift + 0.38)
      )
        continue
      g.ragdolls.knock(n, 0, 3.8, 0)
      s.guests.add(n)
    }
    for (const n of s.guests) {
      if (n.mode !== 'ragdoll') {
        s.guests.delete(n)
        continue
      }
      g.ragdolls.swirl(n, rate, dt)
    }
    for (const [i, b] of g.props.bodies.entries()) {
      if (
        !g.props.loose(b) ||
        dist(p, b) > r ||
        s.touched.has(i) ||
        Math.abs(b.y - p.y) > 2.48 ||
        !g.town.sight(p, b, p.y + 1, b.y)
      )
        continue
      s.touched.add(i)
      const scale = 7.6 / Math.max(0.5, dist(p, b))
      b.vx = (b.z - p.z) * scale
      b.vz = (p.x - b.x) * scale
      b.vy = 4.2
      b.kicked = 1.6
      b.quiet = 0.3
      b.spin = 19
      b.angle = Math.atan2(b.vx, b.vz)
    }
  }
  private fling(s: Spin) {
    if (s.released) return
    const g = this.g,
      p = g.player
    s.releaseAt = Math.min(s.releaseAt, s.age)
    s.released = true
    for (const n of s.guests) {
      if (n.mode !== 'ragdoll') continue
      const a = Math.atan2(n.x - p.x, n.z - p.z) + 0.68
      g.ragdolls.fling(n, a, 10.6 + 0.32 * g.reign.tier)
      s.hits++
    }
    s.guests.clear()
    g.demolition.hit(p, 2.81, 1.76, s)
    g.reign.art.shock(p, 3.4, surf)
    g.sound.play('wave', 0.98, 0.8)
    g.cam.shake = 0.16
  }
  tick(dt: number) {
    const g = this.g
    for (const h of ['joint', 'leaf', 'towel'] as const) this.cooldown[h] = Math.max(0, this.cooldown[h] - dt)
    for (let i = this.outgoing.length - 1; i >= 0; i--) {
      const c = this.outgoing[i]
      c.age += dt
      c.pulse -= dt
      if (c.kind === 'leaf') this.blades(c)
      if (this.done(c)) {
        this.end(c)
        this.outgoing.splice(i, 1)
      }
    }
    const s = this.active
    if (!s) return
    const prev = s.age
    s.age += dt
    s.pulse -= dt
    if (s.kind !== 'leaf' && (g.character !== s.kind || g.holding || g.movement.diving)) {
      this.retire(s)
      return
    }
    if (prev < 0.18 && s.age >= 0.18) {
      if (s.kind === 'leaf') g.sound.cue('cut')
      else g.sound.play('wave', 0.62, s.kind === 'joint' ? 0.63 : 1.26)
      g.cam.shake = 0.071
    }
    if (s.kind === 'joint') this.jet(s, dt)
    else if (s.kind === 'leaf') this.blades(s)
    else this.spin(s, dt)
    if (this.done(s)) {
      this.end(s)
      this.active = undefined
    }
  }
  private done(s: Cast) {
    if (s.kind === 'towel') return s.age >= s.releaseAt + 0.34
    if (s.kind === 'joint') return s.age >= s.endAt + 0.2
    return s.age >= 1.82 || s.blades.every((b) => b.gone)
  }
  private end(s: Cast) {
    const g = this.g
    if (s.hits > 1 && s.kind !== 'towel')
      g.say(
        specials[s.kind].name +
          ' · ' +
          s.hits +
          ' Treffer' +
          (s.kind === 'leaf' && s.returns ? ' · Rückflug +' + 55 * s.returns : ''),
        1.1,
      )
  }
  draw() {
    for (const c of this.outgoing) drawSpecial(this.g, c)
    if (this.active) drawSpecial(this.g, this.active)
  }
}
