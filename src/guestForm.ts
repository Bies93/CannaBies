import { Geo, type P, sub, unit, cross, sin, cos, tau, clamp } from './geo'

// Visitor proportions in mesh space. Each joint group carries an integer ID
// with its side in the sign. Knee and elbow weights come from bind-pose height.
export const joint = {
  chest: 0,
  leg: 1,
  shoe: 2,
  arm: 3,
  head: 4,
  hat: 4.25,
  hair: 5,
  pack: 6,
  digits: 7,
  neck: 9,
}
export const material = {
  skin: 0,
  hair: 1,
  jersey: 2,
  check: 3,
  print: 4,
  denim: 5,
  canvas: 6,
  knit: 7,
  leather: 8,
  sole: 9,
  metal: 10,
  lens: 11,
  straw: 12,
  pack: 13,
  ink: 14,
  trim: 15,
}
export const sides = [-1, 1]
export const ash = '29282a',
  rubber = 'bfb6a6',
  brass = 'a78a61'
export type Slice = [
  height: number,
  width: number,
  depth: number,
  front?: number,
  offset?: number,
  shade?: number,
]
type Sculpt = (point: P, u: number, j: number) => void
const pow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e)

export class Figure extends Geo {
  fabric = material.trim
  shoulder = 0.154
  complexion = 0xffffff
  stubble = false
  shape = 1
  projection?: (x: number, y: number) => number
  // Project stitching and pack straps onto the actual triangulated garment
  // after its folds have been cut. Avoid floating strips on a moving torso.
  fitToShirt(first: number) {
    const stop = this.idx.length
    this.projection = (x, y) => {
      let z = -1
      for (let j = first; j < stop; j += 3) {
        const a = this.idx[j] * 3,
          b = this.idx[j + 1] * 3,
          c = this.idx[j + 2] * 3,
          p = this.pos
        if (y < Math.min(p[a + 1], p[b + 1], p[c + 1]) || y > Math.max(p[a + 1], p[b + 1], p[c + 1])) continue
        const dx = x - p[a],
          dy = y - p[a + 1],
          bx = p[b] - p[a],
          by = p[b + 1] - p[a + 1],
          cx = p[c] - p[a],
          cy = p[c + 1] - p[a + 1]
        const det = bx * cy - cx * by
        if (Math.abs(det) < 1e-10) continue
        const u = (dx * cy - dy * cx) / det,
          v = (dy * bx - dx * by) / det
        if (u >= -0.00001 && v >= -0.00001 && u + v <= 1.00001)
          z = Math.max(z, p[a + 2] * (1 - u - v) + p[b + 2] * u + p[c + 2] * v)
      }
      return z
    }
  }
  fitted(x: number, y: number, fallback: number, clearance = 0.002) {
    const z = this.projection?.(x, y) ?? -1
    return z > 0 ? z + clearance : fallback
  }
  use(finish: number, bone = this.bone) {
    this.fabric = finish
    this.bone = bone
    return this
  }
  override v(p: P, n: P, c: string, u = 0, v = p[1]) {
    super.v(p, n, c, this.fabric + clamp(u) * 0.75, v)
  }
  // Loft a continuous skin from anatomical cross-sections. The cloth ripples
  // vary through each panel so folds continue cleanly around the limb.
  skin(color: string, slices: Slice[], count = 12, power = 1, wrinkle = 0, sculpt?: Sculpt) {
    const first = this.pos.length / 3,
      step = tau / count,
      last = slices.length - 1
    const points = slices.map(([y, w, d, z = 0, x = 0], j) =>
      Array.from({ length: count }, (_, i) => {
        const a = i * step,
          b = this.shape + y * 20
        const ripple =
          1 + wrinkle * (sin(a * 5 + b * 0.39) + 0.57 * cos(a * 8 - b * 0.72) + 0.41 * sin(a * 3 + b * 1.72))
        const p: P = [x + w * pow(sin(a), power) * ripple, y, z + d * pow(cos(a), power) * ripple]
        sculpt?.(p, a, j)
        return p
      }),
    )
    for (let j = 0; j <= last; j++) {
      const row = points[j],
        shade = slices[j][5] ?? 1
      for (let i = 0; i <= count; i++) {
        const a = i % count,
          p = row[a]
        const across = sub(row[(a + 1) % count], row[(a + count - 1) % count])
        const rise = sub(points[Math.min(j + 1, last)][a], points[Math.max(0, j - 1)][a])
        const n = unit(cross(across, rise))
        this.v(p, n, color, i / count, p[1])
        const m = this.col.length - 4
        const local = shade * (1 + wrinkle * 0.8 * cos(a * step * 5 + p[1] * 14))
        this.col[m] *= local
        this.col[m + 1] *= local
        this.col[m + 2] *= local
        if (i && j) {
          const q = first + j * (count + 1) + i
          this.idx.push(q - 1, q - count - 2, q, q, q - count - 2, q - count - 1)
        }
      }
    }
    // Closed ends protect against gaps during a deep elbow or knee flexion.
    for (let i = 1; i < count - 1; i++) {
      const end = first + last * (count + 1)
      this.idx.push(first, first + i + 1, first + i, end, end + i, end + i + 1)
    }
  }
  seam(color: string, line: P[], r = 0.0016) {
    for (let i = 1; i < line.length; i++) this.rod(color, line[i - 1], line[i], r, r, 4, false)
  }
  // Tapered fabric tapes use flat faceted edges and stitched centre shading.
  tape(color: string, path: P[], w: number, axis: P = [1, 0, 0], layer = 0) {
    const first = this.pos.length / 3
    for (let i = 0; i < path.length; i++) {
      const p = path[i],
        t = sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)])
      const n = unit(cross(axis, t))
      for (const s of [-1, 0, 1]) {
        const h = s === 0 ? 0.003 : 0
        const x = p[0] + s * w * axis[0] + h * n[0],
          y = p[1] + s * w * axis[1] + h * n[1],
          z = p[2] + s * w * axis[2] + h * n[2]
        const front = this.bone === joint.chest && z > 0.01
        this.v([x, y, front ? this.fitted(x, y, z, 0.0039 + h + layer) : z], n, color, (s + 1) * 0.5)
        const b = this.col.length - 4
        if (s !== 0) {
          this.col[b] *= 0.69
          this.col[b + 1] *= 0.69
          this.col[b + 2] *= 0.69
        }
        if (i && s > -1) {
          const q = first + i * 3 + s + 1
          this.idx.push(q - 1, q - 4, q, q, q - 4, q - 3)
        }
      }
    }
  }
}
