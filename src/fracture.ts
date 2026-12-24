import { labelWrap, printPanel } from './packaging'
import { Model, type Kit, type PieceRole } from './cityModel'
import type { Geo, Mesh, P } from './geo'
import { marketStall } from './cityMarket'
import type { Obstacle } from './physics'

export type Material =
  'house' | 'freight' | 'palm' | 'lamp' | 'stall' | 'bench' | 'van' | 'shade' | 'crate' | 'glass' | 'pot'
export type Break = (kind: Material, draw: (k: Kit) => void) => void
export type Section = { role?: PieceRole; pivot: P; half: P; first: number; count: number }
export type Structure = {
  kind: Material
  walls: Obstacle[]
  sections: Section[]
  meshes: Mesh[]
  damage: number
  broken: boolean
  collapsing?: boolean
  sibling?: Structure
  bay?: import('./building').Bay
  last?: object
}

// Separate collision and render geometry on the same centre seam. Split
// continuous panels but keep bolted wheels and fruit whole on their own side.
export function halves(g: Geo, axis: 0 | 2, cut: number) {
  const groups: number[][] = [[], []]
  clipGrid(g, groups, axis === 0 ? [cut] : [], [], axis === 2 ? [cut] : [])
  const pieces = g instanceof Model ? g.pieces : []
  return groups.map((group, k) => {
    const part = new Model(),
      remap = new Map<number, number>()
    function local(i: number) {
      let j = remap.get(i)
      if (j !== undefined) return j
      j = part.pos.length / 3
      remap.set(i, j)
      part.pos.push(g.pos[3 * i], g.pos[3 * i + 1], g.pos[3 * i + 2])
      part.norm.push(g.norm[3 * i], g.norm[3 * i + 1], g.norm[3 * i + 2])
      part.col.push(g.col[4 * i], g.col[4 * i + 1], g.col[4 * i + 2], g.col[4 * i + 3])
      part.uv.push(g.uv[2 * i], g.uv[2 * i + 1])
      return j
    }
    part.idx = group.map(local)
    for (const { role, indices } of pieces) {
      const center = indices.reduce((v, i) => v + g.pos[3 * i + axis], 0) / indices.length
      if (Number(center > cut) === k) part.pieces.push({ role, indices: indices.map(local) })
    }
    return part
  })
}

export function bulkheads(g: Model, o: Obstacle, freight: boolean) {
  g.paint(2, () => {
    for (const dir of [-1, 1]) {
      if (freight) {
        g.box('463832', o.x, 1.21, o.z + dir * 0.055, 2.18, 2.38, 0.076)
        for (let j = -5; j <= 5; j++)
          g.box('302929', o.x + 0.19 * j, 1.21, o.z + dir * 0.009, 0.061, 2.29, 0.018)
        continue
      }
      g.box('342f2c', o.x, 0.757, o.z + dir * 0.024, 1.96, 0.868, 0.04)
      for (const x of [-0.61, 0, 0.61]) g.box('544c45', o.x + x, 0.746, o.z + dir * 0.011, 0.062, 0.741, 0.019)
      g.box('221f1c', o.x, 1.24, o.z + dir * 0.079, 1.9, 0.07, 0.154)
    }
  })
}

// Clip only triangles crossing a cut, keeping texture and shading data
// continuous across it. Group order is X, Z, then storey (Y).
export function clipGrid(g: Geo, groups: number[][], xs: number[], ys: number[], zs: number[]) {
  const { pos, idx } = g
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
  const cols = xs.length + 1,
    floor = cols * (zs.length + 1)
  const planes = [
    ...ys.map((at) => ({ axis: 1, at, stride: floor })),
    ...xs.map((at) => ({ axis: 0, at, stride: 1 })),
    ...zs.map((at) => ({ axis: 2, at, stride: cols })),
  ]
  function slice(face: number[], k: number, group: number) {
    if (face.length < 3) return
    if (k === planes.length) return emit(face, group)
    const { axis, at, stride } = planes[k]
    let min = Infinity,
      max = -Infinity
    for (const v of face) {
      const t = pos[v * 3 + axis]
      min = Math.min(min, t)
      max = Math.max(max, t)
    }
    if (max <= at) return slice(face, k + 1, group)
    if (min >= at) return slice(face, k + 1, group + stride)
    const [a, b] = split(face, axis, at)
    slice(a, k + 1, group)
    slice(b, k + 1, group + stride)
  }
  function slot(value: number, cuts: number[]) {
    let i = 0
    while (i < cuts.length && value > cuts[i]) i++
    return i
  }
  const section = (v: number) =>
    slot(pos[v * 3], xs) + cols * slot(pos[v * 3 + 2], zs) + floor * slot(pos[v * 3 + 1], ys)
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i],
      b = idx[i + 1],
      c = idx[i + 2],
      group = section(a)
    if (group === section(b) && group === section(c)) groups[group].push(a, b, c)
    else slice([a, b, c], 0, 0)
  }
}

// Sort existing triangles only once at load time. Each falling part can draw
// a slice of the intact object's vertex/index buffers, including its material IDs.
export function partition(g: Model, kind: Material, o: Obstacle) {
  const groups: number[][] = Array.from({ length: 6 }, () => [])
  const p = g.pos,
    idx = g.idx
  // Long surfaces such as the awning, pole and seat must end exactly at
  // a fracture plane. Classifying their triangle centres creates spikes.
  const roles: (PieceRole | undefined)[] = []
  switch (kind) {
    case 'freight':
    case 'van':
      clipGrid(g, groups, [o.x], [1.224], [])
      roles[2] = roles[3] = 'panel'
      break
    case 'palm':
      clipGrid(g, groups, [], [0.41, o.h * 0.52], [])
      break
    case 'lamp':
      clipGrid(g, groups, [], [0.58, o.h * 0.75], [])
      break
    case 'shade':
      clipGrid(g, groups, [o.x - 0.65, o.x + 0.65], [1.6], [])
      break
    case 'bench':
      clipGrid(g, groups, [o.x], [0.66], [])
      break
    case 'stall':
      clipGrid(g, groups, [], [0.957, 2.035], [o.z])
      roles[4] = roles[5] = 'canopy'
      break
    case 'glass':
      clipGrid(g, groups, [o.x], [0.53, 1.3], [])
      break
    case 'crate':
      clipGrid(g, groups, [o.x], o.h > 1.3 ? [1.114] : [], [])
      break
    case 'pot':
      clipGrid(g, groups, [o.x], [], [o.z - 0.52, o.z + 0.52])
      break
    default:
      return []
  }
  for (const piece of g.pieces) {
    roles[groups.length] = piece.role
    groups.push(piece.indices)
  }
  const parts: Section[] = []
  let start = 0
  for (const [section, indices] of groups.entries()) {
    const role = roles[section]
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
    if (role === 'tyre') half.splice(0, 3, 0.136, 0.356, 0.356)
    if (role === 'snow' || role === 'head') {
      const head = role === 'head'
      pivot.splice(0, 3, o.x, head ? 1.107 : 0.553, o.z)
      half.fill(head ? 0.312 : 0.465)
    }
    if (role === 'fruit') half.fill(0.074)
    parts.push({ role, pivot, half, first: start, count: indices.length })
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
