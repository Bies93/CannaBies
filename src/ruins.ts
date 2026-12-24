import type { Game } from './game'
import type { Structure } from './fracture'
import { Model, timber, pair } from './cityModel'
import { beam, brick, iron, roughStone } from './cityCraft'
import { bounds } from './layout'
import { clamp, cos, sin, rng, type Mesh, type P } from './geo'
import { dist, type Point } from './physics'
import { fireLight } from './eventLight'

type Strike = Point & { nx: number; nz: number; y: number }
export type Chunk = (mesh: Mesh, pos: P, size: P, speed: P, spin: P) => void
const dust: P = [0.49, 0.395, 0.312],
  coal: P = [0.085, 0.066, 0.061],
  flame: P = [1, 0.4, 0.064],
  flash: P = [1, 0.84, 0.37]
const rand = Math.random

// A waterfront lodge has several collision boxes, plus balcony fixtures.
// All the bays, signs and the rear storefront fall together.
export class Site {
  private faces
  private x: number
  private z: number
  private width: number
  private depth: number
  private h: number
  private steel: boolean
  private strength: number
  private origin?: Strike
  private ruin?: Mesh
  private cracks?: Mesh
  private fall = 0
  private heat = 0
  private age = 0
  private tick = 0
  private spread = false
  constructor(readonly s: Structure) {
    this.faces = s.walls.filter((o) => o.kind === 'building')
    const left = Math.min(...this.faces.map((o) => o.x - o.w)),
      right = Math.max(...this.faces.map((o) => o.x + o.w))
    const near = Math.min(...this.faces.map((o) => o.z - o.d)),
      far = Math.max(...this.faces.map((o) => o.z + o.d))
    this.x = (left + right) / 2
    this.z = (near + far) / 2
    this.width = (right - left) / 2
    this.depth = (far - near) / 2
    this.h = Math.max(...this.faces.map((o) => o.h))
    this.steel = s.kind === 'freight'
    this.strength = this.steel ? 2.45 : this.depth > 8 ? 7.2 : 5.25
  }
  private restorePose() {
    for (const m of this.s.meshes) {
      m.position.setAll(0)
      m.rotation.setAll(0)
      m.freezeWorldMatrix()
    }
  }
  reset() {
    if (this.fall) this.restorePose()
    this.s.collapsing = false
    this.cracks?.dispose()
    this.cracks = undefined
    this.ruin?.setEnabled(false)
    this.origin = undefined
    this.age = this.tick = this.fall = this.heat = 0
    this.spread = false
  }
  // Sample the nearest exposed bay rather than aiming at the centre of a
  // 21-metre building. Projectiles already touching the wall use a short ray.
  hit(
    g: Game,
    p: Point,
    r: number,
    power: number,
    token: object | undefined,
    yaw: number,
    arc: number,
    burn: boolean,
  ) {
    if (this.fall || Math.abs(this.x - p.x) > this.width + r || Math.abs(this.z - p.z) > this.depth + r) return
    let best: Strike | undefined,
      range = r + 0.001
    for (const o of this.faces) {
      const x = clamp(p.x, o.x - o.w, o.x + o.w),
        z = clamp(p.z, o.z - o.d, o.z + o.d)
      const dx = p.x - x,
        dz = p.z - z,
        d = Math.hypot(dx, dz)
      if (d > range || -dx * sin(yaw) - dz * cos(yaw) < d * cos(arc) - 0.07) continue
      const side = Math.abs(p.x - o.x) - o.w > Math.abs(p.z - o.z) - o.d
      const nx = d > 0.001 ? dx / d : side ? Math.sign(p.x - o.x) : 0
      const nz = d > 0.001 ? dz / d : side ? 0 : Math.sign(p.z - o.z)
      const point = {
        x: x + nx * 0.17,
        z: z + nz * 0.17,
        nx,
        nz,
        y: clamp((p as Point & { y?: number }).y || 1.35, 0.72, o.h - 0.18),
      }
      if (d > 0.46 && !g.town.sight(p, point, 1.35)) continue
      best = point
      range = d
    }
    if (!best) return
    this.s.last = token
    this.damage(g, best, power, burn)
  }
  private damage(g: Game, at: Strike, power: number, burn: boolean) {
    const s = this.s
    s.damage += power
    this.origin = at
    const scale = clamp(s.damage / this.strength)
    if (!this.steel && (burn || scale >= 0.58)) this.heat = Math.max(this.heat, 0.01)
    const v = 1 / (1 + 0.017 * dist(at, g.player) ** 2)
    g.sound.play(this.steel ? 'steel' : 'timber', v * 0.78, 1.09 - scale * 0.45)
    this.spray(g, at, 0.75 + scale, false)
    g.crowd.incident(at, 0.8)
    if (scale >= 1) this.begin(g)
    else {
      this.cracks?.dispose()
      this.cracks = this.scar(g, at, scale)
    }
  }
  private scar(g: Game, p: Strike, scale: number) {
    const m = new Model(),
      random = rng(317)
    m.at(p.x, p.y, p.z, Math.atan2(p.nx, p.nz), () => {
      // Split, blackened battens fan out from a punched-in patch of wall.
      for (let j = 0; j < 12; j++) {
        const a = j * 2.4,
          r = (0.24 + random() * 0.49) * (0.65 + scale)
        const x = sin(a) * r,
          y = cos(a) * r
        const base: P = [x * 0.21, y * 0.21, 0.025]
        beam(
          m,
          j % 4 ? '271e1d' : '49372d',
          base,
          [x, y, 0.026 + random() * 0.07],
          0.037 + random() * 0.069,
          0.049,
          this.steel ? iron : timber,
        )
        m.rod('1e1713', [x, y, 0.029], [x * 1.65 + random() * 0.2, y * 1.65, 0.013], 0.023, 0.003, 4)
      }
    })
    return m.mesh(g.scene, 'Bruchstelle', g.world.streets)
  }
  private begin(g: Game) {
    this.fall = 0.001
    this.s.collapsing = true
    this.cracks?.dispose()
    this.cracks = undefined
    for (const m of this.s.meshes) m.unfreezeWorldMatrix()
    const near = dist(g.player, this.origin!)
    if (near < 12) g.combat.impact(0.55)
    g.sound.play(this.steel ? 'steel' : 'fell', 1 / (1 + 0.009 * near * near), 0.7)
    // The glass index buffer is shared. Remove only this building's panes.
    g.world.panes.invalidate()
  }
  private drop(k: number) {
    const angle = (this.x > 0 ? 1 : -1) * k * 0.086
    const c = cos(angle),
      s = sin(angle)
    for (const m of this.s.meshes) {
      // Rotate about the building, not the world origin. Trim and signs
      // shear off first while the heavy roof follows a gravity curve.
      const slip = m.name.endsWith(' 1') ? 0 : Math.min(1, k * 3) * 0.84
      m.rotation.z = angle
      m.position.set(
        this.x * (1 - c) + 0.04 * sin(44 * k),
        -this.x * s - k * (this.h + 2.6) - slip,
        0.059 * sin(33 * k),
      )
    }
  }
  private spray(g: Game, p: Strike, size: number, collapse: boolean) {
    const n = (g.world.detail + 1) * (collapse ? 9 : 4)
    for (let i = 0; i < n; i++) {
      const drift = (rand() - 0.5) * 5,
        kick = rand() * 3.2
      const t = collapse ? (rand() - 0.5) * 6 : 0
      const smoke = i % 3 === 0
      g.fx.spawn(
        smoke ? 1 : this.steel ? 2 : 3,
        p.x + p.nz * t,
        collapse ? rand() * 1.7 : p.y,
        p.z - p.nx * t,
        drift * p.nz + p.nx * kick,
        rand() * 3 + 0.9,
        -drift * p.nx + p.nz * kick,
        size * (smoke ? 0.31 + rand() * 0.27 : 0.023 + rand() * 0.054),
        smoke ? dust : this.steel ? flash : [0.54, 0.29, 0.14],
        smoke ? 1.26 : 0.79,
        smoke ? 0.51 : 1,
      )
    }
  }
  private scatter(g: Game, p: Strike, toss: Chunk) {
    const n = 2 + g.world.detail * 2
    for (let i = 0; i < n; i++) {
      const m = new Model(),
        a = (i + 0.5) / n - 0.5
      const plank = i % 2 && !this.steel
      const half: P = plank ? [0.62, 0.087, 0.112] : this.steel ? [0.45, 0.062, 0.34] : [0.226, 0.113, 0.149]
      const [w, h, d] = half
      m.paint(plank ? timber : this.steel ? iron : brick, () => {
        m.box(plank ? '805537' : this.steel ? '694634' : 'a37e65', 0, 0, 0, 2 * w, 2 * h, 2 * d)
        if (this.steel || plank)
          for (const l of pair) m.box('392b25', 0, h, d * l * 0.67, w * 1.92, 0.033, 0.039)
        else m.box('655447', 0, h, 0, w * 1.93, 0.027, d * 1.8)
      })
      const x = p.x + p.nz * a * 4 + p.nx * 0.36,
        z = p.z - p.nx * a * 4 + p.nz * 0.36
      const speed = 1.5 + rand() * 2.2
      toss(
        m.mesh(g.scene, 'Bauschutt', g.world.streets),
        [x, 1.6 + rand() * 1.19, z],
        half,
        [speed * p.nx + a * 4 * p.nz, 1.5 + rand() * 3, speed * p.nz - a * 4 * p.nx],
        [rand() * 7, 4 * a, -3 + rand() * 7],
      )
    }
  }
  // One cached mesh per fallen building. Tall jagged walls belong only on the
  // non-playable map edge. The lobby and the rear passage stay walkable.
  private debris(g: Game) {
    const m = new Model(),
      random = rng(424 + Math.round(this.x * 89 + this.z * 43))
    const side = Math.abs(this.x) > bounds.x
    const edge = side || this.z < bounds.z0
    const yaw = side ? Math.sign(this.x) * Math.PI * 0.5 : this.z < bounds.z0 ? Math.PI : 0
    const w = side ? this.depth : this.width,
      d = side ? this.width : this.depth
    m.at(this.x, 0, this.z, yaw, () => {
      m.paint(roughStone, () => {
        m.box('4a3d32', 0, 0.003, 0, 2 * w, 0.054, 2 * d)
        if (!edge && !this.steel) {
          // Jagged corners, split rafters and exposed bolts frame the two
          // traversable entrances, leaving the central aisle free.
          for (const u of pair)
            for (const v of pair) {
              const x = u * (w - 0.31),
                z = v * (d - 0.37)
              m.box('524238', x, 0.12, z, 0.62, 0.24, 0.55)
              m.box('2d2822', x, 0.31, z, 0.31, 0.53, 0.24)
              beam(m, '362923', [x, 0.24, z], [x - u * 0.23, 0.55 + random() * 0.43, z - v * 0.18], 0.139, 0.21)
              beam(m, '6c4a31', [x, 0.48, z], [x - u * 0.13, 0.09, z - v * 1.94], 0.136, 0.235)
              for (let j = 0; j < 7; j++) {
                const r = random(),
                  height = 0.08 + (1 - r) * random() * 0.23
                m.box(
                  j % 2 ? '7f644e' : '3e3029',
                  x - u * 0.37 * random(),
                  height * 0.5,
                  z - v * r * 1.69,
                  0.31,
                  height,
                  0.23,
                )
              }
            }
        }
        if (edge) {
          m.box('302a28', 0, 0.21, -d + 0.76, 2 * w, 0.5, 2.38)
          for (let j = 0; j < 14; j++) {
            const h = 0.5 + Math.pow(Math.abs(j - 6.5) / 6.5, 2) * 2.34 + random() * 0.64
            const x = ((j - 6.5) * w) / 7
            m.box(j % 3 ? '59493c' : '6b594a', x, h / 2, -d + 1.23, w / 6.92, h, 0.48 + random() * 0.5)
            if (j % 3)
              m.rod('31231f', [x, h, -d + 1.23], [x + random() * 0.32, h + 0.6, -d + 1.08], 0.032, 0.021, 5)
          }
        }
      })
      const n = edge ? 55 : Math.ceil(w * d * 4)
      for (let i = 0; i < n; i++) {
        const x = (random() - 0.5) * w * 2,
          z = edge ? -d - 0.04 - random() * 0.58 : (random() - 0.5) * d * 2
        const long = i % 5 === 0
        m.at(x, 0.03, z, random() * 6.28, () =>
          m.paint(this.steel ? iron : long ? timber : brick, () => {
            const h = 0.033 + random() * (edge ? 0.14 : 0.071)
            m.box(
              this.steel ? '614a40' : long ? '513328' : i % 3 ? '83634e' : '423631',
              0,
              h * 0.5,
              0,
              long ? 0.84 + random() * 0.63 : 0.18 + random() * 0.28,
              h,
              0.1 + random() * 0.15,
            )
          }),
        )
      }
    })
    return m.mesh(g.scene, 'Brandruine', g.world.streets)
  }
  private fire(g: Game, p: Strike, dt: number) {
    const t = this.age,
      k = this.s.broken ? clamp((5.5 - t) * 0.5) : 1
    const count = g.world.detail + 2
    const emit = this.tick <= 0
    if (emit) this.tick = 0.082
    const height = this.s.broken ? 0.26 : Math.min(2.92, p.y + this.heat * 0.5)
    for (let i = 0; i < count; i++) {
      const a = i * 4.74,
        left = sin(a) * (0.45 + clamp(this.heat * 0.57) * 2.04)
      const x = p.x + p.nz * left + p.nx * 0.19,
        z = p.z - p.nx * left + p.nz * 0.19
      const y = height * (0.78 + 0.23 * cos(a)) + 0.19
      const r = (0.64 + 0.19 * sin(t * 16 + a) + 0.13 * cos(t * 25 + a)) * k
      g.fx.quad(
        x,
        y,
        z,
        [cos(g.yaw) * r * 1.29, 0, -sin(g.yaw) * r * 1.29],
        [0.103 * sin(a + t * 7), r * 1.69, 0],
        flame,
        0.97 * k,
        17,
        t * 0.71,
        a,
      )
      if (!emit) continue
      g.fx.spawn(6, x, y - 0.23, z, 0.12, 2 + rand(), 0.12, r, flash, 0.45)
      g.fx.spawn(1, x, y + 0.23, z, 0.53, 1.81 + rand(), 0.11, 0.54 * k, coal, 1.8, 0.61)
      g.fx.spawn(2, x, y, z, rand() - 0.4, 2 + rand() * 2.1, rand() - 0.5, 0.029 * k, flame, 1.16)
    }
    this.tick -= dt
  }
  draw(g: Game, dt: number, sites: Site[], nearest: number, toss: Chunk, remove: (s: Structure) => void) {
    const p = this.origin
    if (!this.s.broken && g.world.detail === 1) {
      g.fx.quad(this.x, 0.019, this.z, [this.width * 1.42, 0, 0], [0, 0, this.depth * 1.4], coal, 0.73)
    }
    if (!p || !dt || (this.s.broken && this.age >= 5.5)) return nearest
    this.age += dt
    if (this.heat && !this.s.broken && !this.fall) {
      this.heat += dt
      this.s.damage += dt * this.strength * 0.162
      // A fire can cross just one party wall. A stray spark cannot empty the map.
      if (!this.spread && this.heat > 1.3) {
        this.spread = true
        for (const target of sites) {
          if (target === this || target.steel || target.s.broken || target.heat || target.fall) continue
          const gap = Math.max(
            Math.abs(this.x - target.x) - this.width - target.width,
            Math.abs(this.z - target.z) - this.depth - target.depth,
          )
          if (gap > 0.4) continue
          // Keep the new flames on the exposed side of this row.
          const x = clamp(p.x, target.x - target.width, target.x + target.width)
          const z = clamp(p.z, target.z - target.depth, target.z + target.depth)
          target.spread = true
          target.damage(g, { ...p, x: x + p.nx * 0.18, z: z + p.nz * 0.18 }, 0.81, true)
          break
        }
      }
      if (this.s.damage >= this.strength) this.begin(g)
    }
    if (this.fall) {
      const previous = this.fall
      this.fall += dt / (this.steel ? 0.52 : 1.04)
      if (this.fall >= 1) {
        this.fall = 0
        this.age = 0
        this.s.collapsing = false
        remove(this.s)
        this.restorePose()
        this.ruin ??= this.debris(g)
        this.ruin.setEnabled(true)
        this.scatter(g, p, toss)
        this.spray(g, p, 1.44, true)
        g.crowd.incident(p, 1)
        const near = dist(g.player, p)
        g.sound.play('impact', 1 / (1 + 0.007 * near * near), 0.53)
        if (near < 11) g.combat.impact(0.82)
        for (const n of g.guests)
          if (n.mode === 'free' && g.ragdolls.active.size < 14 && dist(n, p) < 3.35 && g.town.sight(p, n)) {
            g.ragdolls.knock(n, (n.x - p.x) * 2.61, 4, (n.z - p.z) * 2.61)
          }
      } else {
        this.drop(this.fall * this.fall)
        // A rolling curtain of dust follows the roofline as each bay gives way.
        const step = 5 + g.world.detail * 2
        if (Math.floor(this.fall * step) !== Math.floor(previous * step)) {
          for (const o of this.faces) {
            const alongX = o.w > o.d
            for (const sign of pair) {
              const j = rand() * 2 - 1
              const x = o.x + (alongX ? j : sign) * o.w,
                z = o.z + (alongX ? sign : j) * o.d
              if (Math.abs(x) > bounds.x + 0.2 || z < bounds.z0 - 0.2) continue
              g.fx.spawn(
                1,
                x,
                0.12 + rand() * 0.51,
                z,
                alongX ? 0 : sign,
                1.08 + rand() * 0.76,
                alongX ? sign : 0,
                0.86,
                dust,
                1.25,
                0.5,
              )
            }
          }
        }
      }
    }
    if (this.heat && (!this.s.broken || this.age < 5.5)) {
      const range = dist(p, g.player)
      if (range < 28) this.fire(g, p, dt)
      if (range < nearest && range < 24) {
        nearest = range
        fireLight.set(
          p.x,
          this.s.broken ? 0.59 : 1.79,
          p.z,
          (1.67 + sin(this.age * 24) * 0.21) * clamp(5.5 - this.age * Number(this.s.broken)),
        )
      }
    }
    return nearest
  }
}
