import type { Game } from './game'
import type { Structure, Material } from './fracture'
import type { Point } from './physics'
import type Jolt from 'jolt-physics'
import { Quaternion } from '@babylonjs/core/Maths/math.vector'
import { V, clamp, cos, sin, type Mesh, type P } from './geo'
import { fireLight } from './eventLight'
import type { Building } from './building'
import { Site, type Chunk } from './ruins'
import { Model, type PieceRole } from './cityModel'

const wheelAxis = new Quaternion(0, 0, -Math.SQRT1_2, Math.SQRT1_2)
type Broken = {
  role?: PieceRole
  mass: number
  radius: number
  contactAfter: number
  mesh: Mesh
  origin: V
  panel?: P
  body: Jolt.Body
  age: number
  heavy: boolean
  prev: number
}
const massByRole: Partial<Record<PieceRole, number>> = {
  tyre: 7,
  head: 2.9,
  snow: 7.6,
  fruit: 0.19,
  hat: 0.46,
  canopy: 1.5,
  twig: 0.17,
}
const hardness: Record<Material, number> = {
  house: Infinity,
  freight: 2.45,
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
  private flex = new Map<Structure, { age: number; lever: number; dx: number; dz: number }>()
  private ash = new Map<Structure, number>()
  private scratch = new V()
  private inverse = Quaternion.Identity()
  private edges = new Map<Structure, Mesh>()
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
    this.pieces.push({
      mesh,
      body,
      origin: new V(),
      panel: half,
      age: 0,
      heavy: true,
      prev: 0,
      mass: 9,
      radius: Math.min(0.38, Math.max(...half)),
      contactAfter: 0.06,
    })
  }
  private reserve() {
    const limit = [0, 12, 22, 32][this.g.world.detail]
    while (this.pieces.length >= limit) {
      // Cull small fruit before evicting large, still-falling beams.
      const i = this.pieces.findIndex((q) => q.role === 'fruit' || q.age > 4)
      this.clear(this.pieces.splice(Math.max(0, i), 1)[0])
    }
  }
  reset() {
    for (const piece of this.pieces) this.clear(piece)
    this.pieces.length = 0
    for (const s of this.flex.keys()) this.straighten(s)
    this.flex.clear()
    this.ash.clear()
    if (!this.sites.length) {
      for (const s of this.g.world.structures)
        if (s.kind === 'house') {
          const site = new Site(s)
          this.sites.push(site)
          this.byStructure.set(s, site)
        }
    }
    for (const site of this.sites) {
      site.reset()
      if (site.s.bay?.id === 0) site.s.bay.frame.reset()
    }
    fireLight.w = 0
    this.soundWait = 0
    for (const s of this.g.world.structures) {
      if (s.sibling) this.straighten(s)
      if (s.broken) this.toggle(s, true)
      s.last = undefined
      s.damage = 0
      this.edges.get(s)?.setEnabled(false)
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
  private straighten(s: Structure) {
    for (const m of s.meshes) {
      m.position.setAll(0)
      m.rotation.setAll(0)
      m.freezeWorldMatrix()
    }
  }
  private flexAt(s: Structure, dx: number, dz: number, force: number) {
    const len = Math.max(0.01, Math.hypot(dx, dz))
    const lever = Math.min(1, force / hardness[s.kind]) * (s.kind === 'van' ? 0.076 : 0.124)
    this.flex.set(s, { age: 0, dx: dx / len, dz: dz / len, lever })
    for (const m of s.meshes) m.unfreezeWorldMatrix()
  }
  private flexStep(dt: number) {
    for (const [s, v] of this.flex) {
      v.age += dt
      const o = s.walls[0],
        a = v.age
      const settle = s.kind === 'van' && s.sibling?.broken ? Math.sign(s.sibling.walls[0].z - o.z) * 0.119 : 0
      if (a > 0.79 && !settle) {
        this.straighten(s)
        this.flex.delete(s)
        continue
      }
      const sway = v.lever * Math.sin(a * 17) * Math.exp(-a * 6)
      const pitch = v.dz * sway + settle * (1 - Math.cos(13 * a) * Math.exp(-a * 5.7)),
        roll = -v.dx * sway
      // Suspension and the intact axle stay at the local pivot.
      const x = cos(roll) * o.x,
        y = sin(roll) * o.x
      for (const m of s.meshes) {
        m.rotation.set(pitch, 0, roll)
        m.position.set(
          o.x - x,
          o.z * sin(pitch) - y * cos(pitch) - Math.abs(sway) * 0.38,
          o.z - o.z * cos(pitch) - y * sin(pitch),
        )
        if (a > 0.79) m.freezeWorldMatrix()
      }
      if (a > 0.79) this.flex.delete(s)
    }
  }
  // Sample the *near face* so a wave never has to pass through its target.
  hit(
    p: Point & { y?: number },
    r: number,
    power: number,
    token?: object,
    yaw = 0,
    arc = 3.15,
    rush = false,
    burn = false,
  ) {
    const g = this.g
    if (!rush) {
      const { gain, pan } = g.world.panes.hit(g, p, r, yaw, arc)
      if (gain > 0 && this.soundWait <= 0) {
        g.sound.play('shatter', gain, 0.92 + 0.21 * Math.random(), pan)
        this.soundWait = 0.067
      }
    }
    // A wide wave or one sustained beam may hit a facade repeatedly in a
    // frame. Resolve only the closest exposed section of each building.
    const paired = new Set<Structure>()
    const strikes = new Map<Building, NonNullable<ReturnType<Site['project']>>>()
    for (const s of g.world.structures) {
      if (s.broken || paired.has(s) || (token && s.last === token)) continue
      const site = this.byStructure.get(s)
      if (site) {
        const frame = s.bay?.frame
        if (rush || (token && frame?.last === token)) continue
        const hit = site.project(g, p, r, yaw, arc)
        if (!hit) continue
        if (frame) {
          if (hit.range < (strikes.get(frame)?.range ?? Infinity)) strikes.set(frame, hit)
        } else {
          s.last = token
          site.damage(g, hit.at, power, burn)
        }
        continue
      }
      const o = s.walls[0],
        dx = o.x - p.x,
        dz = o.z - p.z
      if (Math.abs(dx) > o.w + o.r + r || Math.abs(dz) > o.d + o.r + r) continue
      const dx1 = dx - clamp(dx, -o.w, o.w),
        dz1 = dz - clamp(dz, -o.d, o.d)
      const len = Math.hypot(dx1, dz1)
      const height = p.y ?? 0
      if (Math.hypot(Math.max(0, len - o.r), Math.max(0, height - o.h)) > r) continue
      const other = s.sibling
      if (other && !other.broken) {
        const second = other.walls[0]
        if (Math.hypot(second.x - p.x, second.z - p.z) < Math.hypot(dx, dz) - 0.0001) continue
      }
      if (dx1 * sin(yaw) + dz1 * cos(yaw) < len * cos(arc) - 0.03) continue
      if (rush && power < hardness[s.kind]) continue
      const k = clamp(1 - (o.r + 0.12) / Math.max(len, 0.01))
      if (
        len > 0.66 &&
        !g.town.sight(
          p,
          { x: p.x + dx1 * k, z: p.z + dz1 * k },
          height || 1.06,
          clamp(height || 1.06, 0.12, o.h),
        )
      )
        continue
      if (other) {
        paired.add(other)
        other.last = token
      }
      s.last = token
      s.damage += power
      const snowy = g.world.christmas.enabled && s.kind === 'pot'
      const metal = s.kind === 'van' || s.kind === 'freight' || s.kind === 'lamp'
      const crack = s.damage >= (snowy ? 0.69 : hardness[s.kind])
      const px = p.x + dx1 * k,
        pz = p.z + dz1 * k
      const py = clamp(height || 0.94, 0.12, o.h)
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
          px,
          py + (Math.random() - 0.5) * 0.42,
          pz,
          sin(a) * r,
          1 + Math.random() * 3,
          cos(a) * r,
          snowy ? 0.123 + Math.random() * 0.13 : 0.035 + Math.random() * 0.089,
          col,
          0.48 + Math.random() * 0.79,
        )
      }
      if (!crack) {
        this.flexAt(s, dx, dz, power)
        continue
      }
      if (this.flex.delete(s) || other) this.straighten(s)
      this.toggle(s, false)
      if (other && !other.broken) {
        this.flexAt(other, dx, dz, power * 0.49)
        this.frayedEdge(other)
      }
      g.crowd.incident(o, 0.93)
      g.combat.impact(0.47)
      if (metal && s.kind !== 'freight') g.sound.play('shatter', 0.43 / (1 + 0.012 * d * d), 1.29, pan)
      const angle = Math.hypot(dx1, dz1) > 0.01 ? Math.atan2(dx1, dz1) : Math.atan2(dx, dz)
      this.collapse(s, angle, power, [px, py, pz])
      if (!snowy) this.scatter(s, angle)
      if (!snowy) this.ash.set(s, 0)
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
    for (const [frame, { site, at }] of strikes) {
      frame.last = token
      site.damage(g, at, power, burn)
    }
  }
  private collapse(s: Structure, a: number, power: number, hit: P) {
    const g = this.g
    const metal = s.kind === 'van' || s.kind === 'freight',
      pole = s.kind === 'palm' || s.kind === 'lamp'
    const forward = sin(a),
      side = cos(a)
    let fruit = 0
    for (const { pivot, half, first, count, role } of s.sections) {
      if (role === 'base') continue
      if (role === 'fruit' && fruit++ >= g.world.detail + 1) {
        g.fx.spawn(
          3,
          ...pivot,
          forward * 1.7,
          1.3 + Math.random(),
          side * 1.7,
          0.086,
          [0.95, 0.41, 0.097],
          0.84,
        )
        continue
      }
      this.reserve()
      const m = s.meshes[0].clone('Trümmer', null, true)
      m.unfreezeWorldMatrix()
      m.setEnabled(true)
      m.subMeshes[0].indexStart = first
      m.subMeshes[0].indexCount = count
      m.rotationQuaternion = Quaternion.Identity()
      const [x, y, z] = pivot,
        [w, h, d] = half
      const wheel = role === 'tyre'
      const light = role === 'hat' || role === 'twig' || role === 'fruit' || role === 'canopy'
      // The impulse acts at the contact, not at every part's centre. Heavy
      // fragments settle near the cut, loose fittings keep more of the kick.
      const mass =
        (role && massByRole[role]) ??
        clamp(w * h * d * 8 * (metal ? 23 : pole ? 8 : 4.7), metal ? 9 : pole ? 6 : 1.04, metal ? 36 : 17)
      const rx = x - hit[0],
        ry = y - hit[1],
        rz = z - hit[2]
      const falloff = 1 / (1 + Math.hypot(rx, ry, rz) * 0.38)
      const speed = clamp(((power + 1.57) * falloff * 2.85) / Math.sqrt(mass + 0.93), 0.32, 8)
      const radial = 0.76 * falloff * clamp(power, 0.52, 2.44)
      const velocity: P = [
        forward * speed + rx * radial,
        speed * (light ? 0.71 : metal ? 0.23 : 0.45) + 0.43,
        side * speed + rz * radial,
      ]
      // Angular response from the lever arm cross impulse. Give the
      // canopy drag and the tree crown a long, low tumble.
      const gain = Math.min(6, speed * 0.97) / (0.28 + w * w + h * h + d * d)
      const spin: P = [
        clamp(-ry * side * gain, -7, 7),
        clamp((rx * side - rz * forward) * gain, -8, 8),
        clamp(ry * forward * gain, -7, 7),
      ]
      if (wheel) {
        velocity[0] += Math.sign(x - s.walls[0].x) * 2.1
        velocity[2] += Math.sign(z - s.walls[0].z) * 2.39
        spin[0] = velocity[2] / h
        spin[2] *= 0.14
      } else if (pole) {
        const tip = 1.94 + power * 0.27
        spin[0] = side * tip
        spin[2] = -forward * tip
        velocity[1] = 0.32
      } else if (light) {
        spin[0] += side * 4.29
        spin[2] -= forward * 4.29
        if (role === 'hat') velocity[1] += 1.75
      }
      const body = g.ragdolls.world.shard(pivot, half, velocity, spin, mass, role)
      this.pieces.push({
        mesh: m,
        origin: new V(...pivot),
        mass,
        radius: clamp(Math.cbrt(w * h * d), 0.15, 0.64),
        contactAfter: 0.06,
        panel: Math.max(w, h, d) > 0.49 ? half : undefined,
        role,
        body,
        age: 0,
        heavy: mass >= 6,
        prev: 0,
      })
    }
  }
  // Active ragdolls already collide in Jolt. Walkers and pickup objects use
  // separate controllers, so transfer an impulse once they meet fast rubble.
  private contact(part: Broken, x: number, y: number, z: number, vx: number, vy: number, vz: number) {
    if (y > 2.1 || part.age < part.contactAfter || part.mass < 1.6) return
    const speed2 = vx * vx + vy * vy + vz * vz
    if (speed2 < 6.25) return
    const g = this.g,
      r = part.radius
    for (const b of g.props.bodies) {
      const dx = b.x - x,
        dz = b.z - z,
        dy = b.y - y,
        reach = r + b.r
      if (dx * dx + dz * dz + dy * dy > reach * reach || !g.props.loose(b) || b.hit > 0) continue
      const d = Math.max(0.01, Math.hypot(dx, dy, dz))
      const closing = ((vx - b.vx) * dx + (vy - b.vy) * dy + (vz - b.vz) * dz) / d
      if (closing < 1.1) continue
      const impulse = Math.min(11, (closing * (1 + b.spec.bounce) * part.mass) / (part.mass + b.spec.mass))
      const k = impulse / d
      b.vx += dx * k
      b.vy += dy * k
      b.vz += dz * k
      b.spin += k * (vx * dz - vz * dx) * 0.18
      b.tilt = Math.PI / 2
      b.angle = Math.atan2(b.vx, b.vz)
      b.kicked = 1.27
      b.hit = 0.16
      const back = -k * b.spec.mass
      g.ragdolls.world.push(part.body, dx * back, dy * back, dz * back)
      g.props.breakOnImpact(b, closing)
      part.contactAfter = part.age + 0.12
      return
    }
    if (speed2 < 11 || g.ragdolls.active.size >= 14) return
    for (const n of g.guests) {
      if (n.mode !== 'free' || n.stun > 0) continue
      const dx = n.x - x,
        dz = n.z - z,
        reach = r + n.size * 0.17
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue
      const dy = clamp(y, n.lift + 0.18 * n.size, n.lift + 1.02 * n.size) - y
      if (dx * dx + dy * dy + dz * dz > reach * reach || vx * dx + vy * dy + vz * dz <= 0) continue
      const k = Math.min(1.48, (part.mass / (part.mass + 2.7)) * 1.35)
      n.stun = 0.6
      g.ragdolls.knock(n, vx * k, Math.min(3.2, 0.74 + Math.abs(vy) * 0.36), vz * k, (y - n.lift) / n.size)
      g.ragdolls.world.push(part.body, -vx * k, -vy * k, -vz * k)
      part.contactAfter = part.age + 0.24
      break
    }
  }
  private frayedEdge(s: Structure) {
    let edge = this.edges.get(s)
    if (!edge) {
      const o = s.walls[0],
        n = s.sibling!.walls[0],
        vehicle = s.kind !== 'stall'
      const m = new Model()
      m.at((o.x + n.x) / 2, 0, (o.z + n.z) / 2, Math.atan2(n.x - o.x, n.z - o.z), () => {
        if (vehicle) {
          m.paint(2, () => {
            m.box('392e29', 0, 0.64, 0.043, 1.843, 0.47, 0.105)
            for (const dir of [-1, 1]) {
              const x = dir * 0.86
              m.box('433a33', x, 0.45, 0.09, 0.121, 0.11, 0.43)
              for (let j = 0; j < 7; j++) {
                const y = 0.42 + 0.116 * j,
                  l = 0.1 + Math.random() * 0.32
                const a: P = [dir * 1.003, y, -0.032],
                  b: P = [dir * 0.996, y + 0.148, -0.06],
                  tip: P = [x + dir * Math.random() * 0.16, y - 0.09 + Math.random() * 0.26, l]
                m.face('927764', [a, b, tip])
                m.face('433e38', [b, a, tip])
              }
              for (let j = 0; j < 3; j++) {
                let last: P = [x, 1.11 - j * 0.051, 0]
                for (let k = 1; k <= 8; k++) {
                  const t = k / 8,
                    next: P = [
                      x - dir * 0.34 * t,
                      1.11 - j * 0.051 - 0.73 * t * t,
                      0.25 * Math.sin(t * 2.7) + t * j * 0.068,
                    ]
                  m.rod(j === 1 ? '973c2d' : '211f1f', last, next, 0.017, 0.014, 5)
                  last = next
                }
              }
            }
          })
        } else {
          m.paint(5, () => {
            m.box('422e24', 0, 0.48, -0.023, 1.073, 0.85, 0.046)
            for (const dir of [-1, 1]) {
              for (let i = 0; i < 6; i++) {
                const y = 0.15 + 0.144 * i
                m.rod(
                  '865531',
                  [dir * 0.531, y, -0.031],
                  [dir * 0.573, y - 0.07, 0.05 + Math.random() * 0.28],
                  0.062,
                  0.014,
                  5,
                )
              }
              m.rod('745032', [dir * 0.52, 2.14, -0.47], [dir * 0.493, 1.68, 0.14], 0.063, 0.031, 6)
            }
          })
        }
      })
      edge = m.mesh(this.g.scene, 'Abgerissene Verbindungen', this.g.world.streets)
      edge.parent = s.meshes[0]
      this.edges.set(s, edge)
    }
    edge.setEnabled(true)
  }
  private scatter(s: Structure, a: number) {
    let mesh = this.scars.get(s)
    if (!mesh) {
      const o = s.walls[0],
        geo = new Model()
      const steel = s.kind === 'lamp' || s.kind === 'van' || s.kind === 'freight',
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
    if (dt) this.flexStep(dt)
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
    for (const site of this.sites)
      nearest = site.draw(g, dt, this.byStructure, nearest, this.toss, this.removeSite)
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
      if (part.role === 'tyre') rot.multiplyInPlace(wheelAxis)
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
      if (x.GetY() < 1.25)
        g.fx.shadow(
          x.GetX(),
          x.GetZ(),
          (part.role === 'fruit' ? 0.18 : part.heavy ? 1.39 : 0.73) * scale,
          x.GetY() * 0.55,
        )
      const velocity = b.GetLinearVelocity(),
        vy = velocity.GetY()
      if (dt && part.age < 2.4)
        this.contact(part, x.GetX(), x.GetY(), x.GetZ(), velocity.GetX(), vy, velocity.GetZ())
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
