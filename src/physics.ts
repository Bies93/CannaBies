import { bounds } from './layout'
export { bounds } from './layout'
import { clamp, cos, sin, tau } from './geo'

export type Point = { x: number; z: number }
export type Obstacle = Point & {
  w: number
  d: number
  h: number
  r: number
  kind: string
  fragile?: boolean
  top?: number
}
export type Velocity = { vx: number; vz: number }
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const wrap = (a: number) => Math.atan2(sin(a), cos(a))
export const turn = (a: number, b: number, t: number) => a + wrap(b - a) * clamp(t)

// Static obstacles are indexed as the town is created. This is intentionally a broad
// phase only. Contact solving and line-of-sight queries still use the actual shapes.
const stride = 2 * (Math.ceil(Math.max(bounds.x, -bounds.z0, bounds.z1) / 4) + 1)
const cell = (x: number) => clamp(Math.floor(x / 4) + stride / 2, 0, stride - 1)
const padding = 1.75
function overlap(x: number, z: number, r: number, o: Obstacle) {
  const dx = Math.max(0, Math.abs(x - o.x) - o.w)
  const dz = Math.max(0, Math.abs(z - o.z) - o.d)
  return dx * dx + dz * dz < (r + o.r) ** 2
}
const jumpSurfaces = new Set(['bench', 'pot', 'stool', 'crate'])
export class Town {
  objects: Obstacle[] = []
  roofs: Obstacle[] = []
  private grid = Array.from({ length: stride * stride }, () => [] as Obstacle[])
  private overhead = Array.from({ length: stride * stride }, () => [] as Obstacle[])
  version = 0
  setSolid(walls: Obstacle[], solid: boolean) {
    for (const o of walls) {
      if (solid) this.add(o)
      else {
        const remove = (arr: Obstacle[]) => {
          const i = arr.indexOf(o)
          if (i >= 0) arr.splice(i, 1)
        }
        const roof = o.kind === 'roof'
        remove(roof ? this.roofs : this.objects)
        for (const cell of roof ? this.overhead : this.grid) remove(cell)
      }
    }
    this.version++
  }
  private add(o: Obstacle) {
    const roof = o.kind === 'roof',
      grid = roof ? this.overhead : this.grid
    if (roof) this.roofs.push(o)
    else this.objects.push(o)
    const w = padding + o.w + o.r,
      d = padding + o.d + o.r
    for (let i = cell(o.x - w); i <= cell(o.x + w); i++)
      for (let j = cell(o.z - d); j <= cell(o.z + d); j++) grid[i + j * stride].push(o)
  }
  circle(x: number, z: number, r: number, h: number, kind = 'prop') {
    this.add({ x, z, r, w: 0, d: 0, h, kind })
  }
  rect(x: number, z: number, w: number, d: number, h: number, kind = 'prop') {
    this.add({ x, z, w: w / 2, d: d / 2, h, r: 0, kind })
  }
  roof(x: number, z: number, w: number, d: number, height: number, radius = 0) {
    this.add({
      x,
      z,
      w: radius ? 0 : w * 0.5,
      d: radius ? 0 : d * 0.5,
      r: radius,
      h: height,
      kind: 'roof',
    })
  }
  private query(x: number, z: number, r: number) {
    return r > padding ? this.objects : this.grid[cell(x) + cell(z) * stride]
  }
  private above(x: number, z: number, r: number) {
    return r > padding ? this.roofs : this.overhead[cell(x) + cell(z) * stride]
  }
  clear(x: number, z: number, r: number, y = 0) {
    if (Math.abs(x) > bounds.x - r || z < bounds.z0 + r || z > bounds.z1 - r) return false
    for (const o of this.query(x, z, r)) if (y < o.h && overlap(x, z, r, o)) return false
    if (y > 2.8)
      for (const o of this.above(x, z, r))
        if (o.top && y >= o.h && y < o.top && overlap(x, z, r, o)) return false
    return true
  }
  // Choose the face entered by a spray particle, limiting the stain
  // to the actual wall. Cylinders cannot receive a flat decal.
  wallAt(p: Point & Velocity & { y: number }) {
    for (const o of this.query(p.x, p.z, 0.014)) {
      if (o.r || o.h <= p.y || !overlap(p.x, p.z, 0.014, o)) continue
      const dx = p.x - o.x,
        dz = p.z - o.z
      const xFace = (o.w - Math.abs(dx)) * Math.abs(p.vz) < (o.d - Math.abs(dz)) * Math.abs(p.vx)
      const nx = xFace ? Math.sign(dx) : 0,
        nz = xFace ? 0 : Math.sign(dz)
      const w = xFace ? o.d - Math.abs(dz) : o.w - Math.abs(dx)
      if (w < 0.02 || nx * p.vx + nz * p.vz >= 0) continue
      return {
        x: xFace ? o.x + nx * (o.w + 0.015) : p.x,
        z: xFace ? p.z : o.z + nz * (o.d + 0.015),
        normal: [nx, 0, nz] as [number, number, number],
        w,
        h: Math.min(p.y, o.h - p.y),
      }
    }
  }
  // Platforms support the player only while descending from above. Never snap to
  // a bench approached on foot, nor to a roof above a character.
  support(p: Point, r: number, y: number, all = false) {
    let h = 0
    for (const o of this.query(p.x, p.z, r))
      if (o.h > h && o.h <= y + 0.0001 && (all || jumpSurfaces.has(o.kind)) && overlap(p.x, p.z, r, o)) h = o.h
    if (all && y > 2.8)
      for (const o of this.above(p.x, p.z, r)) {
        if (o.top && o.top > h && o.top <= y + 0.0001 && overlap(p.x, p.z, r, o)) h = o.top
      }
    return h
  }
  ceiling(p: Point, r: number, bottom = 0) {
    let h = Infinity
    for (const roof of this.above(p.x, p.z, r))
      if (roof.h < h && (!roof.top || roof.top > bottom) && overlap(p.x, p.z, r, roof)) h = roof.h
    return h
  }
  // A soft contact impulse removes just the inward velocity. The remaining tangent
  // gives wall slide for players, while restitution makes thrown props ricochet.
  resolve(p: Point, r: number, y = 0, velocity?: Velocity, elasticity = 0, player = false, height = 0) {
    let hit = 0
    const recoil = (nx: number, nz: number) => {
      if (!velocity) return
      const closing = -nx * velocity.vx - nz * velocity.vz
      if (closing <= 0) return
      hit = Math.max(hit, closing)
      velocity.vx += nx * closing * (1 + elasticity)
      velocity.vz += nz * closing * (1 + elasticity)
    }
    for (let pass = 0; pass < 9; pass++) {
      let touched = false
      if (p.x < -bounds.x + r) {
        p.x = -bounds.x + r
        recoil(1, 0)
      }
      if (p.x > bounds.x - r) {
        p.x = bounds.x - r
        recoil(-1, 0)
      }
      if (p.z < bounds.z0 + r) {
        p.z = bounds.z0 + r
        recoil(0, 1)
      }
      if (p.z > bounds.z1 - r) {
        p.z = bounds.z1 - r
        recoil(0, -1)
      }
      const nearby = this.query(p.x, p.z, r)
      // Awnings let actors travel underneath while catching a sideways jump
      // at head height. Reuse the wall normal so glancing blows can slide.
      const over = y > 0.01 && y + height > 1.8 ? this.above(p.x, p.z, r) : undefined
      const obstacles = over?.length ? nearby.concat(over) : nearby
      for (const o of obstacles) {
        if (
          o.kind === 'roof'
            ? y + height < o.h + 0.01 || y >= (o.top ?? Infinity)
            : o.h <= y && (!player || jumpSurfaces.has(o.kind))
        )
          continue
        const x = p.x - o.x,
          z = p.z - o.z,
          min = o.r + r
        if (Math.abs(x) > o.w + min || Math.abs(z) > o.d + min) continue
        const dx = x - clamp(x, -o.w, o.w),
          dz = z - clamp(z, -o.d, o.d),
          d2 = dx * dx + dz * dz
        if (d2 >= min * min - 0.000001) continue
        touched = true
        if (d2 < 0.000001) {
          if (o.w - Math.abs(x) < o.d - Math.abs(z)) {
            const s = Math.sign(x) || 1
            p.x = o.x + s * (o.w + min)
            recoil(s, 0)
          } else {
            const s = Math.sign(z) || 1
            p.z = o.z + s * (o.d + min)
            recoil(0, s)
          }
        } else {
          const d = Math.sqrt(d2),
            nx = dx / d,
            nz = dz / d
          p.x += nx * (min - d)
          p.z += nz * (min - d)
          recoil(nx, nz)
        }
      }
      if (!touched) break
    }
    return hit
  }
  sight(a: Point, b: Point, y = 0.68, endY = y) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      n = Math.ceil(Math.hypot(dx, dz) / 0.19)
    for (let j = 1; j < n; j++)
      if (!this.clear(a.x + (dx * j) / n, a.z + (dz * j) / n, 0.056, y + ((endY - y) * j) / n)) return false
    return true
  }
  boom(x: number, y: number, z: number, dx: number, dy: number, dz: number) {
    // Camera sphere against walls, roofs and low objects. Refine the earliest
    // impact instead of snapping in whole steps when pushing into a corner.
    const clear = (t: number) => {
      const qx = x + t * dx,
        qy = Math.max(0.31, y + t * dy),
        qz = z + t * dz
      if (!this.clear(qx, qz, 0.195, qy - 0.185)) return false
      for (const o of this.above(qx, qz, 0.168))
        if (qy > o.h - 0.204 && qy < (o.top ?? o.h + 0.88) && overlap(qx, qz, 0.168, o)) return false
      return true
    }
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.15))
    for (let k = 1; k <= n; k++)
      if (!clear(k / n)) {
        let hi = k / n,
          lo = (k - 1) / n
        for (let l = 0; l < 5; l++) {
          const m = (lo + hi) * 0.5
          if (clear(m)) lo = m
          else hi = m
        }
        return lo
      }
    return 1
  }
  // Predict collisions at multiple distances along the proposed heading. Local
  // steering then follows the long-range escape route without cutting corners.
  steer(p: Point, goal: number, heading: number, threat: Point, panic: boolean) {
    let best = -1e6,
      result = heading
    for (let j = 0; j < 16; j++) {
      const a = goal + (j * tau) / 16,
        dx = sin(a),
        dz = cos(a)
      let score = cos(a - goal) * 2.7 + cos(a - heading) * 0.78
      for (let t of [0.18, 0.53, 1, 1.66, 2.55]) {
        const x = p.x + dx * t,
          z = p.z + dz * t
        if (!this.clear(x, z, 0.249)) {
          score -= t < 0.3 ? 27 : t < 0.75 ? 7.2 : t < 1.5 ? 2.36 : t < 2 ? 0.92 : 0.31
          break
        }
        if (panic && (x - threat.x) ** 2 + (z - threat.z) ** 2 < 1.11) score -= 1.1
      }
      if (score > best) {
        best = score
        result = a
      }
    }
    return result
  }
}
