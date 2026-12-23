import { canvasTex } from './coast'
import { Geo, type Scene, rng, tau } from './geo'
import { flowerBeds } from './cityGarden'

// Salt-damaged ink on the inner walls of the concrete planters. Coordinates
// are shared with the planter meshes, so the artwork moves with the masonry.
export function streetArt(scene: Scene) {
  const prints = new Geo(),
    rand = rng(439632)
  const tex = canvasTex(
    scene,
    1536,
    'Siebdruck',
    (c) => {
      function sticker(x: number, y: number, angle: number, h: number, i: number) {
        c.save()
        c.translate(x, y)
        c.rotate(angle)
        c.scale(h / 100, h / 100)
        const ink = ['#94413a', '#354947', '#1f2426', '#943a23'][i % 4]
        c.fillStyle = '#cec5a8'
        c.fillRect(-39, -50, 78, 100)
        c.fillStyle = ink
        c.fillRect(-33, -45, 66, 61)
        c.font = '900 22px Arial'
        c.textAlign = 'center'
        c.fillText(['420', 'BAY', 'C B', 'SURF'][i % 4], 0, 39, 65)
        c.fillStyle = '#dac9b9'
        c.beginPath()
        c.arc(0, -18, 18, 0, tau)
        c.fill()
        c.strokeStyle = ink
        c.lineWidth = 7
        c.beginPath()
        c.moveTo(-26, -6)
        c.lineTo(26, -22)
        c.stroke()
        c.globalCompositeOperation = 'destination-out'
        for (let j = 0; j < 57; j++)
          c.fillRect(rand() * 85 - 42, rand() * 99 - 49, 1 + rand() * 2.9, rand() * 3.24)
        c.restore()
      }
      for (const s of [-1, 1]) {
        c.save()
        c.translate(0, s < 0 ? 0 : 256)
        c.beginPath()
        c.rect(0, 0, 1536, 256)
        c.clip()
        for (let j = 0; j < 12; j++)
          sticker(38 + rand() * 1440, rand() * 183 + 43, 0.86 * rand() - 0.43, rand() * 41 + 29, j)
        const ox = s < 0 ? 957 : 142
        c.save()
        c.translate(ox, 64)
        c.transform(1.566, -0.063, -0.216, 1.106, 0, 0)
        c.lineJoin = 'round'
        c.lineCap = 'round'
        const tag = new Path2D(
          'M26 114 L43 12 M-7 54 Q64 -14 77 17 Q91 37 39 63 Q111 42 79 80 Q57 105 13 113 M101 40 L95 98 M106 24 L118 14 M131 68 Q171 65 167 41 Q147 30 126 80 Q124 117 221 66 M250 47 Q240 8 190 44 Q159 69 228 63 Q265 63 179 110 M22 142 Q105 106 285 105 L254 129',
        )
        c.shadowColor = '#aca694'
        c.shadowBlur = 6
        c.lineWidth = 15
        c.strokeStyle = '#ece4db'
        c.stroke(tag)
        c.shadowBlur = 0
        c.restore()
        for (let i = 0; i < 20; i++)
          sticker(rand() * 1470 + 32, rand() * 192 + 33, -0.513 + rand(), rand() * 43 + 13, i + 7)
        sticker(s < 0 ? 1374 : 134, 76, -0.246, 82, 0)
        sticker(s < 0 ? 731 : 701, 154, 0.179, 74, 2)
        c.restore()
      }
      const screen = c.getImageData(0, 0, 1536, 512)
      const data = screen.data
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue
        const age = rand() * 0.339 + 0.668
        data[i] *= age
        data[i + 1] *= age
        data[i + 2] *= age
        if (rand() < 0.115) data[i + 3] = 0
      }
      c.putImageData(screen, 0, 0)
    },
    512,
  )
  tex.anisotropicFilteringLevel = 8
  for (const { x, z } of flowerBeds) {
    const s = x < 0 ? -1 : 1,
      wall = x - s * 0.651
    const u = s < 0 ? 0 : 0.5,
      l = z + s * 1.632,
      r = z - s * 1.632
    prints.face(
      'ffffff',
      [
        [wall, 0.586, l],
        [wall, 0.586, r],
        [wall, 0.085, r],
        [wall, 0.085, l],
      ],
      [-s, 0, 0],
      [0, u, 1, u, 1, u + 0.5, 0, u + 0.5],
    )
  }
  return { tex, prints }
}
