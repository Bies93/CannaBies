import { Geo, tau, pi, sin, cos, add, unit, type P } from './geo'
import { Town } from './physics'

export const pair = [-1, 1]
export const cream = 'fff1c8',
  pearl = 'fff8e6',
  sun = 'ffb42c',
  melon = 'fb5b55',
  peach = 'ff9250',
  palm = '358f70',
  bay = '22b7aa',
  tide = '09777d',
  mint = '7bf7db',
  berry = 'e23c64',
  navy = '283653',
  ink = '322641',
  rose = 'ff7396',
  gold = 'eaa544',
  wood = 'b75834',
  cedar = '713832',
  umber = '53303c',
  nickel = 'c1dada',
  blue = '285178',
  rubber = '212338'
export const enamel = 1,
  chrome = 2,
  glow = 3,
  reflect = 4,
  timber = 5,
  plant = 6,
  stucco = 7,
  frond = 40,
  fabric = 41,
  steam = 42,
  pixels = 44
export type Shade = {
  base: (x: number, z: number, w: number, d: number, h: number, col?: string) => void
  disk: (x: number, z: number, y: number, r: number, col?: string) => void
  pole: (a: P, b: P, r: number) => void
  polygon: (points: P[], col?: string) => void
}
export type PieceRole =
  'tyre' | 'snow' | 'head' | 'hat' | 'fruit' | 'twig' | 'gift' | 'base' | 'canopy' | 'panel'
export class Model extends Geo {
  // Retain whole components (for example a wheel with its hub) when the
  // surrounding model is cut into destructible panels at load time.
  pieces: { role: PieceRole; indices: number[] }[] = []
  detach(role: PieceRole, start = 0) {
    const indices = this.idx.splice(start)
    this.pieces.push({ role, indices })
    return indices
  }
  paint(material: number, fn: () => void) {
    const was = this.bone
    this.bone = material
    fn()
    this.bone = was
  }
  flat(c: string, x: number, y: number, z: number, w: number, h: number) {
    this.face(
      c,
      [
        [x - w / 2, y - h / 2, z],
        [x + w / 2, y - h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x - w / 2, y + h / 2, z],
      ],
      [0, 0, -1],
    )
  }
  lit(c: string, x: number, y: number, z: number, w: number, h: number) {
    this.paint(glow, () => this.flat(c, x, y, z, w, h))
  }
  plumb(c: string, x: number, y: number, z: number, r: number, zLen: number, R = r, n = 14) {
    this.rod(c, [x, y, z - zLen * 0.5], [x, y, z + zLen * 0.5], r, R, n)
  }
  // Loft a rounded rectangle between floors. Radius is clamped at both ends.
  slab(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    k = 4,
    w2 = w,
    d2 = d,
  ) {
    const rad = Math.min(r, w * 0.499, d * 0.499, w2 * 0.499, d2 * 0.499)
    const ring = (y: number, w: number, d: number): P[] => {
      const list: P[] = []
      for (let j = 0; j < 4; j++)
        for (let i = 0; i <= k; i++) {
          const a = (j + i / k) * pi * 0.5
          list.push([
            x + (j === 0 || j === 3 ? 1 : -1) * (w * 0.5 - rad) + cos(a) * rad,
            y,
            z + (j < 2 ? 1 : -1) * (d * 0.5 - rad) + sin(a) * rad,
          ])
        }
      return list
    }
    const bot = ring(y - h / 2, w, d),
      top = ring(y + h / 2, w2, d2)
    this.face(c, bot, [0, -1, 0])
    this.face(c, top, [0, 1, 0])
    for (let i = 0; i < bot.length; i++) {
      const n = (i + 1) % bot.length
      this.face(c, [bot[i], top[i], top[n], bot[n]])
    }
  }
  plaque(c: string, x: number, y: number, z: number, w: number, h: number, d: number, r: number, k = 4) {
    const rad = Math.min(r, w * 0.499, h * 0.499)
    const p: P[] = []
    for (let j = 0; j < 4; j++)
      for (let i = 0; i <= k; i++) {
        const a = (j + i / k) * pi * 0.5
        p.push([
          x + (j === 0 || j === 3 ? 1 : -1) * (w * 0.5 - rad) + cos(a) * rad,
          y + (j < 2 ? 1 : -1) * (h * 0.5 - rad) + sin(a) * rad,
          z - d * 0.5,
        ])
      }
    this.extrude(c, p, d)
  }
  extrude(c: string, p: P[], depth: number) {
    this.face(c, p, [0, 0, -1])
    if (depth <= 0) return
    const back = p.map((a) => add(a, [0, 0, depth]))
    this.face(c, back, [0, 0, 1])
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length
      this.face(c, [p[i], p[j], back[j], back[i]])
    }
  }
  arch(c: string, x: number, y: number, z: number, w: number, h: number, depth: number, rad = w / 2, n = 14) {
    const p: P[] = [
      [x - w / 2, y, z],
      [x + w / 2, y, z],
    ]
    for (let k = 0; k <= n; k++) {
      let a = (pi * k) / n
      p.push([x + cos(a) * w * 0.5, y + h - rad + sin(a) * rad, z])
    }
    this.extrude(c, p, depth)
  }
  hoop(c: string, x: number, y: number, z: number, r: number, wire: number, n = 16, vertical = false) {
    const p: P[] = []
    for (let j = 0; j <= n; j++) {
      let a = (tau * j) / n
      p.push([x + cos(a) * r, y + (vertical ? sin(a) * r : 0), z + (vertical ? 0 : sin(a) * r)])
    }
    this.path(c, p, wire, 5)
  }
  // Seamless normals across a lathed profile, useful for ceramic, glass and turned brass.
  lathe(c: string, x: number, y: number, z: number, profile: number[][], n = 24) {
    let idx = this.pos.length / 3
    for (let j = 0; j < profile.length; j++) {
      const [r, h] = profile[j],
        lo = profile[Math.max(j - 1, 0)],
        hi = profile[Math.min(j + 1, profile.length - 1)]
      for (let k = 0; k <= n; k++) {
        let a = (k * tau) / n
        const norm = unit([(hi[1] - lo[1]) * cos(a), lo[0] - hi[0], (hi[1] - lo[1]) * sin(a)])
        this.v([x + r * cos(a), y + h, z + r * sin(a)], norm, c, k / n, j / (profile.length - 1))
        if (k && j) this.idx.push(idx, idx - 1, idx - n - 1, idx - 1, idx - n - 2, idx - n - 1)
        idx++
      }
    }
  }
  star(c: string, x: number, y: number, z: number, r: number, points = 5, angle = 0, factor = 0.43) {
    const p: P[] = []
    for (let i = 0; i < points * 2; i++) {
      let a = angle + (i * pi) / points,
        k = (i % 2 ? factor : 1) * r
      p.push([x + k * sin(a), y + k * cos(a), z])
    }
    for (let j = 0; j < p.length; j++)
      this.face(c, [[x, y, z - 0.012], p[j], p[(j + 1) % p.length]], [0, 0, -1])
  }
}

export type Sign = (g: Geo, cell: number, x: number, y: number, z: number, w: number, h: number) => void
export type Kit = {
  extraSigns?: import('./geo').Geo
  panes: import('./glazing').Glazing
  g: Model
  mid: Model
  hi: Model
  sign: Sign
  shade: Shade
  town: Town
}
export function local(kit: Kit, x: number, y: number, z: number, a: number, fn: () => void) {
  kit.g.at(x, y, z, a, () => kit.mid.at(x, y, z, a, () => kit.hi.at(x, y, z, a, fn)))
}
export function roofHit(kit: Kit, x: number, z: number, w: number, d: number, y: number) {
  const pos = kit.g.point([x, 0, z]),
    side = Math.abs(sin(kit.g.angle)) > 0.5
  kit.town.roof(pos[0], pos[2], side ? d : w, side ? w : d, y)
}
export function fixture(kit: Kit, x: number, z: number, r: number, h: number, kind = 'prop') {
  const p = kit.g.point([x, 0, z])
  kit.town.circle(p[0], p[2], r, h, kind)
  kit.shade.disk(p[0], p[2], Math.min(h, 0.27), r + 0.041)
}
