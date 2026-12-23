import type { Game } from './game'
import { sin, cos, clamp, type P } from './geo'
import { light } from './lighting'

type Spot = { x: number; z: number; width: number; depth: number; angle: number; seed: number; age: number }
type Drop = { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; color: P }

// The pavement and droplets use the existing batched effects pass. No individual
// materials or draw calls are allocated when several people land together.
export class Impacts {
  private spots: Spot[] = []
  private shock = { x: 0, y: 0, z: 0, age: 1 }
  crushed = 0
  private drops: Drop[] = []
  constructor(private g: Game) {}
  reset() {
    this.spots.length = this.drops.length = this.crushed = 0
    this.shock.age = 1
  }
  private mark(x: number, z: number, width: number, depth: number, angle: number) {
    if (this.spots.length >= 128) this.spots.shift()
    this.spots.push({ x, z, width, depth, angle, seed: Math.random() * 81, age: 0 })
  }
  burst(x: number, z: number, vx: number, vz: number, power: number) {
    const g = this.g,
      r = Math.random
    const speed = Math.hypot(vx, vz)
    const size = 0.79 + 0.29 * clamp(power / 17)
    const heading = Math.atan2(vx, vz)
    this.mark(x, z, size, size * (1 + clamp(speed / 22) * 0.9), heading)
    const total = light.z >= 2 ? 68 : 36
    for (let i = 0; i < total && this.drops.length < 190; i++) {
      const a = i * 2.4 + r() * 0.92,
        v = 0.75 + r() * 4.7
      const drift = 0.08 + r() * 0.16
      const color: P = i % 4 === 0 ? [0.26, 0.012, 0.026] : [0.56 + r() * 0.23, 0.018, 0.036]
      this.drops.push({
        x,
        y: 0.05 + r() * 0.19,
        z,
        vx: sin(a) * v + vx * drift,
        vz: cos(a) * v + vz * drift,
        vy: 0.9 + r() ** 2 * 5.2,
        r: 0.018 + r() ** 3 * 0.079,
        color,
      })
      if (i < 9)
        g.fx.spawn(
          1,
          x,
          0.17,
          z,
          sin(a) * 2,
          0.7 + r() * 2.1,
          cos(a) * 2,
          0.57,
          [0.49, 0.015, 0.032],
          0.28 + r() * 0.19,
          0.63,
        )
    }
    const p = g.player
    const distance = Math.hypot(x - p.x, z - p.z)
    const pan = ((x - p.x) * cos(g.yaw) - (z - p.z) * sin(g.yaw)) / Math.max(distance, 0.01)
    const strength = 1 / (1 + 0.087 * distance)
    g.cam.shake = Math.max(g.cam.shake, 0.76 * strength)
    g.sound.play('impact', strength, 0.62, pan)
    g.sound.play('pop', 0.87 * strength, 0.54 + 0.2 * r(), pan)
    g.sound.foley('splat', strength, pan)
    for (const n of g.guests) {
      if (n.mode !== 'free') continue
      const dx = n.x - x,
        dz = n.z - z,
        d = Math.hypot(dx, dz)
      if (d > 4.2 || !g.town.sight({ x, z }, n)) continue
      n.fear = Math.max(n.fear, 2.3)
      n.startle = 0.58
      n.delay = 0
      const f = (5 * (1 - d / 4.2)) / Math.max(d, 0.15)
      n.vx += f * dx
      n.vz += f * dz
    }
  }
  stomp(speed: number) {
    const g = this.g,
      p = g.player
    this.shock = { x: p.x, y: p.y, z: p.z, age: 0 }
    const reach = 1.28 + 0.25 * clamp((speed - 9.8) / 2.2)
    let hits = 0
    g.sound.play('impact', 0.91, 0.52)
    for (const n of g.guests) {
      if (n.mode !== 'free' && n.mode !== 'ragdoll') continue
      const x = n.x - p.x,
        z = n.z - p.z,
        d = Math.hypot(x, z)
      if (d > 4.5 || !g.town.sight(p, n, p.y + 0.39, 0.45)) continue
      if (d < reach && p.y < 0.07) {
        g.splat(n, n.x, n.z, x * 3, z * 3, speed)
        hits++
      } else {
        const push = (12 * (1 - d / 4.5)) / Math.max(0.1, d)
        g.ragdolls.knock(n, push * x, 1.8, push * z, 0.45)
        n.fear = 2.5
        n.stun = 0.62
      }
    }
    for (const b of g.props.bodies) {
      const dx = b.x - p.x,
        dz = b.z - p.z,
        d = Math.hypot(dx, dz)
      if (d > 4 || !g.town.sight(p, b, p.y + 0.39, b.y)) continue
      const lift = (4 - d) * 1.54
      b.vx += (dx / Math.max(d, 0.12)) * lift * 1.86
      b.vz += (dz / Math.max(d, 0.12)) * lift * 1.86
      b.vy = Math.max(b.vy, lift)
      b.kicked = 2
    }
    for (let i = 0; i < 24; i++) {
      const x = sin(i * 2.4),
        z = cos(i * 2.4)
      g.fx.spawn(
        1,
        p.x + 0.38 * x,
        p.y + 0.06,
        p.z + 0.38 * z,
        x * 4,
        0.46 + Math.random(),
        z * 4,
        0.37,
        [0.83, 0.72, 0.57],
        0.42,
        0.78,
      )
    }
    g.cam.shake = 0.73
    if (hits) {
      this.crushed += hits
      g.points += 90 * hits
      g.say((hits > 1 ? hits + ' auf einen Streich!' : 'Plattgemacht!') + '  +' + 90 * hits, 1)
    }
  }
  draw(dt: number) {
    const m = this.shock
    if (m.age < 0.4) {
      m.age += dt
      const r = 0.58 + 5.2 * (1 - (1 - clamp(m.age / 0.4)) ** 2)
      this.g.fx.quad(m.x, m.y + 0.05, m.z, [r, 0, 0], [0, 0, r], [1, 0.81, 0.48], 0.8 - 2 * m.age, 8, r)
    }
    const { fx, camera } = this.g
    const yaw = camera.rotation.y,
      u = cos(yaw),
      w = -sin(yaw)
    for (let i = this.spots.length - 1; i >= 0; i--) {
      const m = this.spots[i]
      m.age += dt
      if (m.age > 65) {
        this.spots.splice(i, 1)
        continue
      }
      const spread = 1 - 0.62 * Math.exp(-m.age * 20)
      const width = m.width * spread,
        depth = m.depth * spread
      const a = sin(m.angle),
        b = cos(m.angle)
      fx.quad(
        m.x,
        0.016,
        m.z,
        [width * b, 0, -width * a],
        [depth * a, 0, depth * b],
        light.x ? [0.29, 0.013, 0.047] : [0.49, 0.016, 0.027],
        0.93 * clamp((65 - m.age) / 5),
        10,
        m.age,
        m.seed,
      )
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]
      d.x += d.vx * dt
      d.z += d.vz * dt
      d.y += (d.vy - 7 * dt) * dt
      d.vy -= 14 * dt
      if (d.y <= 0.018) {
        if (d.r > 0.059 && this.g.town.clear(d.x, d.z, d.r))
          this.mark(d.x, d.z, d.r * 1.48, d.r * 2.43, Math.atan2(d.vx, d.vz))
        this.drops.splice(i, 1)
        continue
      }
      const along = (d.vx * u + d.vz * w) * 0.012
      fx.quad(
        d.x,
        d.y,
        d.z,
        [u * d.r, 0, w * d.r],
        [u * along, d.r + Math.abs(d.vy) * 0.009, w * along],
        d.color,
        0.98,
        11,
        0,
        i,
      )
    }
  }
}
