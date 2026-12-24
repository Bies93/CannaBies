import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { atlasZ, atlasSpan } from './layout'
import type { Town } from './physics'
import type { Scene } from './geo'

// Shallow film on a horizontal pavement. Heights and cured pigment are
// independent. Pairwise fluxes transfer volume to lower neighbours, respecting
// dry joints and solid fixtures. Only touched cells advance at a fixed rate.
const side = 448,
  cells = side * side,
  ratio = side / atlasSpan
const at = (x: number, z: number) =>
  Math.floor(x * ratio + side / 2) + side * Math.floor((z - atlasZ) * ratio + side / 2)
const neighbours = [1, -1, side, -side]
export class Runoff {
  readonly texture: RawTexture
  private depth = new Float32Array(cells)
  private pigment = new Float32Array(cells)
  private change = new Float32Array(cells)
  private floor = new Float32Array(cells)
  private active: number[] = []
  private live = new Uint8Array(cells)
  private walls = new Int8Array(cells)
  private version = -1
  private data = new Uint8Array(cells * 4)
  private wait = 0
  constructor(
    scene: Scene,
    private town: Town,
  ) {
    this.texture = RawTexture.CreateRGBATexture(
      this.data,
      side,
      side,
      scene,
      false,
      false,
      Texture.BILINEAR_SAMPLINGMODE,
    )
    this.texture.name = 'Hafen · Flüssigkeitsfilm'
    this.texture.wrapU = this.texture.wrapV = Texture.CLAMP_ADDRESSMODE
    for (let i = 0; i < cells; i++) {
      const x = i % side,
        z = Math.floor(i / side)
      const grain = (Math.imul(i, 15485863) ^ Math.imul(i >>> 4, 91815541)) & 255
      this.floor[i] =
        0.019 * (grain / 255) +
        0.008 * Math.sin(x * 0.73 + z * 0.44) -
        0.022 * Number(x % 6 === 0 || z % 6 === 0)
    }
  }
  reset() {
    if (!this.active.length) return
    this.active.length = 0
    this.live.fill(0)
    this.depth.fill(0)
    this.pigment.fill(0)
    this.data.fill(0)
    this.texture.update(this.data)
    this.wait = 0
  }
  wet(x: number, z: number) {
    return Math.min(1, (this.depth[at(x, z)] || 0) * 6)
  }
  private open(i: number) {
    if (i < side || i >= cells - side || i % side === 0 || i % side === side - 1) return false
    if (!this.walls[i]) {
      this.walls[i] = this.town.clear(
        ((i % side) + 0.5 - side / 2) / ratio,
        (Math.floor(i / side) + 0.5 - side / 2) / ratio + atlasZ,
        0.036,
      )
        ? 1
        : -1
    }
    return this.walls[i] === 1
  }
  private include(i: number) {
    if (this.live[i]) return
    this.active.push(i)
    this.live[i] = 1
  }
  feed(x: number, z: number, amount: number) {
    if (this.version !== this.town.version) {
      this.version = this.town.version
      this.walls.fill(0)
    }
    const i = at(x, z)
    if (!this.open(i)) return
    this.include(i)
    this.depth[i] = Math.min(14, this.depth[i] + amount)
  }
  update(dt: number, quality: number) {
    if (!this.active.length || !dt) return
    this.wait -= dt
    if (this.wait > 0) return
    const interval = quality >= 3 ? 0.073 : quality === 2 ? 0.106 : 0.187
    this.wait = Math.max(0.5 * interval, this.wait + interval)
    if (this.version !== this.town.version) {
      this.version = this.town.version
      this.walls.fill(0)
    }
    const h = this.depth,
      d = this.change,
      a = this.active,
      ink = this.pigment,
      buf = this.data
    {
      const size = a.length
      for (let j = 0; j < size; j++) {
        const i = a[j]
        if (h[i] < 0.049) continue
        for (const offset of neighbours) {
          const k = i + offset
          if (!this.open(k)) continue
          const gradient = h[i] + this.floor[i] - h[k] - this.floor[k] - 0.018
          if (gradient <= 0.011) continue
          const v = Math.min(h[i] * 0.214, gradient * (quality === 3 ? 0.147 : 0.193))
          d[i] -= v
          d[k] += v
          this.include(k)
        }
      }
    }
    // A long free run cannot accumulate unbounded wet cells.
    const extra = Math.max(0, a.length - 13600)
    let count = 0
    for (let j = 0; j < a.length; j++) {
      const i = a[j],
        p = i * 4
      {
        const level = Math.max(0, h[i] + d[i])
        d[i] = 0
        h[i] = Math.max(0, level - interval * (0.0047 + 0.021 * level))
        ink[i] = Math.max(0, Math.min(1, ink[i] + level * 0.68 * interval) - 0.013 * interval)
      }
      if ((!h[i] && !ink[i]) || j < extra) {
        this.live[i] = h[i] = ink[i] = 0
        buf[p] = buf[p + 1] = buf[p + 2] = buf[p + 3] = 0
        continue
      }
      a[count++] = i
      buf[p] = Math.min(255, h[i] * 1260)
      buf[p + 1] = ink[i] * 255
      buf[p + 2] = Math.min(255, Math.max(0, 128 + 424 * (h[i - 1] - h[i + 1])))
      buf[p + 3] = Math.min(255, Math.max(0, 128 + 424 * (h[i - side] - h[i + side])))
    }
    a.length = count
    this.texture.update(buf)
  }
}
