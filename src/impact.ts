import type { Game } from './game'
import { sin, cos, clamp, type P } from './geo'
import { Fragments } from './fragments'
import { light } from './lighting'

type Spot = {
  magic?: P
  y: number
  normal?: P
  x: number
  z: number
  width: number
  depth: number
  angle: number
  seed: number
  age: number
}
type Drop = { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; color: P }

// The pavement and droplets use the existing batched effects pass. No individual
// materials or draw calls are allocated when several people land together.
export class Impacts {
  private spots: Spot[] = []
  private shock = { x: 0, y: 0, z: 0, age: 1 }
  crushed = 0
  private drops: Drop[] = []
  private fragments: Fragments
  constructor(private g: Game) {
    this.fragments = new Fragments(g)
  }
  reset() {
    this.spots.length = this.drops.length = this.crushed = 0
    this.shock.age = 1
    this.fragments.reset()
  }
  private mark(
    x: number,
    z: number,
    width: number,
    depth: number,
    angle: number,
    y = 0.016,
    normal?: P,
    magic?: P,
  ) {
    if (this.spots.length >= 210) this.spots.shift()
    this.spots.push({ x, z, y, normal, magic, width, depth, angle, seed: Math.random() * 81, age: 0 })
  }
  burst(x: number, z: number, vx: number, vz: number, power: number, y: number, normal: P, magic?: P) {
    const g = this.g,
      r = Math.random
    const speed = Math.hypot(vx, vz)
    const size = (magic ? 0.74 : 1) * (1.03 + 0.71 * clamp(power / 19))
    const heading = Math.atan2(vx, vz)
    const energy = 0.78 + 0.49 * clamp(power / 19)
    if (!magic) this.fragments.emit(x, y, z, normal, energy)
    else {
      const leaf = magic[1] > 0.8
      const count = light.z === 3 ? 17 : 9
      for (let j = 0; j < count; j++) {
        const a = j * 2.399,
          v = 0.27 + r() * 1.41
        const hue: P = j % 3 ? magic : leaf ? [0.27, 0.52, 0.11] : [0.96, 0.54, 0.128]
        g.fx.spawn(
          leaf ? 3 : 2,
          x + sin(a) * 0.11,
          y + r() * 0.45,
          z + cos(a) * 0.11,
          sin(a) * v,
          2 + r() * 4,
          cos(a) * v,
          0.068 + r() * (leaf ? 0.16 : 0.083),
          hue,
          0.67 + r() * 0.69,
          0.93,
        )
      }
    }
    if (y < 0.09 || g.town.clear(x, z, 0.02))
      this.mark(x, z, size, size * (1 + clamp(speed / 22) * 0.86), heading, 0.016, undefined, magic)
    // Only attach a large vertical decal to a solid, flat wall. Curved glass
    // and moving objects get the burst and runoff without a hovering plane.
    if (y > 0.05 && Math.abs(normal[1]) < 0.07) {
      for (const o of g.town.objects) {
        if (o.r || y > o.h + 0.02) continue
        const dx = Math.abs(o.x - x),
          dz = Math.abs(o.z - z)
        const alongX = Math.abs(normal[2]) > 0.998
        if (alongX ? Math.abs(dz - o.d) > 0.034 : Math.abs(dx - o.w) > 0.034) continue
        const w = Math.min(size, alongX ? o.w - dx : o.d - dz)
        const h = Math.min(size * 1.14, y, o.h - y)
        if (w < 0.09 || h < 0.09) continue
        this.mark(x + normal[0] * 0.019, z + normal[2] * 0.019, w, h, 0, y, normal)
        break
      }
    }
    const total = magic ? 12 : light.z >= 3 ? 143 : light.z === 2 ? 98 : 57
    for (let i = 0; i < total && this.drops.length < 340; i++) {
      const a = i * 2.4 + r() * 0.92,
        v = (0.84 + r() ** 1.3 * 6.7) * energy
      const drift = 0.05 + r() * 0.16
      const color: P = i % 4 === 0 ? [0.26, 0.012, 0.026] : [0.56 + r() * 0.23, 0.018, 0.036]
      this.drops.push({
        x: x + normal[0] * 0.058,
        y: Math.max(0.035, y) + r() * 0.23,
        z: z + normal[2] * 0.058,
        vx: sin(a) * v + vx * drift + normal[0] * 4.5,
        vz: cos(a) * v + vz * drift + normal[2] * 4.5,
        vy: (y > 0.4 ? -2 : 0.77) + r() ** 1.5 * 7.9 * energy,
        r: 0.013 + r() ** 3.8 * 0.094,
        color,
      })
      if (i < (magic ? 2 : 18))
        g.fx.spawn(
          1,
          x,
          y + 0.17,
          z,
          sin(a) * 2,
          0.7 + r() * 2.1,
          cos(a) * 2,
          0.35 + r() * 0.71,
          [0.49, 0.015, 0.032],
          0.32 + r() * 0.37,
          0.51,
        )
    }
    const p = g.player
    const distance = Math.hypot(x - p.x, z - p.z)
    const pan = ((x - p.x) * cos(g.yaw) - (z - p.z) * sin(g.yaw)) / Math.max(distance, 0.01)
    const strength = (magic ? 0.52 : 1) / (1 + 0.087 * distance)
    if (!magic && distance < 5) g.cam.shake = Math.max(g.cam.shake, 0.24 * strength)
    g.sound.play('impact', strength, 0.62, pan)
    g.sound.play('pop', 0.87 * strength, 0.54 + 0.2 * r(), pan)
    if (!magic) g.sound.foley('splat', strength, pan)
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
    const reach = 1.28 + 0.25 * clamp((speed - 9.8) / 2.2) + 0.13 * g.reign.tier + (g.reign.fury ? 1.16 : 0)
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
    g.cam.shake = 0.34
    if (hits) {
      g.havoc.record('stomp', hits)
      this.crushed += hits
      g.points += 90 * hits
      g.say((hits > 1 ? hits + ' auf einen Streich!' : 'Plattgemacht!') + '  +' + 90 * hits, 1)
    }
  }
  draw(dt: number) {
    this.fragments.draw(dt)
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
      const life = m.magic ? 13 : 65
      if (m.age > life) {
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
        m.y,
        m.z,
        m.normal ? [width * m.normal[2], 0, -width * m.normal[0]] : [width * b, 0, -width * a],
        m.normal ? [0, depth, 0] : [depth * a, 0, depth * b],
        m.magic ?? [0.49, 0.016, 0.027],
        0.93 * clamp((life - m.age) / 5),
        m.magic ? 21 : m.normal ? 12 : 10,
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
      const along = (d.vx * u + d.vz * w) * 0.024
      const length = Math.hypot(along, d.vy * 0.024) || 0.001
      const sx = along / length,
        sy = (d.vy * 0.024) / length
      const tail = d.r + length * 0.91
      fx.quad(
        d.x,
        d.y,
        d.z,
        [u * sy * d.r, -sx * d.r, w * sy * d.r],
        [u * sx * tail, sy * tail, w * sx * tail],
        d.color,
        0.98,
        11,
        0,
        i,
      )
    }
  }
}
