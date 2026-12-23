import { Geo, type P, sub, add, unit, cross, mul, sin, cos, tau, clamp } from './geo'

// Each character is one mesh. A half-unit UV interval per material preserves
// the local coordinates used by the procedural prints in the character pass.
export const finish = {
  matte: 0,
  metal: 1,
  ocean: 2,
  sunset: 3,
  paper: 4,
  ember: 5,
  leaf: 6,
  hair: 7,
  skin: 8,
  cotton: 9,
  pupil: 10,
  gum: 11,
  leather: 12,
  vinyl: 13,
  knit: 14,
  resort: 15,
  ash: 16,
  cork: 17,
  stripes: 18,
} as const
// The sign identifies the side. The fractional bits encode the guest role.
// The shader uses these packed fields in both the beauty and shadow passes.
export const bone = {
  body: 0,
  thigh: 1,
  shin: 2,
  arm: 3,
  fore: 4,
  boot: 5,
  head: 6,
  lid: 7,
  brow: 8,
  mouth: 9,
  frond: 10,
  jewel: 11,
  visor: 12,
  crest: 13,
  smile: 14,
  pony: 15,
  hand: 16,
  finger: 17,
  thumb: 18,
  chain: 19,
} as const
export const side = [-1, 1]
export const ink = '231e38',
  cream = 'fff3d4',
  gold = 'febb21',
  brass = 'ad5826',
  red = 'eb3838',
  purple = '8542d9'
export type Ring = [y: number, halfWidth: number, halfDepth: number, fore?: number, offset?: number]
const sp = (t: number, e: number) => Math.sign(t) * Math.pow(Math.abs(t), e)

export class Form extends Geo {
  finish: number = finish.matte
  shoulder = 0.133
  // Material and joint are constant per primitive. No additional draw calls.
  surface<T>(mat: number, fn: () => T) {
    const old = this.finish
    this.finish = mat
    const result = fn()
    this.finish = old
    return result
  }
  override v(p: P, n: P, c: string, u = 0, v = 0) {
    super.v(p, n, c, this.finish + clamp(u) * 0.475, v)
  }
  // Loft a sequence of superellipse cross-sections. All seams share
  // averaged geometric normals. Offset sections form cheeks, heels etc.
  form(c: string | ((j: number, t: number) => string), r: Ring[], N = 12, e = 1) {
    const sample = (j: number, t: number): P => {
      const [y, a, b, d = 0, x = 0] = r[j]
      return [x + a * sp(sin(t), e), y, d + b * sp(cos(t), e)]
    }
    const last = r.length - 1,
      k = this.pos.length / 3,
      da = tau / N
    const y0 = r[0][0],
      h = r[last][0] - y0 || 1
    const rows = r.map((_, j) => Array.from({ length: N }, (_, i) => sample(j, i * da)))
    for (let j = 0; j <= last; j++) {
      const colour = typeof c === 'string' ? c : c(j, j / last)
      for (let i = 0; i <= N; i++) {
        const a = i % N,
          p = rows[j][a]
        const across = sub(rows[j][(a + 1) % N], rows[j][(a + N - 1) % N])
        const rise = sub(rows[Math.min(j + 1, last)][a], rows[Math.max(j - 1, 0)][a])
        const n = unit(cross(across, rise))
        this.v(p, n, colour, i / N, (p[1] - y0) / h)
        if (i && j) {
          const q = k + j * (N + 1) + i
          this.idx.push(q - 1, q - N - 2, q, q, q - N - 2, q - N - 1)
        }
      }
    }
    // Fan near the pole within the end ring, avoiding duplicated cap vertices.
    for (let j of [0, last]) {
      const q = k + j * (N + 1)
      for (let i = 1; i < N - 1; i++) this.idx.push(q, q + i, q + i + 1)
    }
  }
  // Sweep a variable radius around a bent centre-line. A parallel-transport
  // frame keeps seams still at tight bends such as an ear or a cuff.
  tube(c: string, points: P[], radius: number | number[], N = 8, close = false) {
    const last = points.length - 1,
      k = this.pos.length / 3
    let x: P = [1, 0, 0]
    for (let j = 0; j <= last; j++) {
      const at = (i: number) => points[close ? (i + last) % last : Math.max(0, Math.min(last, i))]
      const a = unit(sub(at(j + 1), at(j - 1)))
      let y = cross(a, x)
      if (Math.hypot(...y) < 0.05) y = cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1])
      y = unit(y)
      x = unit(cross(y, a))
      const r = typeof radius === 'number' ? radius : radius[j]
      for (let i = 0; i <= N; i++) {
        const t = (tau * i) / N,
          n = add(mul(x, sin(t)), mul(y, cos(t)))
        this.v(add(points[j], mul(n, r)), n, c, i / N, j / last)
        if (j && i) {
          let q = k + j * (N + 1) + i
          this.idx.push(q - 1, q - N - 2, q, q, q - N - 2, q - N - 1)
        }
      }
    }
    if (!close)
      for (let j of [0, last]) {
        const q = k + j * (N + 1)
        for (let i = 1; i < N - 1; i++) this.idx.push(q, q + i, q + i + 1)
      }
  }
  loop(c: string, fn: (a: number) => P, r: number, N = 20, M = 6) {
    this.tube(
      c,
      Array.from({ length: N + 1 }, (_, i) => fn((i * tau) / N)),
      r,
      M,
      true,
    )
  }
  trim(c: string, y: number, x: number, z: number, r: number, N = 16, f = 0) {
    this.loop(c, (a) => [x * sin(a), y, z * cos(a) + f], r, N, 5)
  }
  // Custom lens/patch oriented toward +Z. Positive e < 1 is squarer.
  patch(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    slant = 0,
    e = 0.66,
    N = 18,
    coast = 1,
  ) {
    const basis = (u: number, v: number, t: number): P => [
      x + u * w,
      y + v * h + slant * u + coast * u * u * h * 0.06,
      z + depth * t,
    ]
    const b = this.pos.length / 3
    const ring = (r: number, t: number, m: number) => {
      for (let j = 0; j <= N; j++) {
        const a = (j * tau) / N,
          u = sp(sin(a), e),
          v = sp(cos(a), e)
        const n = unit([m * sp(sin(a), 2 - e), m * sp(cos(a), 2 - e), Math.sqrt(1 - m * m)])
        this.v(basis(u * r, v * r, t), n, c, 0.5 + u * r * 0.5, 0.5 + v * r * 0.5)
      }
    }
    ring(0.991, -0.22, 0.978)
    ring(1, 0.32, 0.82)
    ring(0.89, 0.71, 0.42)
    ring(0.5, 0.947, 0.17)
    for (let i = 1; i <= 3; i++)
      for (let j = 1; j <= N; j++) {
        const q = b + i * (N + 1) + j
        this.idx.push(q - 1, q - N - 2, q, q, q - N - 2, q - N - 1)
      }
    this.v(basis(0, 0, 1), [0, 0, 1], c, 0.5, 0.5)
    let o = this.pos.length / 3 - 1
    for (let j = 1; j <= N; j++) this.idx.push(o, o - j, o - j - 1)
    for (let i = 1; i < N - 1; i++) this.idx.push(b, b + i, b + i + 1)
  }
  // Profile-based bands, rounded even when reduced to a few pixels.
  ring(c: string, y: number, rx: number, rz: number, h: number, n = 16, z = 0, x = 0) {
    const p = (a: number, s: number): Ring => [y + a * h, rx * s, rz * s, z, x]
    this.form(c, [p(-0.5, 0.9), p(-0.34, 1), p(0.33, 1), p(0.5, 0.9)], n)
  }
  // Dozens of small details share this compact sphere topology. Reuse the
  // longitude seam and collapse each pole to a single vertex for the crowd.
  override ball(c: string, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, N = 10, M = 7) {
    const first = this.pos.length / 3,
      base = first + 1 + N * (M - 1)
    this.v([x, y + ry, z], [0, 1, 0], c, 0.5, 1)
    for (let j = 1; j < M; j++) {
      const lat = (Math.PI * j) / M,
        s = sin(lat),
        cy = cos(lat)
      for (let i = 0; i < N; i++) {
        const a = (tau * i) / N,
          cx = cos(a) * s,
          cz = sin(a) * s
        this.v(
          [x + rx * cx, y + ry * cy, z + rz * cz],
          unit([cx / rx, cy / ry, cz / rz]),
          c,
          0.5 + 0.5 * cx,
          1 - j / M,
        )
        const cur = first + 1 + N * (j - 1) + i,
          next = i === N - 1 ? cur + 1 - N : cur + 1
        if (j === 1) this.idx.push(cur, first, next)
        else this.idx.push(cur, cur - N, next, next, cur - N, next - N)
        if (j === M - 1) this.idx.push(next, base, cur)
      }
    }
    this.v([x, y - ry, z], [0, -1, 0], c, 0.5, 0)
  }
}
