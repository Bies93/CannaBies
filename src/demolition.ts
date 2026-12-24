import type { Game } from './game'
import type { Structure, Material } from './fracture'
import type { Point } from './physics'
import type Jolt from 'jolt-physics'
import { Quaternion } from '@babylonjs/core/Maths/math.vector'
import { V, clamp, cos, sin, type Mesh, type P } from './geo'
import { fireLight } from './eventLight'
import { Site, type Chunk } from './ruins'
import { Model } from './cityModel'

type Broken = { mesh: Mesh; origin: V; panel?: P; body: Jolt.Body; age: number; heavy: boolean; prev: number }
const hardness: Record<Material, number> = {
  house: Infinity,
  freight: Infinity,
  crate: 0.77,
  palm: 1.55,
  van: 2.33,
  bench: 0.87,
  shade: 0.66,
  lamp: 1.13,
  pot: 1.1,
  stall: 1.06,
  glass: 0.52,
}
const impact: Record<Material, string> = {
  house: 'timber',
  freight: 'steel',
  crate: 'timber',
  palm: 'fell',
  van: 'steel',
  bench: 'timber',
  shade: 'timber',
  lamp: 'steel',
  pot: 'impact',
  stall: 'timber',
  glass: 'shatter',
}
const dark: P = [0.098, 0.058, 0.045]
const warm: P = [1, 0.51, 0.092]
const glass: P = [0.71, 0.89, 1]

export class Demolition {
  private pieces: Broken[] = []
  private soundWait = 0
  private ash = new Map<Structure, number>()
  private scratch = new V()
  private inverse = Quaternion.Identity()
  private scars = new Map<Structure, Mesh>()
  private sites: Site[] = []
  private byStructure = new Map<Structure, Site>()
  constructor(private g: Game) {}
  private removeSite = (s: Structure) => this.toggle(s, false)
  private toss: Chunk = (mesh, pos, half, v, spin) => {
    this.reserve()
    const body = this.g.ragdolls.world.shard(pos, half, v, spin, 9)
    mesh.position.set(...pos)
    mesh.rotationQuaternion = Quaternion.Identity()
    this.pieces.push({ mesh, body, origin: new V(), panel: half, age: 0, heavy: true, prev: 0 })
  }
  private reserve() {
    const limit = [0, 12, 22, 32][this.g.world.detail]
    while (this.pieces.length >= limit) this.clear(this.pieces.shift()!)
  }
  reset() {
    for (const piece of this.pieces) this.clear(piece)
    this.pieces.length = 0
    this.ash.clear()
    if (!this.sites.length) {
      for (const s of this.g.world.structures)
        if (s.kind === 'house' || s.kind === 'freight') {
          const site = new Site(s)
          this.sites.push(site)
          this.byStructure.set(s, site)
        }
    }
    for (const site of this.sites) site.reset()
    fireLight.w = 0
    this.soundWait = 0
    for (const s of this.g.world.structures) {
      if (s.broken) this.toggle(s, true)
      s.last = undefined
      s.damage = 0
      this.scars.get(s)?.setEnabled(false)
    }
    // Restore the owners before rebuilding the shared index buffer.
    this.g.world.panes.invalidate()
    this.g.world.panes.reset()
  }
  private clear(piece: Broken) {
    this.g.ragdolls.world.retire(piece.body)
    piece.mesh.dispose()
  }
  private toggle(s: Structure, intact: boolean) {
    const g = this.g
    s.broken = !intact
    g.town.setSolid(s.walls, intact)
    g.ragdolls.world.wall(s.walls, intact)
    g.crowd.changed(s.walls)
    for (const m of s.meshes) {
      m.metadata = { broken: s.broken }
      const level = Number(m.name.slice(-1)) || 1
      m.setEnabled(intact && g.world.detail >= level)
    }
  }
  // Sample the *near face* so a wave never has to pass through its target.
  hit(p: Point, r: number, power: number, token?: object, yaw = 0, arc = 3.15, rush = false, burn = false) {
    const g = this.g
    if (!rush) {
      const { gain, pan } = g.world.panes.hit(g, p, r, yaw, arc)
      if (gain > 0 && this.soundWait <= 0) {
        g.sound.play('shatter', gain, 0.92 + 0.21 * Math.random(), pan)
        this.soundWait = 0.067
      }
    }
    for (const s of g.world.structures) {
      if (s.broken || (token && s.last === token)) continue
      const site = this.byStructure.get(s)
      if (site) {
        if (!rush) site.hit(g, p, r, power, token, yaw, arc, burn)
        continue
      }
      const o = s.walls[0],
        dx = o.x - p.x,
        dz = o.z - p.z
      if (Math.abs(dx) > o.w + o.r + r || Math.abs(dz) > o.d + o.r + r) continue
      const dx1 = dx - clamp(dx, -o.w, o.w),
        dz1 = dz - clamp(dz, -o.d, o.d)
      const len = Math.hypot(dx1, dz1)
      if (len > r + o.r) continue
      if (dx * sin(yaw) + dz * cos(yaw) < Math.hypot(dx, dz) * cos(arc) - 0.03) continue
      if (rush && power < hardness[s.kind]) continue
      const k = clamp(1 - (o.r + 0.12) / Math.max(len, 0.01))
      if (len > 0.66 && !g.town.sight(p, { x: p.x + dx1 * k, z: p.z + dz1 * k }, 1.06)) continue
      s.last = token
      s.damage += power
      const snowy = g.world.christmas.enabled && s.kind === 'pot'
      const metal = s.kind === 'van' || s.kind === 'lamp'
      const crack = s.damage >= hardness[s.kind]
      const d = Math.hypot(o.x - g.player.x, o.z - g.player.z)
      const pan = ((o.x - g.player.x) * cos(g.yaw) - (o.z - g.player.z) * sin(g.yaw)) / Math.max(0.5, d)
      if (this.soundWait <= 0 || (crack && this.soundWait < 0.041)) {
        g.sound.play(
          crack ? impact[s.kind] : metal ? 'steel' : 'impact',
          (crack ? 0.94 : 0.41) / (1 + 0.012 * d * d),
          0.88 + 0.21 * Math.random(),
          pan,
        )
        this.soundWait = crack ? 0.095 : 0.054
      }
      const col = snowy
        ? ([0.883, 0.939, 1] as P)
        : metal
          ? warm
          : s.kind === 'glass'
            ? glass
            : ([0.64, 0.414, 0.208] as P)
      for (let j = 0; j < (crack ? 21 : 8); j++) {
        const a = j * 2.4,
          r = 0.76 + Math.random() * 2.9
        g.fx.spawn(
          snowy ? 1 : metal || s.kind === 'glass' ? 2 : 3,
          p.x + dx1 * k,
          0.45 + Math.random() * 0.61,
          p.z + dz1 * k,
          sin(a) * r,
          1 + Math.random() * 3,
          cos(a) * r,
          snowy ? 0.123 + Math.random() * 0.13 : 0.035 + Math.random() * 0.089,
          col,
          0.48 + Math.random() * 0.79,
        )
      }
      if (!crack) continue
      this.toggle(s, false)
      g.crowd.incident(o, 0.93)
      g.combat.impact(0.47)
      if (metal) g.sound.play('shatter', 0.43 / (1 + 0.012 * d * d), 1.29, pan)
      const angle = Math.atan2(dx, dz)
      this.collapse(s, angle, power)
      if (!snowy) this.scatter(s, angle)
      this.ash.set(s, 0)
      for (const n of g.guests)
        if (
          n.mode === 'free' &&
          g.ragdolls.active.size < 16 &&
          Math.hypot(n.x - o.x, n.z - o.z) < 1.76 &&
          g.town.sight(o, n, 0.39)
        ) {
          g.ragdolls.knock(n, (n.x - o.x) * 2.8, 1.94, (n.z - o.z) * 2.8)
        }
    }
  }
  private collapse(s: Structure, a: number, power: number) {
    const g = this.g,
      heavy = s.kind === 'palm' || s.kind === 'van'
    for (const section of s.sections) {
      const { pivot, half, first, count } = section
      this.reserve()
      // Clone shares the geometry. Only the index range and world transform move.
      const m = s.meshes[0].clone('Trümmer', null, true)
      m.unfreezeWorldMatrix()
      m.setEnabled(true)
      m.subMeshes[0].indexStart = first
      m.subMeshes[0].indexCount = count
      m.rotationQuaternion = Quaternion.Identity()
      const v = Math.min(6, power + 1.6) * (heavy ? 0.71 : 1)
      const heading = a + (Math.random() - 0.5) * (heavy ? 1.12 : 2.13)
      const kick = heavy ? 1.2 : 3.1
      const body = g.ragdolls.world.shard(
        pivot,
        half,
        [sin(heading) * v, kick + Math.random() * 2.33, cos(heading) * v],
        [kick * cos(heading), kick * (Math.random() - 0.5), -kick * sin(heading)],
        heavy ? 16 : 4,
      )
      this.pieces.push({
        mesh: m,
        origin: new V(...pivot),
        panel: s.kind === 'van' ? half : undefined,
        body,
        age: 0,
        heavy,
        prev: 0,
      })
    }
  }
  private scatter(s: Structure, a: number) {
    let mesh = this.scars.get(s)
    if (!mesh) {
      const o = s.walls[0],
        geo = new Model()
      const steel = s.kind === 'lamp' || s.kind === 'van',
        glass = s.kind === 'glass'
      const palette = steel
        ? ['493b33', '695a50', '2d2a27']
        : glass
          ? ['609d93', 'a7c7c7', '295956']
          : ['503526', '925b34', 'ae7843']
      geo.paint(steel ? 2 : glass ? 4 : 8, () => {
        for (let i = 0; i < 26; i++) {
          const t = i * 2.4,
            r = 0.14 + 1.14 * Math.random()
          const x = o.x + sin(t) * r + sin(a) * 0.39,
            z = o.z + cos(t) * r + cos(a) * 0.39
          if (!this.g.town.clear(x, z, 0.035)) continue
          geo.at(x, 0.026 + Math.random() * 0.031, z, i * 13.307, () =>
            geo.box(
              palette[i % 3],
              0,
              0,
              0,
              (glass ? 0.21 : 0.51) * Math.random() + 0.04,
              0.025 + Math.random() * 0.041,
              0.025 + Math.random() * 0.099,
            ),
          )
        }
      })
      if (!geo.idx.length) return
      mesh = geo.mesh(this.g.scene, 'Spuren', this.g.world.streets)
      this.scars.set(s, mesh)
    }
    mesh.setEnabled(true)
  }
  draw(dt: number) {
    const g = this.g
    this.soundWait -= dt
    for (const s of g.world.structures) {
      if (this.byStructure.has(s)) continue
      const o = s.walls[0]
      if (Math.abs(o.x - g.player.x) + Math.abs(o.z - g.player.z) > 28) continue
      const w = o.w + o.r,
        d = o.d + o.r
      g.fx.quad(o.x, 0.019, o.z, [w * 1.52 + 0.11, 0, 0], [0, 0, d * 1.52 + 0.11], dark, s.broken ? 0.43 : 0.67)
      if (!s.broken && g.world.detail === 1) {
        const k = o.h * 0.44
        g.fx.quad(
          o.x + k * 0.77,
          0.016,
          o.z - k * 0.49,
          [k * 0.97, 0, -k * 0.62],
          [d * 0.57, 0, w * 0.96],
          dark,
          0.46,
        )
      }
    }
    let nearest = Infinity
    fireLight.w = 0
    for (const [s, t] of this.ash) {
      const fire = s.kind === 'van',
        o = s.walls[0]
      if (t > (fire ? 6.6 : 0.62)) {
        this.ash.delete(s)
        continue
      }
      this.ash.set(s, t + dt)
      if (fire) {
        const d = (o.x - g.player.x) ** 2 + (o.z - g.player.z) ** 2
        if (d < nearest) {
          nearest = d
          fireLight.set(
            o.x,
            0.89 + 0.12 * sin(17 * t),
            o.z,
            clamp(6.6 - t) * (1.36 + 0.19 * sin(33 * t) + 0.12 * sin(15 * t)),
          )
        }
      }
      if (Math.floor(t * 28) === Math.floor((t + dt) * 28)) continue
      const x = o.x + sin(t * 94) * 0.39,
        z = o.z + cos(t * 37) * 0.56
      g.fx.spawn(
        1,
        x,
        0.24,
        z,
        0.34,
        fire ? 1.43 : 0.63,
        0.07,
        fire ? 0.63 : 0.54,
        fire ? [0.16, 0.13, 0.12] : [0.67, 0.573, 0.49],
        fire ? 1.9 : 0.87,
        fire ? 0.65 : 0.54,
      )
      if (fire) g.fx.spawn(6, x, 0.22, z, 0.23, 1.73, 0.14, 0.67 * clamp(6.6 - t), warm, 0.52)
    }
    nearest = Math.sqrt(nearest)
    for (const site of this.sites) nearest = site.draw(g, dt, this.sites, nearest, this.toss, this.removeSite)
    g.world.panes.flush()
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const part = this.pieces[i],
        b = part.body,
        m = part.mesh
      part.age += dt
      const scale = clamp((5.5 - part.age) * 1.44)
      if (!scale) {
        this.clear(part)
        this.pieces.splice(i, 1)
        continue
      }
      const x = b.GetPosition(),
        q = b.GetRotation(),
        rot = m.rotationQuaternion!
      rot.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW())
      m.scaling.setAll(scale)
      this.scratch.copyFrom(part.origin).scaleInPlace(scale).applyRotationQuaternionInPlace(rot)
      m.position.set(x.GetX(), x.GetY(), x.GetZ()).subtractInPlace(this.scratch)
      if (part.panel) {
        // Hide only the piece clipping the near camera or crossing the
        // line to the third person hero. Its rigid body keeps moving.
        const eye = g.camera.position,
          p = g.player
        const dx = p.x - eye.x,
          dy = p.y + 1.24 - eye.y,
          dz = p.z - eye.z
        const ox = x.GetX() - eye.x,
          oy = x.GetY() - eye.y,
          oz = x.GetZ() - eye.z
        const u = g.at.mesh.layerMask
          ? clamp((ox * dx + oy * dy + oz * dz) / Math.max(0.01, dx * dx + dy * dy + dz * dz), 0, 0.94)
          : 0
        const point = this.scratch.set(dx * u - ox, dy * u - oy, dz * u - oz)
        rot.conjugateToRef(this.inverse)
        point.applyRotationQuaternionInPlace(this.inverse)
        const [w, h, d] = part.panel,
          margin = (m.isEnabled() ? 0.09 : 0.2) + (u < 0.1 ? 0.23 : 0)
        const k = scale / 0.772
        m.setEnabled(
          Math.abs(point.x) > w * k + margin ||
            Math.abs(point.y) > h * k + margin ||
            Math.abs(point.z) > d * k + margin,
        )
      }
      if (x.GetY() < 1.25) g.fx.shadow(x.GetX(), x.GetZ(), (part.heavy ? 1.59 : 0.79) * scale, x.GetY() * 0.55)
      const vy = b.GetLinearVelocity().GetY()
      if (part.prev < -3.6 && vy > -0.61 && part.age > 0.17) {
        const dist = Math.hypot(x.GetX() - g.player.x, x.GetZ() - g.player.z)
        if (dist < 11 && this.soundWait <= 0) {
          g.sound.play('impact', 0.42 / (1 + 0.047 * dist * dist), part.heavy ? 0.59 : 1.13)
          this.soundWait = 0.067
        }
      }
      part.prev = vy
    }
  }
}
