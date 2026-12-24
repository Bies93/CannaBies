import type { Structure } from './fracture'
import type { Game } from './game'
import type { Point, Town } from './physics'
import { type Mesh, type P, type Scene, type ShaderMaterial, cos, sin, rng } from './geo'
import { Model, glow, reflect, chrome } from './cityModel'

type Pane = Point & {
  y: number
  nx: number
  nz: number
  w: number
  h: number
  whole: number[]
  shards: number[]
  owner?: Structure
  broken: boolean
}
const tint: P = [0.68, 0.895, 1]

// One draw for all street-facing panes. The two possible shapes of every
// opening are triangulated once. Breaking glass only switches the index list.
export class Glazing {
  private geo = new Model()
  private mesh?: Mesh
  private dirty = false
  private panes: Pane[] = []
  get count() {
    return this.panes.length
  }
  bind(start: number, owner: (p: Point) => Structure) {
    for (let i = start; i < this.count; i++) this.panes[i].owner = owner(this.panes[i])
  }
  invalidate() {
    this.dirty = true
  }
  add(g: Model, c: string, lit: boolean, x: number, y: number, z: number, w: number, h: number) {
    const p = g.point([x, y, z])
    if (p[1] > 2.64) {
      g.paint(lit ? glow : reflect, () => g.flat(c, x, y, z, w, h))
      return
    }
    const a = this.geo
    const [nx, , nz] = g.dir([0, 0, -1])
    const random = rng(7842 + 43543 * this.panes.length)
    const pane: Pane = { x: p[0], y: p[1], z: p[2], w, h, nx, nz, whole: [], shards: [], broken: false }
    this.panes.push(pane)
    a.at(...p, g.angle, () => {
      a.paint(lit ? glow : reflect, () => a.flat(c, 0, 0, 0, w, h))
      pane.whole = a.idx.splice(0)
      // Dark construction behind the glazing. Keep the centre dim, with
      // a warm horizontal strip of light along the far wall of lit rooms.
      a.flat(lit ? '3f2a23' : '1f2021', 0, 0, 0.003, w, h)
      if (lit) {
        a.paint(glow, () => a.flat('734021', -0.12 * w, -0.19 * h, 0.002, w * 0.54, h * 0.021))
        a.flat('2b1f1b', 0.26 * w, -0.16 * h, 0.002, 0.21 * w, 0.44 * h)
      }
      const normal: P = [0, 0, -1]
      // Fractured strips follow a common, irregular inner edge. Bridge each
      // pair of points, then give individual exposed edges a bright bevel.
      for (let edge = 0; edge < 4; edge++) {
        const count = edge % 2 ? 13 : 15
        const local = (u: number, v: number, depth = 0): P => {
          const x = u - 0.5,
            y = v - 0.5
          return edge === 0
            ? [x * w, y * h, depth]
            : edge === 1
              ? [-y * w, x * h, depth]
              : edge === 2
                ? [-x * w, -y * h, depth]
                : [y * w, -x * h, depth]
        }
        let u = 0,
          v = 0
        for (let i = 1; i <= count; i++) {
          const next = i === count ? 1 : (i + 0.79 * (random() - 0.5)) / count
          const inset =
            i === count ? 0 : Math.min(next, 1 - next, 0.018 + 0.071 * random() + random() ** 5 * 0.189)
          const dz = -0.0006 * edge
          const l = local(u, v, dz),
            r = local(next, inset, dz)
          a.paint(reflect, () => a.face('3b6066', [local(u, 0, dz), local(next, 0, dz), r, l], normal))
          if (random() < 0.81)
            a.paint(chrome, () =>
              a.face(
                '9eadae',
                [
                  local(u, v, dz - 0.0018),
                  local(next, inset, dz - 0.0018),
                  local(next, inset + 0.0035, dz - 0.002),
                  local(u, v + 0.001, dz - 0.002),
                ],
                normal,
              ),
            )
          u = next
          v = inset
        }
      }
      pane.shards = a.idx.splice(0)
    })
  }
  build(scene: Scene, mat: ShaderMaterial, town: Town) {
    if (!this.panes.length) return
    for (const s of this.panes) {
      // The physics wall sits in front of recessed doors. Resolve hits at
      // the wall, while leaving the visible glass inside its wooden frame.
      for (let j = 0; j < 20 && !town.clear(s.x, s.z, 0.058, s.y); j++) {
        s.x += s.nx * 0.125
        s.z += s.nz * 0.125
      }
      this.geo.idx.push(...s.whole)
    }
    this.mesh = this.geo.mesh(scene, 'Fensterglas', mat)
    this.mesh.freezeWorldMatrix()
    this.geo = new Model()
  }
  reset() {
    for (const s of this.panes)
      if (s.broken) {
        s.broken = false
        this.dirty = true
      }
    this.flush()
  }
  flush() {
    if (!this.dirty || !this.mesh) return
    this.mesh.setIndices(
      this.panes.flatMap((s) => (s.owner?.collapsing || s.owner?.broken ? [] : s.broken ? s.shards : s.whole)),
    )
    this.dirty = false
  }
  hit(g: Game, p: Point & { y?: number }, r: number, yaw: number, arc: number) {
    let loudest = 0,
      pan = 0
    for (const s of this.panes) {
      if (s.broken || s.owner?.broken || s.owner?.collapsing) continue
      const x = s.x - p.x,
        z = s.z - p.z,
        front = -(x * s.nx + z * s.nz)
      if (front < -0.4 || front > r + 0.16) continue
      const along = Math.max(0, Math.abs(x * s.nz - z * s.nx) - s.w * 0.5)
      const vertical = Math.max(0, Math.abs((p.y || 1.36) - s.y) - s.h * 0.5)
      if (along * along + front * front + vertical * vertical > (r + 0.16) ** 2) continue
      if (x * sin(yaw) + z * cos(yaw) < Math.hypot(x, z) * cos(arc) - 0.03) continue
      if (front > 0.48 && !g.town.sight(p, s, 1.36, s.y)) continue
      s.broken = this.dirty = true
      const dx = s.x - g.player.x,
        dz = s.z - g.player.z,
        d = Math.hypot(dx, dz)
      const gain = 0.86 / (1 + 0.012 * d * d)
      if (gain > loudest) {
        loudest = gain
        pan = (dx * cos(g.yaw) - dz * sin(g.yaw)) / Math.max(0.5, d)
      }
      for (let j = 0; j < (g.world.detail === 1 ? 11 : 25); j++) {
        const u = (Math.random() - 0.5) * s.w,
          k = 0.8 + Math.random() * 3.6
        g.fx.spawn(
          2,
          s.x - u * s.nz,
          s.y + s.h * (Math.random() - 0.5),
          s.z + u * s.nx,
          s.nx * k - u * s.nz * 2,
          Math.random() * 3 - 0.54,
          s.nz * k + u * s.nx * 2,
          0.021 + Math.random() * 0.065,
          tint,
          0.47 + Math.random() * 0.39,
        )
      }
      g.crowd.incident(s, 0.71)
    }
    return { gain: loudest, pan }
  }
}
