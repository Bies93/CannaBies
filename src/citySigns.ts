import { Geo, Scene, pi, tau, sin, cos, rng } from './geo'
import { canvasTex } from './coast'
import type { Sign } from './cityModel'

// A single, locally generated decal sheet. Its alpha carries the lost paint so
// the real planks, joints, nail heads and shadows remain visible beneath it.
const labels = [
  'BEACH',
  'HIGH TIDE',
  'OCEAN BAR',
  'TACO LOCO',
  'FISH MARKET',
  'SURF RENTALS',
  'MERCADO',
  'WHARF RECORDS',
  'CAFÉ COCO',
  'AFTER DARK',
  'DIVE SUPPLY',
  'BOARDWALK',
]
const slot = (i: number) => {
  if (i < 12) return [1024 * (i % 2), 192 * Math.floor(i / 2), 1024, 192]
  if (i < 28) return [512 * (i % 4), 1152 + 192 * Math.floor((i - 12) / 4), 512, 192]
  return [256 * (i % 8), 1920, 256, 128]
}
export function createSigns(scene: Scene, prints: Geo, strand: Geo = prints) {
  const tex = canvasTex(scene, 2048, 'Siebdruck', (c) => {
    const cream = '#e5cda9',
      ivory = '#eddec6',
      pale = '#fff1cc',
      mustard = '#e2ae53',
      tar = '#251d18',
      brick = '#ac492a'
    const Q = rng(290421)
    const box = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    function oval(x: number, y: number, rx: number, ry: number, col: string) {
      c.fillStyle = col
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, tau)
      c.fill()
    }
    function star(x: number, y: number, r: number, col: string, k = 5) {
      c.beginPath()
      for (let j = 0; j < k * 2; j++) {
        const a = (pi * j) / k,
          R = r * (j % 2 ? 0.397 : 1)
        c.lineTo(x + sin(a) * R, y - cos(a) * R)
      }
      c.fillStyle = col
      c.fill()
    }
    function line(a: number, b: number, x: number, y: number, col: string, w: number) {
      c.strokeStyle = col
      c.lineWidth = w
      c.beginPath()
      c.moveTo(a, b)
      c.lineTo(x, y)
      c.stroke()
    }
    function type(text: string, x: number, y: number, w: number, h: number, col: string, f = 0, rough = 0) {
      c.save()
      c.font =
        f === 0
          ? '900 128px Arial,sans-serif'
          : f === 1
            ? 'italic 900 128px "Barlow Condensed",sans-serif'
            : f === 2
              ? '400 128px Yellowtail,cursive'
              : f === 3
                ? 'bold 128px Georgia,serif'
                : '128px Arial,sans-serif'
      c.textAlign = 'left'
      c.textBaseline = 'alphabetic'
      const m = c.measureText(text),
        n = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
      c.translate(x - w / 2, y - h / 2)
      c.scale(w / m.width, h / n)
      c.fillStyle = col
      if (rough) {
        let u = 0
        for (let k = 0; k < text.length; k++) {
          const letter = text[k]
          c.save()
          c.translate(u, m.actualBoundingBoxAscent + (Q() - 0.5) * rough)
          c.rotate((Q() - 0.5) * rough * 0.004)
          c.fillText(letter, 0, 0)
          c.restore()
          u = c.measureText(text.slice(0, k + 1)).width
        }
      } else c.fillText(text, 0, m.actualBoundingBoxAscent)
      c.restore()
    }
    function crest() {
      c.fillStyle = cream
      c.beginPath()
      c.moveTo(148, 157)
      c.bezierCurveTo(250, 148, 308, 113, 390, 131)
      c.bezierCurveTo(528, 167, 569, 163, 658, 131)
      c.bezierCurveTo(772, 97, 778, 170, 882, 139)
      c.bezierCurveTo(817, 196, 749, 139, 710, 151)
      c.bezierCurveTo(657, 158, 570, 193, 487, 174)
      c.bezierCurveTo(378, 143, 332, 135, 237, 157)
      c.bezierCurveTo(185, 166, 172, 166, 148, 157)
      c.fill()
      c.beginPath()
      c.moveTo(263, 172)
      c.bezierCurveTo(325, 150, 361, 148, 420, 173)
      c.bezierCurveTo(358, 160, 346, 175, 263, 172)
      c.fill()
    }
    // Paint fails along joins and exposes primer. Rust streaks are longer near
    // the sill and vent, with fine dots and ragged edges around the deep chips.
    function lacquer(w: number, h: number, kind: number) {
      const rnd = rng(774 + kind * 431)
      const speck = (x: number, y: number, r: number, col: string) => {
        const l = 7
        c.fillStyle = col
        c.beginPath()
        for (let i = 0; i < l; i++) {
          const a = (i * tau) / l,
            b = (0.46 + 0.76 * rnd()) * r
          c.lineTo(x + b * cos(a), y + b * 0.698 * sin(a))
        }
        c.fill()
      }
      for (let j = 0; j < 196; j++) {
        let x = 11 + rnd() * (w - 22),
          y = 9 + rnd() * (h - 18)
        if (j < 53) y = 12 + 19 * rnd() ** 3
        else if (j < 111) y = h - 17 - 24 * rnd() ** 2
        else if (j < 157) x = w * [0.039, 0.306, 0.716, 0.979][j % 4] + (rnd() - 0.5) * 8
        const r = 1 + rnd() ** 4 * 5
        if (r > 3.1 && rnd() < 0.63) {
          const end = y + r * (0.61 + 3.146 * rnd())
          line(x, y, x + 0.084 * r, end, '#9b5b39', 0.67 + 0.94 * rnd())
          line(x + r * 0.452, y, x + 0.316 * r, end * 0.84 + 0.16 * y, '#65503c', 0.48 + 0.857 * rnd())
        }
        speck(x - 0.4, y - 0.21, 1.32 * r, '#b4845d')
        speck(x, y, r, rnd() < 0.48 ? '#704736' : '#8c4a26')
        speck(x + 0.07 * r, y, 0.522 * r, '#53382b')
        for (let k = 0; k < 8; k++)
          speck(
            x + (rnd() - 0.5) * 3.81 * r,
            y + (rnd() - 0.5) * 2.248 * r,
            0.65 + 0.479 * rnd(),
            k % 3 ? '#74452f' : '#a58567',
          )
      }
      for (let j = 0; j < 71; j++) {
        const x = rnd() * w,
          y = rnd() * h
        line(
          x,
          y,
          x + 2 + 52 * rnd() ** 2,
          y + 2.2 * (rnd() - 0.5),
          j % 2 ? '#846148' : '#b09a78',
          0.61 + rnd(),
        )
      }
    }
    function patina(w: number, h: number, amount: number) {
      c.save()
      c.globalCompositeOperation = 'destination-out'
      const n = Math.round((w * h * amount) / 84)
      for (let j = 0; j < n; j++) {
        const x = Q() * w,
          y = Q() * h
        c.globalAlpha = 0.13 + 0.87 * Q()
        const l = Q() ** 4 * 9
        box(x, y, 0.76 + l, 0.692 + Q() * 1.643, tar)
        if (l > 6.05) {
          box(x - 3.1, y - 0.997, l * 0.554, 2.1, tar)
          box(x + 1.1, y + 1.6, l * 0.373, 1.3, tar)
        }
      }
      for (let i = 0; i < 32 * amount; i++) {
        c.globalAlpha = 0.17 + 0.49 * Q()
        let x = Q() * w,
          y = Q() * h
        line(x, y, x + w * 0.234 * Q(), y + 0.91 * Q(), tar, 0.6 + 1.27 * Q())
      }
      c.restore()
    }
    for (let i = 0; i < 36; i++) {
      const [x, y, w, h] = slot(i)
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(4, 4, w - 8, h - 8)
      c.clip()
      if (i === 0) {
        type('BEACH', 232, 98, 425, 124, pale, 0, 5)
        star(511, 96, 54, mustard)
        type('MOTEL', 789, 98, 423, 124, pale, 0, 5)
      } else if (i === 1) {
        type('HIGH TIDE', 507, 66, 928, 89, ivory, 1, 9)
        crest()
      } else if (i < 12) {
        const f = [0, 0, 3, 0, 0, 1, 3, 3, 2, 1, 0, 0][i]
        type(
          labels[i],
          510,
          96,
          932,
          f === 2 ? 152 : 116,
          i === 9 ? '#e4b7a3' : i === 6 ? mustard : ivory,
          f,
          3,
        )
        if (i === 2 || i === 7 || i === 4) for (let y of [16, 177]) line(41, y, 983, y, cream, 4)
      } else if (i === 12) {
        // Worn chalk writing, fitted to a tall A-frame at street level.
        for (let j = 0; j < 3; j++) type(['SURF', 'SKATE', 'BEER'][j], 254, 37 + 57 * j, 402, 39, ivory, 1, 7)
      } else if (i === 13) {
        type('AFTER DARK', 254, 155, 442, 41, '#dc7492', 1, 4)
        line(158, 95, 355, 95, '#bc4e6f', 6)
        oval(256, 67, 49, 42, '#e6845d')
        for (let j = 0; j < 3; j++) box(164, 69 + 12 * j, 177, 4, tar)
        for (let k = 0; k < 8; k++) line(158 + 27 * k, 78, 148 + 27 * k, 94, '#d67095', 4)
      } else if (i === 14) {
        type('OPEN', 256, 97, 431, 114, cream, 1, 5)
      } else if (i === 15) {
        lacquer(w, h, i)
      } else if (i === 16 || i === 24) {
        const food = i === 16
        type(food ? 'TACO LOCO' : 'CAFÉ COCO', 254, 28, 291, 31, mustard, 3, 3)
        const items = food
          ? ['Baja fish', 'Carnitas', 'Salsa & chips', 'Limonada']
          : ['Espresso', 'Flat white', 'Coconut latte', 'Banana bread']
        const prices = food ? ['5.50', '4.50', '3.00', '2.50'] : ['2.50', '3.50', '4.20', '4.00']
        for (let j = 0; j < 4; j++) {
          const y = 69 + 31 * j,
            L = items[j].length * 20
          type(items[j], 35 + L * 0.5, y, L, 19, ivory, 3, 4)
          type(prices[j], 425, y, 83, 19, cream, 3, 6)
          for (let x = 57 + L; x < 361; x += 14) oval(x, y + 3, 1.8, 1.4, ivory)
        }
      } else if (i === 17) {
        type('SALT & SUN', 257, 95, 425, 96, mustard, 2)
      } else if (i === 18 || i === 19 || i === 20) {
        box(16, 12, 480, 168, '#cec3a7')
        c.strokeStyle = '#756242'
        c.lineWidth = 7
        c.strokeRect(29, 22, 454, 149)
        type(['4B • 20', 'DX 316', 'CS 728'][i - 18], 256, 89, 392, 82, '#48402f', 0)
        type('BONG BEACH', 256, 146, 201, 23, tar, 0)
      } else if (i === 21) {
        c.save()
        c.translate(118, 101)
        c.rotate(-0.128)
        box(-96, -55, 192, 110, ivory)
        box(-88, -47, 176, 94, '#285456')
        type('PACIFIC', 0, -16, 151, 35, ivory, 0)
        type('COAST', 0, 24, 91, 23, mustard, 1)
        c.restore()
        c.save()
        c.translate(304, 85)
        c.rotate(0.182)
        oval(0, 0, 71, 71, cream)
        oval(0, 0, 62, 62, brick)
        star(0, -8, 45, cream)
        type('1969', 0, 39, 58, 14, ivory)
        c.restore()
        c.save()
        c.translate(425, 117)
        c.rotate(-0.226)
        box(-62, -42, 124, 84, '#e1bd89')
        type('420', 0, 0, 103, 56, '#45392c', 1)
        c.restore()
      } else if (i === 22) {
        c.save()
        c.translate(252, 94)
        c.rotate(-0.027)
        c.fillStyle = cream
        c.beginPath()
        c.roundRect(-228, -74, 456, 148, 34)
        c.fill()
        c.fillStyle = '#324b4f'
        c.beginPath()
        c.roundRect(-219, -65, 438, 130, 26)
        c.fill()
        oval(-140, 0, 55, 55, '#d58b39')
        for (let j = 0; j < 4; j++) box(-198, 1 + 14 * j, 116, 6, '#324b4f')
        type('HIGH TIDE', 61, -18, 268, 49, ivory, 1)
        type('SURF CLUB', 61, 31, 195, 22, cream, 0)
        c.restore()
      } else if (i === 23) {
        type('FRESH', 255, 44, 327, 56, mustard, 1)
        type('CATCH', 255, 122, 398, 71, ivory, 0)
      } else if (i === 25) {
        type('HOT COFFEE', 253, 91, 431, 118, cream, 1, 3)
      } else if (i === 26) {
        lacquer(w, h, i)
      } else if (i === 27) {
        lacquer(w, h, i)
      } else {
        type(String(i - 21).padStart(2, '0'), 128, 64, 129, 79, cream, 0)
      }
      patina(w, h, i > 27 ? 0.269 : i === 21 || i === 22 ? 0.837 : i > 11 ? 0.694 : 1.524)
      c.restore()
    }
    // Old lettering follows the joints in the boards. Bristle marks run along
    // the vertical strokes, fine breaks in the pigment follow the wood grain.
    const strokes = c.getImageData(0, 0, 2048, 192)
    const src = new Uint8ClampedArray(strokes.data),
      ink = strokes.data
    for (let cell = 0; cell < 2; cell++) {
      const n = cell === 0 ? 5 : 6,
        off = 1024 * cell
      const age = rng(7744 + cell)
      for (let j = 7; j < 187; j++) {
        const seam = (0.5 + (j / 192 - 0.5) * 0.956) * n
        const edge = Math.abs(seam - Math.round(seam))
        const wood = 0.883 + 0.069 * sin(j * 0.347) + 0.051 * cos(j * 1.962) + 0.019 * sin(j * 4.92)
        const warp = 1.006 * sin(j * 0.227) * cos(j * 0.039) + 0.67 * age()
        for (let k = 9; k < 1017; k++) {
          const L = Math.round(k + warp + 0.74 * sin(k * 0.072 + j * 0.075) + 0.97 * (age() - 0.5))
          const T = Math.round(j + 0.58 * sin(0.161 * k) + 0.86 * (age() - 0.5) + 0.57 * cos(k * 0.04))
          const f = (j * 2048 + off + k) * 4,
            t = (T * 2048 + off + L) * 4
          const brush = 0.974 + 0.067 * sin(k * 1.4 + j * 0.035) + 0.057 * cos(k * 2.83 + j * 0.011)
          const strength = (cell === 0 ? 1.044 : 0.995) * brush * wood * (0.934 + 0.131 * age())
          const flake = age() * age()
          ink[f] = src[t] * strength
          ink[f + 1] = src[t + 1] * strength
          ink[f + 2] = src[t + 2] * strength
          ink[f + 3] = edge < 0.024 || flake > 0.936 || (edge < 0.098 && flake > 0.711) ? 0 : src[t + 3]
        }
      }
    }
    c.putImageData(strokes, 0, 0)
  })
  const writer =
    (prints: Geo): Sign =>
    (g, i, x, y, z, w, h) => {
      const [l, t, width, height] = slot(i)
      const u = l / 2048,
        v = t / 2048,
        R = (l + width) / 2048,
        B = (t + height) / 2048
      prints.at(...g.origin, g.angle, () =>
        prints.face(
          'ffffff',
          [
            [x - w / 2, y + h / 2, z],
            [x + w / 2, y + h / 2, z],
            [x + w / 2, y - h / 2, z],
            [x - w / 2, y - h / 2, z],
          ],
          [0, 0, -1],
          [u, v, R, v, R, B, u, B],
        ),
      )
    }
  return { tex, sign: writer(prints), beachSign: writer(strand) }
}

export { urbanSigns } from './cityUrbanSigns'
