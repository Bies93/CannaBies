import { labelWrap, printPanel } from './packaging'
import type { Kit, Model } from './cityModel'
import type { Mesh, P } from './geo'
import { marketStall } from './cityMarket'
import type { Obstacle } from './physics'

export type Material =
  'house' | 'freight' | 'palm' | 'lamp' | 'stall' | 'bench' | 'van' | 'shade' | 'crate' | 'glass' | 'pot'
export type Break = (kind: Material, draw: (k: Kit) => void) => void
export type Section = { pivot: P; half: P; first: number; count: number }
export type Structure = {
  kind: Material
  walls: Obstacle[]
  sections: Section[]
  meshes: Mesh[]
  damage: number
  broken: boolean
  collapsing?: boolean
  last?: object
}

// Cutting by centroid leaves metre-long diagonal spikes on body panels.
// Split only faces crossing a seam. The six solid sections reuse the same
// buffers for the parked car and its debris, including original UVs.
function carPanels(g: Model, o: Obstacle, groups: number[][]) {
  const { pos, idx } = g
  const rear = o.z - 0.79,
    front = o.z + 0.79,
    belt = 1.224
  // Back the cuts with inset metal bulkheads inside the chassis.
  g.paint(2, () => {
    for (const z of [rear, front])
      for (const dir of [-1, 1]) {
        g.box('342f2c', o.x, 0.757, z + dir * 0.024, 1.96, 0.868, 0.04)
        for (const x of [-0.61, 0, 0.61]) g.box('544c45', o.x + x, 0.746, z + dir * 0.011, 0.062, 0.741, 0.019)
      }
  })
  function cut(a: number, b: number, axis: number, plane: number) {
    const t = (plane - pos[a * 3 + axis]) / (pos[b * 3 + axis] - pos[a * 3 + axis])
    const id = pos.length / 3
    function copy(data: number[], size: number) {
      for (let j = 0; j < size; j++) {
        const f = data[a * size + j]
        data.push(f + t * (data[b * size + j] - f))
      }
    }
    copy(pos, 3)
    pos[id * 3 + axis] = plane
    copy(g.norm, 3)
    copy(g.col, 4)
    copy(g.uv, 2)
    return id
  }
  function split(face: number[], axis: number, plane: number) {
    const low: number[] = [],
      high: number[] = []
    let a = face[face.length - 1]
    for (const b of face) {
      const da = pos[a * 3 + axis] - plane,
        db = pos[b * 3 + axis] - plane
      if (da * db < 0) {
        const edge = cut(a, b, axis, plane)
        low.push(edge)
        high.push(edge)
      }
      if (db <= 0) low.push(b)
      if (db >= 0) high.push(b)
      a = b
    }
    return [low, high]
  }
  function emit(face: number[], group: number) {
    for (let i = 2; i < face.length; i++) groups[group].push(face[0], face[i - 1], face[i])
  }
  const section = (v: number) =>
    (pos[3 * v + 1] > belt ? 3 : 0) + (pos[3 * v + 2] < rear ? 0 : pos[3 * v + 2] < front ? 1 : 2)
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i],
      b = idx[i + 1],
      c = idx[i + 2]
    const group = section(a)
    if (section(b) === group && section(c) === group) {
      groups[group].push(a, b, c)
      continue
    }
    const levels = split([a, b, c], 1, belt)
    for (let j = 0; j < 2; j++) {
      if (levels[j].length < 3) continue
      const [back, rest] = split(levels[j], 2, rear)
      const [mid, nose] = split(rest, 2, front)
      emit(back, j * 3)
      emit(mid, j * 3 + 1)
      emit(nose, j * 3 + 2)
    }
  }
}

// Sort existing triangles only once at load time. Each falling part can draw
// a slice of the intact object's vertex/index buffers, including its material IDs.
export function partition(g: Model, kind: Material, o: Obstacle) {
  const groups: number[][] = Array.from({ length: 6 }, () => [])
  const p = g.pos,
    idx = g.idx
  if (kind === 'van') carPanels(g, o, groups)
  else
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
      g.at(x, 0, z, 0, () => marketStall(g, style))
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
          g.slab('1d4646', 0, 0.257, 0, 1.034, 0.51, 0.728, 0.046)
          g.box('123033', 0, 1.26, 0.32, 1, 1.58, 0.062)
          g.slab('103c40', 0, 2.02, 0, 1.052, 0.193, 0.747, 0.045)
          g.box('122227', -0.088, 0.226, -0.361, 0.726, 0.283, 0.025)
          for (let j = 0; j < 8; j++) {
            const h = 0.116 + 0.031 * j
            g.box('436063', -0.088, h, -0.38, 0.69, 0.012, 0.021)
            g.flat('6d8984', -0.088, h + 0.005, -0.391, 0.69, 0.0024)
          }
          for (const s of [-1, 1]) {
            g.box('10252a', s * 0.439, 0.025, 0, 0.071, 0.051, 0.656)
            g.box('617674', s * 0.503, 1.219, 0, 0.026, 1.461, 0.692)
            g.box('1a3132', s * 0.474, 1.216, -0.343, 0.062, 1.423, 0.05)
            g.lit('a4e7e5', s * 0.433, 1.224, -0.34, 0.011, 1.38)
            for (let j = 0; j < 5; j++) g.box('254142', s * 0.518, 0.698 + 0.26 * j, 0.04, 0.008, 0.015, 0.479)
            for (const h of [0.579, 1.818]) g.box('9ca398', s * 0.488, h, -0.372, 0.04, 0.091, 0.022)
          }
          g.box('0f2227', 0.36, 0.259, -0.375, 0.144, 0.316, 0.028)
          g.lit('61dfa5', 0.36, 0.359, -0.392, 0.093, 0.027)
          for (let j = 0; j < 9; j++)
            g.box(
              '969a8d',
              0.324 + (j % 3) * 0.035,
              0.307 - 0.032 * Math.floor(j / 3),
              -0.395,
              0.023,
              0.02,
              0.012,
            )
          g.box('577070', 0.36, 0.168, -0.393, 0.106, 0.031, 0.011)
          g.flat('0c1616', 0.36, 0.168, -0.401, 0.079, 0.011)
        })
        for (let i = 0; i < 4; i++) {
          const y = 0.562 + i * 0.343
          g.paint(2, () => g.box('829d9b', 0, y, 0, 0.954, 0.038, 0.638))
          g.box('15393b', 0, y, -0.326, 0.907, 0.062, 0.032)
          g.flat('cca858', 0, y - 0.026, -0.345, 0.875, 0.005)
          for (let j = -3; j <= 3; j++) {
            const dx = j * 0.126
            const k = i === 1 && j > 0 ? 3 : i
            if ((j + 2) * i === 6) continue
            g.paint(2, () => {
              g.cyl('8e9b9d', dx, y + 0.035, -0.169, 0.049, 0.022, 0.056, 10)
              g.cyl('8b9896', dx, y + 0.231, -0.169, 0.055, 0.024, 0.048, 10)
              g.cyl('d4d7cc', dx, y + 0.246, -0.169, 0.051, 0.007, 0.051, 10)
            })
            labelWrap(g, dx, y + 0.133, -0.169, 0.056, 0.182, k, true)
            if (!(j % 3)) printPanel(g, dx, y, -0.345, 0.09, 0.04, (i + 1) % 3)
          }
          g.paint(2, () =>
            g.rod('94a4a4', [-0.441, y + 0.071, -0.272], [0.441, y + 0.071, -0.272], 0.006, 0.006, 6),
          )
        }
        g.paint(2, () => {
          for (const h of [0.914, 1.442]) g.box('656b65', 0.394, h, -0.354, 0.042, 0.044, 0.127)
          g.rod('acb7ac', [0.394, 0.889, -0.417], [0.394, 1.469, -0.417], 0.021, 0.021, 10)
          g.box('617369', 0, 0.485, -0.36, 1.023, 0.022, 0.028)
          g.box('9cb6b2', 0, 1.911, -0.366, 1.011, 0.019, 0.017)
        })
        printPanel(g, 0, 2.022, -0.376, 0.975, 0.131)
        g.lit('d2ffff', 0, 1.937, -0.376, 0.912, 0.007)
      })
    })
  }
}
