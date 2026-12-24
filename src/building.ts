import { clipGrid, type Structure } from './fracture'
import { Model, timber } from './cityModel'
import { brick, beam } from './cityCraft'
import { rng, clamp, type Geo, type Mesh, type Scene, type ShaderMaterial } from './geo'
import type { Obstacle, Point, Town } from './physics'

export type Bay = {
  frame: Building
  id: number
  upstairs: boolean
  mate: Structure
  adjacent: Structure[]
  strength: number
}
type Layer = {
  mesh: Mesh
  buffer: Uint32Array
  spans: { start: number; count: number }[]
}

// Keep one draw per original material/LOD. When a bay breaks, move its
// triangles to the end of the visible range. Previously detached pieces
// remain to the right of that range, even during overlapping collapses.
export class Building {
  readonly parts: Structure[] = []
  private layers: Layer[] = []
  private xs: number[]
  private zs: number[]
  readonly deck: number
  private cols: number
  private rows: number
  last?: object

  constructor(town: Town, walls: Obstacle[]) {
    const faces = walls.filter((o) => o.kind === 'building')
    const left = Math.min(...faces.map((o) => o.x - o.w)),
      right = Math.max(...faces.map((o) => o.x + o.w))
    const near = Math.min(...faces.map((o) => o.z - o.d)),
      far = Math.max(...faces.map((o) => o.z + o.d))
    const height = Math.max(...faces.map((o) => o.h))
    const lodge = far - near > 12
    this.cols = lodge ? 2 : right - left > far - near ? 3 : 1
    this.rows = lodge ? 6 : this.cols === 1 ? 3 : 1
    const width = (right - left) / this.cols,
      depth = (far - near) / this.rows
    this.xs = Array.from({ length: this.cols - 1 }, (_, i) => left + (i + 1) * width)
    this.zs = Array.from({ length: this.rows - 1 }, (_, i) => near + (i + 1) * depth)
    this.deck = height > 5 ? 3.15 : 2.91
    const size = this.cols * this.rows
    // A continuous foundation closes the hairline gaps between the old
    // overlapping storefront lots. Keep the recessed end of the veranda.
    for (let i = 0; i < 2 * size; i++) {
      const col = i % this.cols,
        row = Math.floor((i % size) / this.cols)
      const z = near + (row + 0.5) * depth
      let x = left + (col + 0.5) * width,
        w = width / 2
      if (lodge && Math.abs(x) < 19.4 && row === this.rows - 1) {
        x += Math.sign(x) * 0.625
        w -= 0.625
      }
      const upper = i >= size
      const box: Obstacle = {
        x,
        z,
        w,
        d: depth / 2,
        h: this.deck,
        r: 0,
        kind: upper ? 'roof' : 'building',
        fragile: true,
      }
      if (upper) box.top = height
      this.parts.push({ kind: 'house', walls: [box], sections: [], meshes: [], damage: 0, broken: false })
    }
    for (const [i, s] of this.parts.entries()) {
      const upstairs = i >= size,
        mate = this.parts[upstairs ? i - size : i + size]
      const adjacent = this.parts.filter(
        (_, k) =>
          Math.floor(k / size) === Math.floor(i / size) &&
          Math.abs((k % this.cols) - (i % this.cols)) +
            Math.abs(Math.floor(k / this.cols) - Math.floor(i / this.cols)) ===
            1,
      )
      s.bay = {
        frame: this,
        id: i,
        upstairs,
        mate,
        adjacent,
        strength: upstairs ? (height > 5 ? 3.85 : 3.1) : lodge ? 4.65 : 4.08,
      }
    }
    // Reassign posts and split awnings on exactly the same planes as the mesh.
    town.setSolid(walls, false)
    for (const o of walls) {
      if (o.kind === 'building') continue
      if (o.r) this.at(o).walls.push(o)
      else {
        const cuts = (center: number, half: number, lines: number[]) => [
          center - half,
          ...lines.filter((v) => Math.abs(center - v) < half - 0.01),
          center + half,
        ]
        const xs = cuts(o.x, o.w, this.xs),
          zs = cuts(o.z, o.d, this.zs)
        for (let i = 1; i < xs.length; i++)
          for (let j = 1; j < zs.length; j++) {
            const piece = {
              ...o,
              x: (xs[i] + xs[i - 1]) / 2,
              z: (zs[j] + zs[j - 1]) / 2,
              w: (xs[i] - xs[i - 1]) / 2,
              d: (zs[j] - zs[j - 1]) / 2,
            }
            const floor = this.at(piece)
            const owner = piece.kind === 'roof' && piece.h >= this.deck ? floor.bay!.mate : floor
            owner.walls.push(piece)
          }
      }
    }
    town.setSolid(
      this.parts.flatMap((p) => p.walls),
      true,
    )
  }

  at(p: Point) {
    const index = (v: number, lines: number[]) => lines.reduce((n, k) => n + Number(v > k), 0)
    return this.parts[index(p.x, this.xs) + this.cols * index(p.z, this.zs)]
  }
  bake(source: Geo, scene: Scene, name: string, mat: ShaderMaterial) {
    const groups: number[][] = this.parts.map(() => [])
    clipGrid(source, groups, this.xs, [this.deck], this.zs)
    const buffer = new Uint32Array(groups.reduce((sum, g) => sum + g.length, 0))
    let start = 0
    const spans = groups.map((g) => {
      const span = { start, count: g.length }
      buffer.set(g, start)
      start += g.length
      return span
    })
    const mesh = source.mesh(scene, name, mat, buffer)
    mesh.freezeWorldMatrix()
    this.layers.push({ mesh, buffer, spans })
    return mesh
  }
  detach(s: Structure) {
    for (const { mesh, buffer, spans } of this.layers) {
      const { start, count } = spans[s.bay!.id]
      if (!count) continue
      const live = mesh.subMeshes[0]
      const end = live.indexCount
      const next = end - count
      if (start !== next) {
        const piece = buffer.slice(start, start + count)
        buffer.copyWithin(start, start + count, end)
        buffer.set(piece, next)
        for (const span of spans) if (span.start > start && span.start < end) span.start -= count
        spans[s.bay!.id].start = next
        mesh.updateIndices(buffer, 0, true)
      }
      if (mesh.isEnabled() && mesh.layerMask) {
        const m = mesh.clone(mesh.name, null, true)
        m.unfreezeWorldMatrix()
        m.subMeshes[0].indexStart = next
        m.subMeshes[0].indexCount = count
        s.meshes.push(m)
      }
      live.indexCount = next
    }
  }
  private exposed?: Mesh
  // Back the open cross-sections with studwork and broken rafters. These
  // faces belong to the surviving neighbour and disappear when it falls.
  reveal(scene: Scene, streets: ShaderMaterial) {
    this.exposed?.dispose()
    const m = new Model()
    for (const s of this.parts) {
      if (s.broken) continue
      const { x, z, w, d, h, top } = s.walls[0],
        bay = s.bay!
      const random = rng(411 + bay.id * 73)
      const floor = top ? h : 0
      const roof = top && top < 5 ? Math.min(top, 3.54) : (top ?? h)
      const height = roof - floor
      if (bay.mate.broken) {
        const y = this.deck + (top ? 0.04 : -0.04)
        m.paint(timber, () => {
          m.box(top ? '533924' : '4e3e32', x, y, z, 2 * w, 0.12, 2 * d)
          for (let i = -2; i <= 2; i++)
            m.box(
              i % 2 ? '38271d' : '795239',
              x + i * w * 0.41,
              y + (top ? -0.093 : 0.093),
              z,
              0.108,
              0.15,
              2 * d + 0.12,
            )
          if (!top)
            for (let j = 0; j < 14; j++) {
              const l = random() * w
              m.at(
                x + (random() - 0.5) * w * 1.35,
                y + 0.12 + random() * 0.13,
                z + (random() - 0.5) * d * 1.4,
                random() * 6.28,
                () => m.box(j % 2 ? '4b3b32' : '76604e', 0, 0, 0, l + 0.3, 0.112, 0.184),
              )
            }
        })
      }
      for (const other of bay.adjacent) {
        if (!other.broken) continue
        const n = other.walls[0],
          side = Math.abs(n.z - z) < 0.1
        const nx = side ? Math.sign(n.x - x) : 0,
          nz = side ? 0 : Math.sign(n.z - z)
        const width = side ? d : Math.min(w, n.w)
        const cx = side ? x + nx * w : Math.abs(n.x) > Math.abs(x) ? n.x : x
        m.at(cx, floor, z + nz * d, Math.atan2(nx, nz), () => {
          m.paint(brick, () => m.box('564438', 0, height / 2, -0.064, 2 * width, height, 0.124))
          const count = Math.ceil((width * 2) / 0.55)
          m.paint(timber, () => {
            for (let j = 0; j <= count; j++) {
              const u = width * ((2 * j) / count - 1)
              const tall = height * (0.6 + 0.4 * random())
              m.box(j % 2 ? '483024' : '37251e', u, tall / 2, 0.019, 0.106, tall, 0.116)
              const l = 0.09 + 0.32 * random()
              m.box('805e42', u, height - 0.09, 0.034, 0.14, 0.145, l)
              if (j % 2 === 0 && height > 0.85)
                beam(
                  m,
                  '85593a',
                  [u, tall * 0.87, 0.106],
                  [u + 0.26, tall * 0.47, 0.17 + random() * 0.35],
                  0.083,
                  0.12,
                )
            }
            for (let j = 0; j < height / 0.21 - 1; j++) {
              const end = width * (0.09 + random() * 0.84),
                dir = j % 2 ? 1 : -1
              m.box(
                j % 3 ? '885e3d' : '61432c',
                dir * (width - end * 0.5),
                0.11 + j * 0.21,
                0.098,
                end,
                0.191,
                0.046,
              )
            }
            m.box('33231c', 0, height - 0.104, 0.044, width * 2, 0.173, 0.184)
            // Splinters project past the saw cut at the two exposed lips.
            for (const sign of [-1, 1]) {
              const edge = sign * (width - 0.085)
              for (let j = 0; j < 7; j++) {
                const y = height * (0.1 + 0.125 * j)
                const l = 0.105 + 0.35 * random()
                m.rod(
                  j % 2 ? '986343' : '473027',
                  [edge, y, -0.085],
                  [edge + sign * 0.068, y - 0.12 * random(), l],
                  0.083,
                  0.012,
                  5,
                )
              }
              if (height > 1.3)
                beam(
                  m,
                  '3a271c',
                  [edge, height - 0.08, -0.14],
                  [edge - 0.03, height - 0.147 - random() * 0.49, 0.37],
                  0.16,
                  0.11,
                )
            }
          })
        })
      }
    }
    this.exposed = m.idx.length ? m.mesh(scene, 'Freigelegtes Fachwerk', streets) : undefined
    this.exposed?.freezeWorldMatrix()
  }
  reset() {
    this.exposed?.dispose()
    this.exposed = undefined
    this.last = undefined
    // No re-upload: all triangles are still present, now in a different order.
    for (const { mesh, buffer } of this.layers) mesh.subMeshes[0].indexCount = buffer.length
  }
}

// A lintel can span a single missing support, but only if both ends
// bear on standing walls. Don't recursively count a floating neighbour.
export function bearing(bay: Bay) {
  function capacity(s: Structure) {
    return s.broken || s.collapsing ? 0 : clamp(1 - s.damage / s.bay!.strength)
  }
  if (!bay.mate.broken && !bay.mate.collapsing) return 1
  const p = bay.mate.walls[0]
  let left = 0,
    right = 0,
    front = 0,
    back = 0
  for (const other of bay.adjacent) {
    const o = other.walls[0],
      k = Math.min(capacity(other), capacity(other.bay!.mate))
    if (Math.abs(o.z - p.z) > 0.1) {
      if (o.z < p.z) front = k
      else back = k
    } else if (o.x < p.x) left = k
    else right = k
  }
  return Math.max(Math.min(left, right), Math.min(front, back))
}
