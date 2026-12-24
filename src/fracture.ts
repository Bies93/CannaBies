import type { Kit, Model } from './cityModel'
import type { Mesh, P } from './geo'
import { cos, sin, tone } from './geo'
import type { Obstacle } from './physics'

export type Material = 'palm' | 'lamp' | 'stall' | 'bench' | 'van' | 'shade' | 'crate' | 'glass' | 'pot'
export type Break = (kind: Material, draw: (k: Kit) => void) => void
export type Section = { pivot: P; half: P; first: number; count: number }
export type Structure = {
  kind: Material
  walls: Obstacle[]
  sections: Section[]
  meshes: Mesh[]
  damage: number
  broken: boolean
  last?: object
}

// Sort existing triangles only once at load time. Each falling part can draw
// a slice of the intact object's vertex/index buffers, including its material IDs.
export function partition(g: Model, kind: Material, o: Obstacle) {
  const groups: number[][] = Array.from({ length: 6 }, () => [])
  const p = g.pos,
    idx = g.idx
  for (let i = 0; i < idx.length; i += 3) {
    const a = 3 * idx[i],
      b = 3 * idx[i + 1],
      c = 3 * idx[i + 2]
    const x = (p[a] + p[b] + p[c]) / 3 - o.x,
      z = (p[a + 2] + p[b + 2] + p[c + 2]) / 3 - o.z
    const y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3
    let j = 0
    switch (kind) {
      case 'palm':
        j = y < 0.41 ? 0 : y < o.h * 0.52 ? 1 : 2
        break
      case 'lamp':
        j = y < 0.58 ? 0 : y < o.h * 0.75 ? 1 : 2
        break
      case 'van':
        j = y > 1.8 ? 4 : (z > 0 ? 2 : 0) + (x > 0 ? 1 : 0)
        break
      case 'shade':
        j = y > 1.6 ? 3 : x < -0.65 ? 0 : x > 0.65 ? 2 : 1
        break
      case 'stall':
        j = y > 1.93 ? 4 : (z > 0 ? 2 : 0) + (x > 0 ? 1 : 0)
        break
      case 'bench':
        j = y > 0.66 ? 2 : x > 0 ? 0 : 1
        break
      case 'glass':
        j = y < 0.53 ? 0 : 1 + Number(x > 0) + 2 * Number(y > 1.3)
        break
      default:
        j = y > 1.14 ? 4 : Number(x > 0) + 2 * Number(z > 0)
    }
    groups[j].push(idx[i], idx[i + 1], idx[i + 2])
  }
  const parts: Section[] = []
  let start = 0
  for (const indices of groups) {
    if (!indices.length) continue
    const lo: P = [Infinity, Infinity, Infinity],
      hi: P = [-Infinity, -Infinity, -Infinity]
    let k = start
    for (const id of indices) {
      idx[k++] = id
      for (let d = 0; d < 3; d++) {
        const f = p[3 * id + d]
        lo[d] = Math.min(lo[d], f)
        hi[d] = Math.max(hi[d], f)
      }
    }
    const pivot = lo.map((l, d) => (l + hi[d]) * 0.5) as P
    const half = lo.map((l, d) => Math.max(0.043, (hi[d] - l) * 0.386)) as P
    // A frond canopy has air between the leaves. Only its woody core collides.
    if (kind === 'palm') {
      half[0] = half[2] = 0.23
      half[1] *= 0.91
    }
    if (kind === 'lamp') {
      half[0] = half[2] = 0.13
    }
    if (kind === 'shade') half[1] = Math.min(0.26, half[1])
    parts.push({ pivot, half, first: start, count: indices.length })
    start = k
  }
  return parts
}

// Open-air juice bars and refrigerated display cases at the plaza and market.
export function markets(make: Break) {
  for (const [x, z, style] of [
    [-8.85, -5.1, 0],
    [8.46, 4.35, 1],
    [-6.93, -23.7, 1],
    [6.26, -25.1, 0],
    [-24.95, 10.63, 1],
    [24.98, 10.36, 0],
  ]) {
    make('stall', ({ g, town }) => {
      town.rect(x, z, 2.38, 1.19, 2.56, 'stall')
      const stripe = style ? 'd46331' : '247980'
      g.at(x, 0, z, 0, () => {
        g.paint(8, () => {
          for (const s of [-1, 1]) {
            for (const d of [-1, 1]) g.box('794b31', s * 1.1, 1.16, d * 0.49, 0.102, 2.32, 0.102)
            for (let j = 0; j < 6; j++)
              g.box(tone('925632', 1 + 0.09 * sin(j * 4)), 0, 0.091 + j * 0.147, s * 0.543, 2.25, 0.141, 0.055)
            for (let j = 0; j < 6; j++)
              g.box(tone('aa744b', 1 + 0.07 * cos(j * 4)), s * 1.123, 0.091 + j * 0.147, 0, 0.045, 0.141, 1.09)
            g.box('4a3322', 0, 2.14, s * 0.515, 2.47, 0.141, 0.104)
            g.box('573623', s * 0.69, 0.47, -0.589, 0.12, 0.87, 0.065)
          }
          g.box('d09d64', 0, 0.91, 0, 2.47, 0.09, 1.32)
          for (let r = -1; r <= 1; r++) {
            for (const d of [-1, 1]) g.box('795037', r * 0.709, 1.015, d * 0.343, 0.69, 0.15, 0.046)
            for (let i = 0; i < 8; i++) {
              const t = i % 4
              g.ball(
                ['cc5827', 'b5b739', 'eeb733'][r + 1],
                r * 0.709 + (t - 1.5) * 0.156,
                1.076 + 0.037 * sin(i * 1.8),
                i < 4 ? -0.14 : 0.068,
                0.09,
                0.097,
                0.092,
                8,
                5,
              )
            }
          }
        })
        g.paint(41, () => {
          for (let i = -5; i <= 5; i++) {
            const tint = i % 2 ? stripe : 'f3ddb7',
              X = i * 0.235
            for (const side of [-1, 1]) {
              g.rod(tint, [X, 2.59, 0], [X, 2.235, 0.89 * side], 0.137, 0.135, 8)
              g.box(tint, X, 2.152, side * 0.841, 0.237, 0.221, 0.067)
              g.ball(tint, X, 2.044, side * 0.841, 0.118, 0.059, 0.034, 8, 4)
            }
          }
        })
      })
    })
  }
  for (const [x, z] of [
    [-5.77, 3.8],
    [7.48, -9.6],
    [-9.4, -17.25],
    [9.4, -18.95],
    [-21.45, -8.7],
    [26.2, -4.2],
  ]) {
    make('glass', ({ g, town }) => {
      town.rect(x, z, 1.05, 0.72, 2.123, 'glass')
      g.at(x, 0, z, 0, () => {
        g.paint(1, () => {
          g.box('1e504f', 0, 0.257, 0, 1.03, 0.51, 0.728)
          g.box('1a5450', 0, 1.26, 0.32, 1, 1.58, 0.062)
          for (let j = 0; j < 6; j++) g.box('0f2325', 0, 0.097 + 0.045 * j, -0.369, 0.82, 0.024, 0.021)
          g.box('152f30', 0, 2.02, 0, 1.038, 0.184, 0.727)
        })
        for (let i = 0; i < 4; i++) {
          const y = 0.562 + i * 0.343
          g.paint(2, () => g.box('91adb1', 0, y, 0, 0.954, 0.046, 0.638))
          for (let j = -3; j <= 3; j++)
            g.cyl(
              ['b55c27', '629a62', 'cdbe84', 'c64221'][i],
              j * 0.126,
              y + 0.138,
              -0.121,
              0.056,
              0.23,
              0.055,
              9,
            )
        }
        g.paint(4, () => {
          for (const s of [-1, 1]) g.box('8fbbbe', s * 0.498, 1.234, 0, 0.034, 1.418, 0.686)
        })
        g.paint(2, () => {
          for (const s of [-1, 1]) g.box('465657', s * 0.492, 1.233, -0.346, 0.035, 1.41, 0.039)
        })
        g.lit('ffd789', 0, 2.021, -0.367, 0.88, 0.107)
      })
    })
  }
}
