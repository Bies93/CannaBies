import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { cos, rng, sin, type Scene } from './geo'

// Four sprays in one sheet. Painting both sides of each lateral shoot
// preserves the spaces between needles without individual needle meshes.
export function firTexture(scene: Scene) {
  const page = document.createElement('canvas')
  page.width = 512
  page.height = 1024
  const p = page.getContext('2d')!
  const random = rng(98126)
  p.lineCap = 'round'
  function brush(x: number, y: number, a: number, b: number, w: number, tint: string) {
    p.strokeStyle = tint
    p.lineWidth = w
    p.beginPath()
    p.moveTo(x, y)
    p.lineTo(a, b)
    p.stroke()
  }
  function twig(x: number, y: number, a: number, b: number, tone: number, snow: boolean) {
    const dark = ['#162f25', '#1c402e', '#204639', '#274f3b']
    const mid = ['#29503a', '#315940', '#426749', '#4c704e']
    const tips = ['#507346', '#608756', '#71935f', '#90a469']
    const dx = a - x,
      dy = b - y
    const theta = Math.atan2(dy, dx)
    brush(x, y, a, b, 4, '#423422')
    for (let i = 0; i < 42; i++) {
      const t = i / 42
      const rootX = x + t * dx
      const rootY = y + t * dy
      for (const side of [-1, 1]) {
        const turn = theta + side * (0.29 + 0.99 * random()) * (1 - 0.38 * t)
        const len = (8 + 18 * random()) * (1 - 0.42 * t)
        const h = cos(turn) * len,
          k = sin(turn) * len
        brush(
          rootX,
          rootY,
          rootX + h,
          rootY + k,
          1.3 + 1.9 * random(),
          random() > 0.56 ? mid[tone] : dark[tone],
        )
        if (random() > 0.54)
          brush(rootX + h * 0.34, rootY + k * 0.34, rootX + h, rootY + k, 1 + random(), tips[tone])
      }
    }
    if (!snow) return
    const start = 0.23 + random() * 0.26
    for (let i = 0; i < 32; i++) {
      const t = start + random() * 0.43
      const u = x + t * dx + random() * 11 - 5
      const v = y + t * dy + random() * 6 - 3
      const r = 2 + random() * 8
      brush(u - 0.11 * r, v + r * 0.42, u + r, v + 0.36 * r, 1.47 * r, '#91a7bb')
      brush(u, v, u + r, v - 0.24 * r, 1.23 * r, i % 3 ? '#d1e1ea' : '#eaf3f8')
    }
  }
  for (let variant = 0; variant < 4; variant++) {
    p.save()
    p.translate(0, 128 + variant * 256)
    brush(2, 0, 476, 1, 7, '#523c29')
    for (let layer = 0; layer < 2; layer++) {
      for (let j = 0; j < 15; j++) {
        for (const side of [-1, 1]) {
          const u = (j + 0.75 * random()) / 15
          const x = 8 + 408 * u
          const y = side * random() * 7
          const reach = layer ? 0.55 : 1
          const spread = (0.53 + 0.47 * sin(2.82 * u + 0.31)) * (0.71 + 0.28 * random())
          const tipX = Math.min(479, x + reach * (57 + 57 * random()))
          const tipY = side * reach * (97 - 44 * Math.max(0, u - 0.69)) * spread
          twig(
            x,
            y,
            tipX,
            tipY,
            Math.min(3, layer + Math.floor(random() * 2 + u)),
            layer === 1 && random() < variant * 0.213,
          )
        }
      }
    }
    twig(399, -1, 484, 0, 2, false)
    p.restore()
  }
  const bytes = p.getImageData(0, 0, page.width, page.height).data
  // Premultiplied filtering avoids pale borders and preserves the colour
  // of individual needles across the smaller mip levels.
  for (let i = 0; i < bytes.length; i += 4) {
    const a = bytes[i + 3] / 255
    bytes[i] *= a
    bytes[i + 1] *= a
    bytes[i + 2] *= a
  }
  const sheet = RawTexture.CreateRGBATexture(
    new Uint8Array(bytes.buffer),
    page.width,
    page.height,
    scene,
    true,
    false,
    Texture.TRILINEAR_SAMPLINGMODE,
  )
  sheet.name = 'Küstentannen · Zweige und Raureif'
  sheet.anisotropicFilteringLevel = 2
  sheet.wrapU = sheet.wrapV = Texture.CLAMP_ADDRESSMODE
  return sheet
}
