import { Form } from './actorForm'
import { add, sub, mul, cos, sin, unit, cross, tone, type P } from './geo'

// Each material has a separate shader response, but the complete character
// remains a single opaque draw, including all stitching and metalwork.
export const material = {
  base: 0,
  brass: 1,
  steel: 2,
  paper: 3,
  coal: 4,
  blade: 5,
  vein: 6,
  bark: 7,
  denim: 8,
  leather: 9,
  rubber: 10,
  rope: 11,
  thread: 12,
  buckle: 13,
  glow: 14,
  washed: 15,
  blackened: 16,
  ash: 17,
  lining: 18,
  suede: 19,
  seal: 20,
  garnet: 21,
} as const

export const joint = {
  spine: 0,
  thigh: 1,
  shin: 2,
  arm: 3,
  fore: 4,
  boot: 5,
  blade: 6,
  knot: 7,
  chain: 8,
  hand: 9,
  index: 10,
  middle: 11,
  ring: 12,
  small: 13,
  thumb: 14,
} as const

export const shade = {
  brass: 'af8654',
  bronze: '77562f',
  ink: '191817',
  rubber: '242322',
  thread: 'a88c69',
} as const

type Sample = (u: number, v: number) => P
export const power = (x: number, e: number) => Math.sign(x) * Math.abs(x) ** e
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const lerp = (a: P, b: P, t: number) => add(a, mul(sub(b, a), t))
export const sample = (n: number, fn: (t: number) => P) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
export const profile = (values: number[], t: number) => {
  const n = values.length - 1,
    a = Math.min(n - 1, Math.floor(t * n))
  return mix(values[a], values[a + 1], t * n - a)
}
export const curve = (a: P, b: P, c: P, d: P, t: number): P => {
  const k = 1 - t
  return add(add(mul(a, k ** 3), mul(b, 3 * t * k * k)), add(mul(c, 3 * t * t * k), mul(d, t ** 3)))
}

export class HeroModel extends Form {
  tiers: number[] = []
  constructor(
    public leaf: boolean,
    public towel = false,
  ) {
    super()
  }
  // Indexed grids carry independent parametric UVs. Geometric normals on
  // both faces follow the relief, including seams on a closed profile.
  grid(
    width: number,
    height: number,
    at: Sample,
    colour: string | ((u: number, v: number, p: P) => string),
    flip = 1,
    periodic = false,
    uv?: (u: number, v: number) => [number, number],
  ) {
    const nx = width + 1,
      k = this.pos.length / 3,
      rows: P[] = []
    for (let j = 0; j <= height; j++) for (let i = 0; i < nx; i++) rows.push(at(i / width, j / height))
    for (let j = 0; j <= height; j++)
      for (let i = 0; i < nx; i++) {
        const q = j * nx + i,
          p = rows[q]
        const right = i === width ? (periodic ? q - width + 1 : q) : q + 1
        const left = i === 0 ? (periodic ? q + width - 1 : q) : q - 1
        const a = sub(rows[right], rows[left])
        const b = sub(rows[j === height ? q : q + nx], rows[j === 0 ? q : q - nx])
        let n = mul(unit(cross(a, b)), flip)
        if (n[0] === 0 && n[1] === 0 && n[2] === 0) n = [0, flip, 0]
        const u = i / width,
          v = j / height,
          c = typeof colour === 'string' ? colour : colour(u, v, p)
        const st = uv ? uv(u, v) : [u, v]
        this.v(p, n, c, st[0], st[1])
        if (i && j) {
          const o = q + k
          this.idx.push(o - 1, o - nx - 1, o, o, o - nx - 1, o - nx)
        }
      }
  }
  line(c: string, fn: (t: number) => P, r: number | ((t: number) => number), N = 12, M = 5) {
    const points = sample(N, fn)
    this.tube(c, points, typeof r === 'number' ? r : points.map((_, j) => r(j / N)), M)
  }
  // Waxed thread with small gaps. The short stitches use four sides.
  stitches(c: string, fn: (t: number) => P, count: number, r = 0.0018) {
    this.surface(material.thread, () => {
      for (let j = 0; j < count; j++)
        this.rod(c, fn((j + 0.065) / count), fn((j + 0.789) / count), r, r, 4, false)
    })
  }
  // A softly rounded standing rectangle, normal to +Z.
  tab(c: string, x: number, y: number, z: number, w: number, h: number, depth: number, shape = 0.32, n = 18) {
    this.form(
      (j) => (j === 0 ? tone(c, 0.58) : j === 4 ? tone(c, 1.08) : c),
      [
        [y - h * 0.5, w * 0.395, depth * 0.344, z, x],
        [y - h * 0.462, w * 0.481, depth * 0.465, z, x],
        [y - h * 0.36, w * 0.5, depth * 0.5, z, x],
        [y + h * 0.39, w * 0.498, depth * 0.5, z, x],
        [y + h * 0.475, w * 0.47, depth * 0.462, z, x],
        [y + h * 0.5, w * 0.414, depth * 0.37, z, x],
      ],
      n,
      shape,
    )
  }
  outline(c: string, x: number, y: number, z: number, w: number, h: number, r: number, e = 0.37, N = 24) {
    this.loop(c, (a) => [x + w * power(sin(a), e), y + h * power(cos(a), e), z], r, N, 5)
  }
  panel(c: string, x: number, y: number, z: number, w: number, h: number, r: number) {
    this.tab(c, x, y, z, w, h, 0.014)
    this.outline(tone(c, 1.18), x, y, z + 0.006, w * 0.5, h * 0.5, r)
  }
  // A ribbed rivet with a recessed centre.
  rivet(x: number, y: number, z: number, r = 0.012, col: string = shade.brass) {
    this.surface(material.brass, () => {
      this.rod(shade.bronze, [x, y, z - r * 0.38], [x, y, z + 0.001], r * 1.1, r, 10)
      this.ball(col, x, y, z + 0.001, r, r, r * 0.44, 9, 5)
      this.ball(shade.bronze, x, y, z + r * 0.475, r * 0.225, r * 0.225, r * 0.094, 6, 3)
    })
  }
}

export function marker420(g: HeroModel, z: number, w: number, h: number, shadeId: string) {
  const pt = (x: number, y: number): P => [-x * w, y * h, z]
  const stroke = (points: [number, number][]) =>
    g.tube(
      shadeId,
      points.map(([x, y]) => pt(x, y)),
      0.168 * h,
      7,
    )
  stroke([
    [-0.66, 0.958],
    [-1, -0.161],
    [-0.37, -0.161],
  ])
  stroke([
    [-0.517, 0.71],
    [-0.517, -0.93],
  ])
  stroke([
    [-0.252, 0.58],
    [-0.186, 0.852],
    [-0.03, 0.96],
    [0.124, 0.83],
    [0.183, 0.508],
    [0.125, 0.178],
    [-0.239, -0.878],
    [0.242, -0.878],
  ])
  g.loop(shadeId, (a) => pt(0.689 + 0.241 * sin(a), 0.92 * cos(a)), 0.166 * h, 14, 7)
}
