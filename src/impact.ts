import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { sin, cos, clamp, cross, unit, mul, type P } from './geo'
import { gravity } from './gameplayMotion'
import { Fragments } from './fragments'
import { light } from './lighting'
import { chip } from './fx'
import { ContactArt } from './contactArt'
import { Ruptures } from './rupture'

type Spot = {
  magic?: P
  runoff?: number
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
type Drop = {
  age: number
  jet: boolean
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  r: number
  color: P
}

// The pavement and droplets use the existing batched effects pass. No individual
// materials or draw calls are allocated when several people land together.
export class Impacts {
  private spots: Spot[] = []
  private beads: Spot[] = []
  private prints: {
    x: number
    z: number
    angle: number
    age: number
    wet: number
    side: number
    boot?: boolean
  }[] = []
  private snow: { x: number; z: number; age: number; yaw: number; side: number; big: boolean }[] = []
  private track(x: number, z: number, yaw: number, side: number, big = false) {
    if (
      !this.g.world.christmas.enabled ||
      (!big && (x - this.g.player.x) ** 2 + (z - this.g.player.z) ** 2 > 72)
    )
      return
    if (x * x + (z - 3) ** 2 < 9) return
    if (this.snow.length >= (light.z === 3 ? 295 : 123)) this.snow.shift()
    this.snow.push({ x, z, side, yaw, age: 0, big })
    if (big) {
      const p = this.g.player
      for (let j = 0; j < 4; j++)
        this.g.fx.spawn(
          1,
          x,
          0.058,
          z,
          -p.vx * 0.12 + 0.37 * sin(j * 2.39),
          0.52 + Math.random() * 0.54,
          -p.vz * 0.12 + 0.42 * cos(j * 2.39),
          0.119 + Math.random() * 0.1,
          [0.83, 0.896, 1],
          0.288,
          0.53,
        )
    }
  }
  private scuffs: { x: number; z: number; age: number; yaw: number; scale: number }[] = []
  private scattered = 0
  // Ground strikes expel powder in the direction of travel. Budget the
  // whole frame, including secondary hits in a crowded area.
  scatter(x: number, z: number, scale: number, vx = 0, vz = 0) {
    const g = this.g
    const distance = (g.player.x - x) ** 2 + (g.player.z - z) ** 2
    if (distance > 17 * 17 || this.scattered >= 3) return
    const snow = g.world.christmas.enabled && x * x + (z - 3) ** 2 > 10
    const speed = Math.hypot(vx, vz)
    const yaw = speed > 0.25 ? Math.atan2(vx, vz) : x + z
    const count = Math.ceil(
      ((light.z === 3 ? 15 : light.z === 2 ? 10 : 6) * Math.min(scale, 1.34)) / (1 + this.scattered),
    )
    this.scattered++
    const powder: P = snow ? [0.813, 0.891, 1] : [0.619, 0.501, 0.412]
    const carry = Math.min(0.128, 1.91 / Math.max(0.01, speed))
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + yaw + 0.32 * Math.random()
      const s = sin(a),
        c = cos(a),
        puff = i % 3 === 0
      const spread = scale * (0.15 + 0.24 * Math.random())
      const v = scale * (0.79 + Math.random() * 1.74)
      const rise = puff ? 0.31 + Math.random() * 0.38 : 0.72 + Math.random() * 1.85
      g.fx.spawn(
        puff ? 1 : chip.grit,
        x + s * spread,
        0.057,
        z + c * spread,
        v * s + vx * carry,
        rise,
        v * c + vz * carry,
        (puff ? 0.267 : 0.026) * (0.68 + 0.74 * Math.random()) * Math.sqrt(scale),
        powder,
        puff ? 0.269 + 0.18 * Math.random() : 0.17 + rise * 0.209,
        puff ? (snow ? 0.54 : 0.32) : 0.93,
      )
    }
    if (snow) {
      if (this.scuffs.length >= 14) this.scuffs.shift()
      this.scuffs.push({ x, z, age: 0, yaw, scale })
    }
  }
  private soles = [0, 0]
  private soundDelay = 0
  private cursor = 0
  private shock = { x: 0, y: 0, z: 0, age: 1 }
  crushed = 0
  private drops: Drop[] = []
  readonly contacts: ContactArt
  readonly rubble: Ruptures
  private fragments: Fragments
  constructor(private g: Game) {
    this.fragments = new Fragments(g)
    this.rubble = new Ruptures(g)
    this.contacts = new ContactArt(g)
  }
  reset() {
    this.beads.length = this.cursor = this.soundDelay = this.spots.length = this.drops.length = this.crushed = 0
    this.prints.length = 0
    this.snow.length = this.scuffs.length = this.scattered = 0
    this.soles.fill(0)
    this.g.world.runoff.reset()
    this.shock.age = 1
    this.fragments.reset()
    this.rubble.reset()
    this.contacts.reset()
  }
  // Only test against fresh blood when a sole makes contact. Use the same
  // oriented footprint as the impact decal rather than the whole bounding box.
  step(side: number) {
    const g = this.g,
      p = g.player
    if (p.y > 0.06) return
    const yaw = g.yaw + g.lateral * 1.41
    const x = p.x + cos(yaw) * 0.211 * side,
      z = p.z - sin(yaw) * 0.211 * side
    const wet = g.world.runoff.wet(x, z),
      i = side === 1 ? 1 : 0
    if (wet > 0.12) {
      g.combat.stains.y = Math.max(g.combat.stains.y, wet)
      this.soles[i] = Math.max(this.soles[i], wet)
      for (let j = 0; j < 6; j++) {
        const a = j * 2.39
        g.fx.spawn(
          11,
          x,
          0.061,
          z,
          sin(a) * 1.44,
          0.45 + Math.random(),
          cos(a) * 1.44,
          0.023,
          [0.44, 0.015, 0.022],
          0.16,
        )
      }
    } else if (this.soles[i] > 0.079) {
      if (this.prints.length >= 112) this.prints.shift()
      this.prints.push({ x, z, side, age: 0, angle: yaw + 0.073 * side, wet: this.soles[i], boot: true })
      this.soles[i] *= 0.73
    } else this.track(x, z, yaw, side, true)
  }
  footprint(n: Guest, x: number, z: number, side: number) {
    const l = n.life
    const wet = this.g.world.runoff.wet(x, z)
    if (wet > 0.18) {
      l.shoe = Math.max(l.shoe, wet)
      return
    }
    for (const s of this.spots) {
      if (s.magic || s.normal || s.age > 19) continue
      const dx = x - s.x,
        dz = z - s.z
      if (dx * dx + dz * dz > s.depth * s.depth) continue
      const c = cos(s.angle),
        a = sin(s.angle)
      const u = (dx * c - dz * a) / s.width,
        v = (dz * c + dx * a) / s.depth
      if (u * u + v * v > 0.23) continue
      l.shoe = Math.max(l.shoe, 0.97 - 0.029 * s.age)
      return
    }
    if (l.shoe < 0.08) return this.track(x, z, n.mesh.rotation.y, side)
    if (this.prints.length >= (light.z === 3 ? 112 : 52)) this.prints.shift()
    this.prints.push({ x, z, side, age: 0, angle: n.mesh.rotation.y + 0.117 * side, wet: l.shoe })
    l.shoe *= 0.718
  }
  scorch(x: number, z: number, yaw: number) {
    this.mark(x, z, 0.56, 0.81, yaw, 0.012, undefined, [1, 0.254, 0.028])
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
    const list = width < 0.32 ? this.beads : this.spots
    if (list.length >= (list === this.spots ? 104 : 224)) list.shift()
    if (!normal && !magic && width > 0.12) {
      const amount = Math.min(11, width * depth * 1.48)
      for (let i = -1; i <= 1; i++) {
        const d = depth * 0.147 * i
        this.g.world.runoff.feed(x + sin(angle) * d, z + cos(angle) * d, amount * (i ? 0.229 : 0.542))
      }
    }
    list.push({ x, z, y, normal, magic, width, depth, angle, seed: Math.random() * 81, age: 0 })
  }
  burst(
    victim: Guest,
    x: number,
    z: number,
    vx: number,
    vz: number,
    power: number,
    y: number,
    normal: P,
    magic?: P,
  ) {
    const g = this.g,
      r = Math.random
    const speed = Math.hypot(vx, vz)
    const size = (magic ? 0.74 : 1) * (1.03 + 0.71 * clamp(power / 19))
    const heading = Math.atan2(vx, vz)
    const energy = 0.78 + 0.49 * clamp(power / 19)
    const distance = Math.hypot(x - g.player.x, z - g.player.z)
    const close = distance < 2.6
    if (close) g.combat.spray(0.3 + 0.59 * clamp(1 - distance / 2.6))
    g.crowd.incident({ x, z }, magic ? 0.92 : 1.24, true)
    if (!magic && y < 0.29 && normal[1] > 0.61 && power > 5 && this.shock.age > 0.05)
      this.scatter(x, z, energy, vx, vz)
    this.fragments.emit(x, y, z, normal, energy, vx, vz, !!magic)
    if (distance < 19 && r() < (magic ? 0.32 : 0.703)) {
      const reflect = 1.48 * Math.min(0, vx * normal[0] + vz * normal[2])
      this.fragments.debris.eject(
        victim,
        x + 0.14 * normal[0],
        y,
        z + 0.14 * normal[2],
        vx - reflect * normal[0],
        vz - reflect * normal[2],
      )
    }
    if (magic) {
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
    if (y < 0.09 || g.town.clear(x, z, 0.02)) {
      if (magic) this.mark(x, z, size * 1.14, size * 1.29, heading, 0.013, undefined, magic)
      const width = size * (magic ? 0.47 : 0.62)
      this.mark(x, z, width, width * (1 + clamp(speed / 18) * 0.89), heading, 0.016)
    }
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
    // Give the jets the momentum of the throw. Wall normals reflect
    // the spray back into the street. Preserve room for late hits in a group.
    const cap = light.z >= 3 ? 536 : light.z === 2 ? 350 : 186
    const total = magic ? (light.z >= 3 ? 37 : 19) : light.z >= 3 ? 123 : light.z === 2 ? 78 : 45
    const jets = magic ? 3 : light.z === 1 ? 5 : 10
    const spray = heading + r() * 0.74 - 0.37
    const dot = Math.min(0, vx * normal[0] + vz * normal[2])
    for (let i = 0; i < total; i++) {
      const jet = i < jets
      const a = i % 3 === 0 ? i * 2.399 + r() * 0.73 : spray + (i % 5) * 1.212 + r() * 0.27
      const v = (0.72 + r() ** 1.5 * (magic ? 4.7 : 6.11)) * energy
      const drift = (jet ? 0.22 : 0.07) + r() * 0.19
      const color: P = i % 4 ? [0.327 + r() * 0.19, 0.012, 0.027] : [0.25, 0.007, 0.024]
      const drop: Drop = {
        age: 0,
        jet,
        color,
        x: x + normal[0] * 0.072,
        y: Math.max(0.049, y) + 0.13 * r(),
        z: z + normal[2] * 0.072,
        vx: sin(a) * v + (vx - 1.6 * dot * normal[0]) * drift + normal[0] * 2.33,
        vz: cos(a) * v + (vz - 1.6 * dot * normal[2]) * drift + normal[2] * 2.33,
        vy: (y > 0.43 ? -1.39 : 0.58) + r() ** 1.42 * (magic ? 5.3 : 7.8) * energy + (jet ? 1.32 : 0),
        r: jet ? 0.021 + r() * 0.023 : 0.005 + r() ** 3.8 * 0.031,
      }
      if (this.drops.length < cap) this.drops.push(drop)
      else if (i < (magic ? 10 : 48)) this.drops[this.cursor++ % cap] = drop
      if (i < (magic ? 4 : 12)) {
        g.fx.spawn(
          25,
          x,
          y + 0.14,
          z,
          drop.vx * 0.48,
          0.18 + drop.vy * 0.31,
          drop.vz * 0.48,
          (close ? 0.19 : 0.29) + r() * 0.39,
          [0.408, 0.019, 0.033],
          0.3 + r() * 0.39,
          close ? 0.38 : 0.44,
        )
      }
    }
    const p = g.player
    const pan = ((x - p.x) * cos(g.yaw) - (z - p.z) * sin(g.yaw)) / Math.max(distance, 0.01)
    const strength = (magic ? 0.52 : 1) / (1 + 0.087 * distance)
    if (!magic && distance < 5) g.cam.shake = Math.max(g.cam.shake, 0.24 * strength)
    if (this.soundDelay <= 0) {
      this.soundDelay = 0.063
      g.sound.play('impact', strength, 0.52 + 0.22 * r(), pan)
      g.sound.play('pop', 0.72 * strength, 0.54 + 0.2 * r(), pan)
      if (!magic) g.sound.foley('splat', strength, pan)
    }
    for (const n of g.guests) {
      if (n.mode !== 'free') continue
      const dx = n.x - x,
        dz = n.z - z,
        d = Math.hypot(dx, dz)
      if (d > 4.2 || !g.town.sight({ x, z }, n)) continue
      if (d < 1.6) n.fear = Math.max(n.fear, 2.1)
      const f = (5 * (1 - d / 4.2)) / Math.max(d, 0.15)
      n.vx += f * dx
      n.vz += f * dz
    }
  }
  // A fully wound throw creates new targets for a follow-up grab. The
  // projectile is already gone, so it cannot collide with its own blast.
  blast(x: number, y: number, z: number) {
    const g = this.g
    const radius = 3.35
    for (const n of g.guests) {
      if (n.mode !== 'free' && n.mode !== 'ragdoll') continue
      const dx = n.x - x,
        dz = n.z - z
      const d = Math.hypot(dx, dz, n.lift + 0.53 - y)
      if (d >= radius || !g.town.sight({ x, z }, n, y + 0.08, n.lift + 0.54)) continue
      const power = 1 - d / radius
      const impulse = (1 + 6 * power) / Math.max(0.14, d)
      g.ragdolls.knock(n, dx * impulse, 2 + power * 3, dz * impulse)
    }
    const hue: P = g.towel ? [0.11, 0.82, 1] : g.leaf ? [0.19, 1, 0.43] : [1, 0.39, 0.066]
    g.reign.art.flare([x, y + 0.12, z], hue, 1.09)
    if (y < 0.94) g.reign.art.shock({ x, z }, radius, hue)
    if (y < 0.17) this.rubble.emit(x, z, radius, hue, 0.73)
    g.sound.play('impact', 0.68, 0.46)
  }
  stomp(speed: number) {
    const g = this.g,
      p = g.player
    this.shock = { x: p.x, y: p.y, z: p.z, age: 0 }
    const reach = 1.28 + 0.25 * clamp((speed - 9.8) / 2.2) + 0.13 * g.reign.tier + (g.reign.fury ? 1.16 : 0)
    let hits = 0
    if (p.y < 0.05) this.scatter(p.x, p.z, reach, p.vx * 0.45, p.vz * 0.45)
    g.sound.play('impact', 0.91, 0.52)
    g.demolition.hit(p, reach * 1.52, 2.4)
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
        const ascended = g.reign.tier >= 2
        const push = ascended && g.leaf ? -1.27 : (12 * (1 - d / 4.5)) / Math.max(0.1, d)
        g.ragdolls.knock(n, push * x, ascended && !g.leaf ? 6.59 : 3.2 + 1.9 * (1 - d / 4.5), push * z, 0.45)
        if (ascended)
          g.reign.art.bolt(
            [p.x, 0.28, p.z],
            [n.x, 0.23, n.z],
            g.towel ? [0.11, 0.82, 1] : g.leaf ? [0.24, 1, 0.49] : [1, 0.51, 0.1],
          )
        n.fear = 2.5
        n.stun = 0.62
      }
    }
    for (const b of g.props.bodies) {
      if (!g.props.loose(b)) continue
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
        g.world.christmas.enabled ? [0.83, 0.89, 0.98] : [0.83, 0.72, 0.57],
        0.42,
        0.78,
      )
    }
    if (p.y < 0.05)
      this.rubble.emit(
        p.x,
        p.z,
        reach * 1.74,
        g.towel ? [0.11, 0.82, 1] : g.leaf ? [0.21, 0.84, 0.31] : [1, 0.26, 0.026],
      )
    g.cam.shake = 0.34
    g.combat.impact(hits ? 1 : 0.26)
    this.mark(
      p.x,
      p.z,
      reach * 1.42,
      reach * 1.42,
      0,
      p.y + 0.014,
      undefined,
      g.towel ? [0.11, 0.82, 1] : g.leaf ? [0.21, 0.84, 0.31] : [1, 0.26, 0.026],
    )
    g.combat.stomp(hits)
    if (hits) {
      g.havoc.record('stomp', hits)
      this.crushed += hits
      g.points += 90 * hits
      g.say((hits > 1 ? hits + ' auf einen Streich!' : 'Plattgemacht!') + '  +' + 90 * hits, 1)
    }
  }
  private jet(d: Drop) {
    if (d.age > 0.46) return
    const { fx, camera } = this.g
    const back = Math.min(d.age, 0.048 + d.r * 0.72) * (1 - 0.61 * clamp((d.age - 0.09) * 4.7))
    const width = d.r * (1.18 - d.age * 1.95)
    const eye = camera.position
    const span = mul(unit(cross([d.vx, d.vy, d.vz], [eye.x - d.x, eye.y - d.y, eye.z - d.z])), width)
    let prev: P = [d.x, d.y, d.z]
    for (let i = 1; i <= 5; i++) {
      const t = back * (i / 5)
      const pt: P = [d.x - d.vx * t, d.y - d.vy * t - 0.5 * gravity * t * t, d.z - d.vz * t]
      fx.strip(
        pt,
        prev,
        span,
        span,
        1 - i / 5,
        1 - (i - 1) / 5,
        d.color,
        clamp((0.46 - d.age) * 6.8),
        23,
        d.age + d.r * 191,
      )
      prev = pt
    }
  }
  draw(dt: number) {
    this.g.world.runoff.update(dt, light.z)
    this.scattered = 0
    this.soundDelay -= dt
    this.fragments.draw(dt)
    this.fragments.debris.draw(dt, (x, z, r) => this.mark(x, z, r, r * 1.35, x + z))
    this.rubble.update(dt)
    this.contacts.draw(dt)
    const m = this.shock
    if (this.g.movement.diving) {
      const g = this.g,
        p = g.player
      const r = 1.48 + 0.13 * g.reign.tier + (g.reign.fury ? 1.16 : 0)
      const floor = g.town.support(p, 0.383, p.y) + 0.035
      const hue: P = g.towel ? [0.11, 0.82, 1] : g.leaf ? [0.23, 0.86, 0.46] : [1, 0.41, 0.054]
      g.fx.quad(p.x, floor, p.z, [r, 0, 0], [0, 0, r], hue, 0.69, 13, g.clock)
      for (const side of [-1, 1]) {
        const x = p.x + cos(g.yaw) * side * 0.31,
          z = p.z - sin(g.yaw) * side * 0.31
        g.fx.quad(
          x,
          p.y + 0.51,
          z,
          [0.24 * cos(g.yaw), 0, -0.24 * sin(g.yaw)],
          [0, 0.62, 0],
          hue,
          0.78,
          17,
          g.clock,
          side,
        )
      }
    }
    if (m.age < 0.4) {
      m.age += dt
      const r = 0.58 + 5.2 * (1 - (1 - clamp(m.age / 0.4)) ** 2)
      this.g.fx.quad(
        m.x,
        m.y + 0.033,
        m.z,
        [r * 0.87, 0, 0],
        [0, 0, r * 0.87],
        this.g.towel ? [0.11, 0.82, 1] : this.g.leaf ? [0.3, 0.91, 0.29] : [1, 0.36, 0.076],
        1 - clamp(m.age / 0.4),
        24,
        m.age,
        m.z,
      )
      this.g.fx.quad(m.x, m.y + 0.05, m.z, [r, 0, 0], [0, 0, r], [1, 0.81, 0.48], 0.8 - 2 * m.age, 8, r)
    }
    const { fx, camera } = this.g
    const yaw = camera.rotation.y,
      u = cos(yaw),
      w = -sin(yaw)
    for (let i = this.scuffs.length - 1; i >= 0; i--) {
      const m = this.scuffs[i]
      m.age += dt
      if (m.age >= 4.5 || !this.g.world.christmas.enabled) {
        this.scuffs.splice(i, 1)
        continue
      }
      const span = m.scale * (0.34 + 0.5 * clamp(m.age * 6)),
        a = cos(m.yaw) * span,
        b = sin(m.yaw) * span
      fx.quad(
        m.x,
        0.009,
        m.z,
        [a * 0.82, 0, -b * 0.82],
        [b, 0, a],
        [0.19, 0.224, 0.299],
        0.62 * clamp((4.5 - m.age) * 0.52),
        chip.scuff,
        m.age,
        m.x + m.z,
      )
    }
    for (const list of [this.spots, this.beads])
      for (let i = 0; i < list.length; i++) {
        const m = list[i]
        m.age += dt
        if (m.normal) {
          const [nx, , nz] = m.normal
          if (this.g.town.clear(m.x - nx * 0.045, m.z - nz * 0.045, 0.003, m.y)) {
            list.splice(i--, 1)
            continue
          }
          if (m.age < 3.7 && m.width > 0.17) {
            const reach = Math.min(m.y - 0.016, 0.44 * m.age * m.age + 0.029 * m.age)
            if (reach > 0) {
              const thickness = 0.013 + 0.012 * m.width
              fx.quad(
                m.x,
                m.y - reach * 0.5,
                m.z,
                [nz * thickness, 0, -nx * thickness],
                [0, reach * 0.52, 0],
                [0.36, 0.009, 0.023],
                0.86,
                28,
                m.age,
                m.seed,
              )
              if (reach >= m.y - 0.016 && m.age >= (m.runoff ?? 0)) {
                this.g.world.runoff.feed(m.x + nx * 0.108, m.z + nz * 0.108, m.width * 0.37)
                m.runoff = m.age + 0.17
              }
            }
          }
        }
        const life = m.magic ? 13 : list === this.beads ? 24 : 72
        if (m.age > life) {
          list.splice(i--, 1)
          continue
        }
        if (
          (m.x - camera.position.x) ** 2 + (m.z - camera.position.z) ** 2 >
          (list === this.beads ? 324 : 1444)
        )
          continue
        const spread = 1 - 0.5 * Math.exp(-m.age * 18) - 0.15 * Math.exp(-m.age * 1.78)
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
          m.magic ?? [0.42, 0.013, 0.025],
          (m.magic ? 0.84 : m.normal || m.width < 0.32 ? 0.94 : 0.92 - 0.39 * clamp((m.age - 0.21) * 1.7)) *
            clamp((life - m.age) / 5),
          m.magic ? 21 : m.normal ? 12 : 10,
          m.age,
          m.seed,
        )
      }
    for (let i = this.snow.length - 1; i >= 0; i--) {
      const m = this.snow[i]
      m.age += dt
      const life = m.big ? 7 : 3.3
      if (m.age >= life) {
        this.snow.splice(i, 1)
        continue
      }
      const a = cos(m.yaw),
        b = sin(m.yaw),
        w = m.big ? 0.118 : 0.038,
        h = m.big ? 0.228 : 0.075
      fx.quad(
        m.x,
        0.014,
        m.z,
        [a * w * m.side, 0, -b * w * m.side],
        [b * h, 0, a * h],
        [0.23, 0.281, 0.39],
        0.68 * clamp((life - m.age) * 0.63),
        27,
        m.age,
        m.z,
      )
    }
    for (let i = this.prints.length - 1; i >= 0; i--) {
      const m = this.prints[i]
      m.age += dt
      if (m.age > 15) {
        this.prints.splice(i, 1)
        continue
      }
      if ((m.x - camera.position.x) ** 2 + (m.z - camera.position.z) ** 2 > 256) continue
      const c = cos(m.angle),
        s = sin(m.angle)
      const scale = m.boot ? 2.54 : 1
      fx.quad(
        m.x,
        0.018,
        m.z,
        [c * 0.042 * scale * m.side, 0, -s * 0.042 * scale * m.side],
        [s * 0.084 * scale, 0, c * 0.084 * scale],
        [0.34, 0.009, 0.021],
        m.wet * clamp((15 - m.age) * 0.33),
        27,
        m.age,
        m.x,
      )
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]
      d.age += dt
      d.x += d.vx * dt
      d.z += d.vz * dt
      d.y += (d.vy - 0.5 * gravity * dt) * dt
      d.vy -= gravity * dt
      if (d.y > 0.018 && !this.g.town.clear(d.x, d.z, 0.014, d.y)) {
        if (d.jet) {
          const wall = this.g.town.wallAt(d)
          if (wall)
            this.mark(
              wall.x,
              wall.z,
              Math.min(wall.w, d.r * 2.4),
              Math.min(wall.h, d.r * 4.41),
              0,
              d.y,
              wall.normal,
            )
        }
        this.drops.splice(i, 1)
        continue
      }
      if (d.y <= 0.018) {
        if (d.jet) this.g.world.runoff.feed(d.x, d.z, d.r * 1.74)
        if (d.r > 0.028 && this.g.town.clear(d.x, d.z, d.r))
          this.mark(d.x, d.z, d.r * 1.48, d.r * 2.43, Math.atan2(d.vx, d.vz))
        this.drops.splice(i, 1)
        continue
      }
      if (d.jet) this.jet(d)
      const along = (d.vx * u + d.vz * w) * 0.024
      const length = Math.hypot(along, d.vy * 0.024) || 0.001
      const sx = along / length,
        sy = (d.vy * 0.024) / length
      // Limit streaks by screen-facing radius. Detached spray stays round as it slows.
      const tail = d.r + Math.min(d.r * (d.jet ? 1.26 : 1.75), length * (d.jet ? 0.29 : 0.164))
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
        d.r * 191,
      )
    }
  }
}
