import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { rng, clamp, pi, sin, cos, type Scene } from './geo'

// Four material tiles with albedo variation, a two-channel slope and a
// material-specific mask. All buffers are generated once, including offline.
const size = 512,
  mask = size - 1
const cache = new WeakMap<Scene, RawTexture>()
function surface() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return canvas.getContext('2d', { willReadFrequently: true })!
}

function stamp() {
  const c = surface()
  c.translate(256, 256)
  c.rotate(-0.083)
  c.strokeStyle = c.fillStyle = '#ffffff'
  for (const [radius, stroke] of [
    [236, 8.4],
    [219, 3.43],
  ]) {
    c.beginPath()
    for (let j = 0; j <= 256; j++) {
      const a = (j * pi) / 128,
        r = radius + 0.9 * cos(9 * a) + 0.84 * sin(4 * a) + 0.37 * cos(19 * a)
      c.lineTo(r * cos(a), r * sin(a))
    }
    c.lineWidth = stroke
    c.stroke()
  }
  c.save()
  c.translate(0, 1)
  for (let i = -3; i <= 3; i++) {
    const n = Math.abs(i),
      h = [202, 166, 141, 96][n],
      w = [19, 13.8, 11, 7][n]
    c.save()
    c.rotate(i * 0.448)
    c.beginPath()
    c.moveTo(0, 2)
    for (let s of [1, -1]) {
      const points: [number, number][] = []
      for (let j = 0; j <= 16; j++) {
        const t = j / 16
        points.push([s * w * Math.pow(sin(pi * t), 0.89) * (j % 2 ? 1 : 0.863), -h * (0.085 + 0.915 * t)])
      }
      if (s < 0) points.reverse()
      for (const [x, y] of points) c.lineTo(x, y)
    }
    c.fill()
    c.restore()
  }
  c.restore()
  // Hand-cut block numerals retain the same shape offline and on mobile.
  c.fillRect(-3, -8, 6, 23)
  c.translate(0, 31)
  c.fill(
    new Path2D('M-97 0 H-64 V69 H-51 V91 H-64 V116 H-90 V91 H-142 V70 Z M-90 28 L-117 69 H-90Z'),
    'evenodd',
  )
  c.fill(
    new Path2D(
      'M-39 38 Q-39 -2 1 -2 Q40 -2 40 33 Q40 54 18 71 L-7 92 H42 V116 H-42 V104 C-42 70 13 55 13 33 Q13 20 1 20 Q-12 20 -12 38 Z',
    ),
  )
  c.fill(
    new Path2D(
      'M99 -2 C156 -2 156 118 99 118 C41 118 41 -2 99 -2 Z M99 21 C78 21 78 94 99 94 C120 94 120 21 99 21 Z',
    ),
    'evenodd',
  )
  const scratch = rng(4843)
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 950; i++) {
    c.globalAlpha = 0.13 + 0.63 * scratch()
    c.fillRect(-232 + 464 * scratch(), -261 + 463 * scratch(), 0.5 + 3.46 * scratch(), 0.61 + 2.2 * scratch())
  }
  return c.getImageData(0, 0, size, size).data
}

// Pressed paper has broad angular creases as well as very fine fibres.
// Draw a light and shadow on opposite sides of each displaced ridge.
function creases(rand: () => number) {
  const c = surface()
  c.fillStyle = '#808080'
  c.fillRect(0, 0, size, size)
  c.lineCap = 'round'
  for (let i = 0; i < 4700; i++) {
    const x = rand() * size,
      y = rand() * size,
      a = rand() * pi * 2
    const l = i < 530 ? 29 + rand() * 74 : 3 + rand() * 27
    const w = i < 530 ? 0.7 + rand() * 2.2 : 0.26 + rand() * 0.35
    const dx = l * cos(a),
      dy = l * sin(a),
      angle = (rand() - 0.5) * 0.24
    c.lineWidth = w
    const midX = x + dx * 0.61 - dy * angle,
      midY = y + dy * 0.61 + dx * angle
    for (const s of [-1, 1]) {
      const tx = s * w * 0.47 * sin(a),
        ty = -s * w * 0.47 * cos(a)
      c.strokeStyle = s < 0 ? 'rgba(26,26,26,.203)' : 'rgba(242,242,242,.23)'
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(midX + tx * 2, midY + ty * 2, x + dx, y + dy)
      c.stroke()
    }
  }
  return c.getImageData(0, 0, size, size).data
}

function layer(rand: () => number, count: number) {
  const field = new Float32Array(count * count),
    step = count / size,
    wrap = count - 1
  for (let i = 0; i < field.length; i++) field[i] = rand() * 2 - 1
  const output = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const b = y * step,
      j = b | 0,
      d = b - j,
      t = d * d * (3 - 2 * d)
    const row = j * count,
      next = ((j + 1) & wrap) * count
    for (let x = 0; x < size; x++) {
      const a = x * step,
        k = a | 0,
        f = a - k,
        u = f * f * (3 - 2 * f),
        right = (k + 1) & wrap
      output[y * size + x] =
        ((1 - u) * field[row + k] + u * field[row + right]) * (1 - t) +
        ((1 - u) * field[next + k] + u * field[next + right]) * t
    }
  }
  return output
}

function cells(rand: () => number, count: number, warp: Float32Array) {
  const x0 = new Float32Array(count ** 2),
    y0 = new Float32Array(count ** 2)
  const output = new Float32Array(size ** 2)
  for (let i = 0; i < x0.length; i++) {
    x0[i] = rand()
    y0[i] = rand()
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const k = x + size * y,
        ix = (x * count) / size + warp[k] * 0.221,
        iy = (y * count) / size + warp[(k + 23141) % size ** 2] * 0.258
      const left = Math.floor(ix) - 1,
        top = Math.floor(iy) - 1
      let best = 8,
        second = 8
      for (let row = top; row < top + 3; row++)
        for (let col = left; col < left + 3; col++) {
          const i = ((row + count) % count) * count + ((col + count) % count)
          const u = ix - (col + x0[i]),
            v = iy - (row + y0[i])
          const r = u * u + v * v
          if (r < best) {
            second = best
            best = r
          } else if (r < second) second = r
        }
      output[k] = Math.sqrt(second) - Math.sqrt(best)
    }
  return output
}
export function heroTexture(scene: Scene) {
  const existing = cache.get(scene)
  if (existing) return existing
  const rand = rng(79619),
    pixels = new Uint8Array(4 * (2 * size) ** 2)
  const logo = stamp(),
    paper = creases(rand)
  const coarse = layer(rand, 8),
    mid = layer(rand, 16),
    fine = layer(rand, 64),
    grain = layer(rand, 256)
  const large = cells(rand, 21, mid),
    small = cells(rand, 59, fine)
  const h = new Float32Array(size ** 2)
  for (let tile = 0; tile < 4; tile++) {
    const base = (tile & 1) * size + Math.floor(tile / 2) * 2 * size ** 2
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = y * size + x,
          k = 4 * (base + y * size * 2 + x)
        const n = coarse[i] * 0.32 + mid[i] * 0.23 + fine[i] * 0.27 + grain[i] * 0.18
        const w = rand() - 0.5
        const channel = clamp(1 - large[i] * 7.31),
          pores = clamp(1 - small[i] * 7.12)
        let shade = 0.5,
          a = 1
        if (tile === 0) {
          const fibre = (paper[i * 4] - 128) / 127
          shade = 0.549 + n * 0.439 + fibre * 0.726 + 0.161 * w - 0.087 * channel
          h[i] = 0.821 * n + fibre * 0.882 - 0.102 * channel + w * 0.062
          a = logo[i * 4 + 3] / 255
        } else if (tile === 1) {
          shade = 0.51 + n * 0.18 + w * 0.207 - 0.098 * pores
          h[i] = 0.237 * grain[i] + small[i] * 0.25 + n * 0.49 + w * 0.125 - 0.164 * pores
          a = clamp((0.36 + grain[i] * 0.92 + 0.84 * w) ** 2)
        } else if (tile === 2) {
          shade = 0.498 + 0.35 * n + 0.106 * pores + 0.195 * channel + 0.213 * w
          h[i] = n * 0.53 + grain[i] * 0.133 + 0.066 * channel + 0.088 * pores + w * 0.1
          a = clamp(0.736 * channel + 0.274 * pores)
        } else {
          shade = 0.55 + n * 0.65 + w * 0.291 - channel * 0.24 - pores * 0.125
          h[i] = n + coarse[i] * 0.18 + grain[i] * 0.23 + w * 0.16 - channel * 0.312 - pores * 0.094
          a = clamp(0.44 + channel * 0.45 + pores * 0.28 + n * 0.739 + w * 0.27)
        }
        pixels[k] = Math.round(clamp(shade) * 255)
        pixels[k + 3] = Math.round(a * 255)
      }
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const k = 4 * (base + y * size * 2 + x)
        const dx = h[((x - 1) & mask) + size * y] - h[((x + 1) & mask) + size * y]
        const dy = h[x + size * ((y - 1) & mask)] - h[x + size * ((y + 1) & mask)]
        pixels[k + 1] = Math.round(clamp(0.5 + dx * 0.87) * 255)
        pixels[k + 2] = Math.round(clamp(0.5 + dy * 0.87) * 255)
      }
  }
  const map = RawTexture.CreateRGBATexture(
    pixels,
    size * 2,
    size * 2,
    scene,
    true,
    false,
    Texture.TRILINEAR_SAMPLINGMODE,
  )
  map.name = 'Materialien · Papier, Nappa, Blattstruktur, Glut'
  map.anisotropicFilteringLevel = 4
  cache.set(scene, map)
  return map
}
