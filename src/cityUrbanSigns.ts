import { Geo, Scene, pi, tau, sin, cos, rng } from './geo'
import { canvasTex } from './coast'
import type { Sign } from './cityModel'

function slot(i: number) {
  if (i < 2) return [1024 * i, 0, 1024, 256]
  if (i < 14) return [((i - 2) % 4) * 512, 256 + Math.floor((i - 2) / 4) * 384, 512, 384]
  if (i < 26) return [((i - 14) % 4) * 512, 1408 + Math.floor((i - 14) / 4) * 160, 512, 160]
  return [((i - 26) % 16) * 128, 1888, 128, 160]
}

export function urbanSigns(scene: Scene, prints: Geo) {
  const tex = canvasTex(scene, 2048, 'Küste – Graffiti und Emaille', (c) => {
    const salt = '#decbb2',
      white = '#ead9c3',
      tar = '#332a23',
      rust = '#824735',
      aqua = '#365c60',
      red = '#a43e2d',
      sand = '#b08752'
    let Q = rng(1134)
    const rect = (col: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    const oval = (col: string, x: number, y: number, w: number, h = w) => {
      c.fillStyle = col
      c.beginPath()
      c.ellipse(x, y, w, h, 0, 0, tau)
      c.fill()
    }
    function star(x: number, y: number, r: number, col: string, n = 5) {
      c.fillStyle = col
      c.beginPath()
      for (let i = 0; i < 2 * n; i++) {
        let a = (i * pi) / n,
          l = i % 2 ? r * 0.41 : r
        c.lineTo(x + sin(a) * l, y - cos(a) * l)
      }
      c.fill()
    }
    const line = (col: string, w: number, ...points: number[]) => {
      c.beginPath()
      c.lineWidth = w
      c.strokeStyle = col
      for (let j = 0; j < points.length; j += 2) c.lineTo(points[j], points[j + 1])
      c.stroke()
    }
    function type(
      text: string,
      x: number,
      y: number,
      w: number,
      h: number,
      col: string,
      italic = false,
      skew = 0,
    ) {
      c.save()
      c.font = italic ? 'italic 900 128px "Barlow Condensed",sans-serif' : '900 128px Arial,sans-serif'
      c.textAlign = 'left'
      c.textBaseline = 'alphabetic'
      const m = c.measureText(text)
      c.translate(x - w / 2, y - h / 2)
      c.scale(w / m.width, h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent))
      c.transform(1, 0, skew, 1, 0, 0)
      c.fillStyle = col
      c.fillText(text, 0, m.actualBoundingBoxAscent)
      c.restore()
    }

    function paintLoss(w: number, h: number, amount: number) {
      c.save()
      c.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < (w * h * amount) / 211; i++) {
        c.globalAlpha = 0.27 + 0.73 * Q()
        const l = 1 + Q() ** 3 * 6,
          x = w * Q(),
          y = h * Q()
        rect(tar, x, y, l, 1 + Q() * 3)
        if (l > 5 && Q() > 0.71) rect(tar, x - 1, y - 2, 2 + l * 0.411, 2.4)
      }
      for (let k = 0; k < 11 * amount; k++) {
        const x = Q() * w,
          y = Q() * h
        c.globalAlpha = 0.25 + 0.75 * Q()
        line(tar, 0.54 + Q(), x, y, x + 0.21 * w * Q(), y + 34 * (Q() - 0.5))
      }
      c.restore()
    }
    // Letterforms drawn from individual, tapered brush strokes. A little dry paint
    // is left behind at the starts and ends of the broad marks.
    function tide() {
      const letters: Record<string, number[][]> = {
        H: [
          [34, 9, 13, 121],
          [4, 75, 97, 46],
          [99, 8, 72, 125],
        ],
        I: [[43, 8, 19, 124]],
        G: [[96, 12, 72, 11, 45, 24, 24, 48, 11, 84, 12, 106, 28, 119, 51, 117, 77, 102, 92, 67, 48, 79]],
        T: [
          [3, 22, 113, 8],
          [66, 21, 34, 123],
        ],
        D: [
          [33, 19, 12, 122],
          [9, 17, 51, 9, 84, 12, 98, 33, 96, 55, 83, 82, 59, 103, 23, 118, 8, 116],
        ],
        E: [
          [31, 24, 12, 119],
          [12, 21, 104, 8],
          [15, 75, 82, 57],
          [6, 119, 85, 111],
        ],
      }
      c.save()
      c.translate(19, 23)
      c.rotate(-0.006)
      for (let ch of 'HIGH TIDE') {
        if (ch === ' ') {
          c.translate(61, 1)
          continue
        }
        const width = ch === 'I' ? 64 : 126
        c.save()
        c.translate(0, -3 + 7 * Q())
        c.rotate((Q() - 0.45) * 0.054)
        for (let a of letters[ch]) {
          c.lineJoin = 'round'
          c.lineCap = 'round'
          line(salt, 19.5, ...a)
          for (let j = 0; j < 12; j++) {
            c.save()
            c.globalAlpha = 0.41 + 0.59 * Q()
            c.translate((Q() - 0.5) * 23, (Q() - 0.5) * 18)
            line(white, 0.42 + Q(), ...a)
            c.restore()
          }
        }
        c.restore()
        c.translate(width, 0)
      }
      c.restore()
      c.fillStyle = salt
      c.beginPath()
      c.moveTo(37, 235)
      c.bezierCurveTo(221, 177, 273, 158, 396, 185)
      c.bezierCurveTo(497, 203, 517, 218, 643, 179)
      c.bezierCurveTo(757, 140, 869, 158, 987, 216)
      c.bezierCurveTo(823, 188, 777, 167, 681, 194)
      c.bezierCurveTo(521, 235, 463, 221, 362, 202)
      c.bezierCurveTo(244, 173, 212, 218, 37, 235)
      c.fill()
      c.beginPath()
      c.moveTo(253, 226)
      c.bezierCurveTo(341, 180, 359, 237, 461, 223)
      c.bezierCurveTo(329, 251, 358, 201, 253, 226)
      c.fill()
      c.beginPath()
      c.moveTo(708, 201)
      c.bezierCurveTo(756, 217, 808, 183, 881, 219)
      c.bezierCurveTo(793, 213, 728, 246, 708, 201)
      c.fill()
    }
    // Layered street marks rather than identical repeated text decals.
    function tag(x: number, y: number, size: number, tint: string, seed: number) {
      c.save()
      c.translate(x, y)
      c.rotate((Q() - 0.5) * 0.49)
      c.scale(size, size)
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.strokeStyle = tint
      for (let j = 0; j < 4; j++) {
        let p = j * 61
        const s = Q()
        const curves = [
          [p + 4, 108, p + 26, 51, p + 67, 17, p + 58, 62, p + 18, 66, p + 63, 121],
          [p - 8, 37, p + 41, 9, p + 6, 117, p + 72, 78, p + 24, 75, p + 38, 53, p + 67, 38],
          [p + 64, 2, p + 13, 37, p + 54, 70, p - 4, 120, p + 77, 95],
          [p - 4, 119, p + 36, 3, p + 31, 79, p + 65, 8, p + 58, 121],
          [p + 19, 117, p + 9, 62, p + 45, 12, p + 53, 72, p + 11, 61, p + 66, 89, p + 21, 115],
        ]
        const points = curves[(seed + j + Math.floor(4 * s)) % 5]
        for (let q = 0; q < 3; q++) {
          c.globalAlpha = 0.28 + q * 0.261
          line(tint, 17 - q * 4, ...points)
        }
        if (j === 0 || j === 3)
          for (let k = 0; k < 2; k++) {
            const u = p + 14 + 18 * Q()
            line(tint, 2 + Q(), u, 91, u - 0.6, 122 + 17 * Q())
          }
      }
      c.globalAlpha = 0.83
      line(tint, 5.1, -13, 143, 238, 111, 279, 79, 238, 147, 204, 154)
      for (let k = 0; k < 173; k++) oval(tint, 268 * Q(), 136 * Q(), 0.2 + 1.6 * Q())
      c.restore()
    }
    function weather(w: number, h: number, i: number) {
      const palette =
        i === 7 ? ['#6a6056', '#716454', '#85786a', '#8e7c68'] : ['#584538', '#746454', '#886647', '#706257']
      for (let j = 0; j < 94; j++) {
        const x = Q() * w,
          y = Q() < 0.48 ? 12 + Q() * 27 : h - 13 - Q() * 38
        const l = (0.04 + Q() ** 3 * 0.732) * h * (y < h * 0.5 ? 1 : -1)
        const col = palette[Math.floor(Q() * 4)]
        c.globalAlpha = 0.39 + 0.46 * Q()
        for (let k = 0; k < 7; k++) {
          const a = Q(),
            u = x + 0.048 * (Q() - 0.5) * w
          line(col, 0.81 + 2.42 * Q(), u, y, u + 4 * Q(), y + l * a)
          for (let m = 0; m < 8; m++)
            oval(col, u + 16 * (Q() - 0.5), y + l * a * Q(), 0.311 + Q() * 1.14, 1.1 + Q() ** 2 * 4.186)
        }
      }
      c.globalAlpha = 0.719
      for (let k = 0; k < 5; k++) {
        let x = 25 + (w - 38) * Q(),
          y = 39 + 0.53 * h * Q()
        const direction = (Q() - 0.5) * 12
        for (let q = 0; q < 9; q++) {
          const v = x + direction + (Q() - 0.5) * 14,
            b = y + 5 + 9 * Q()
          line('#504436', 0.421 + 1.301 * Q(), x, y, v, b)
          if (q === 5) line('#665b4c', 0.951, v, b, v + 14, b + 6, v + 11, b + 12, v + 23, b + 26)
          x = v
          y = b
        }
      }
      c.globalAlpha = 1
    }
    function poster(x: number, y: number, size: number, color: string, t: string) {
      c.save()
      c.translate(x, y)
      c.rotate(1.293 * (Q() - 0.5))
      c.scale(size, size)
      rect(salt, -81, -108, 162, 216)
      rect(color, -74, -102, 148, 182)
      type(t, 0, -59, 127, 49, salt, true)
      star(0, 20, 43, salt, 5)
      rect(tar, -59, 88, 118, 3)
      rect(tar, -44, 94, 91, 2)
      c.restore()
    }
    for (let i = 0; i < 42; i++) {
      const [x, y, w, h] = slot(i)
      Q = rng(6184 + 13 * i)
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(4, 4, w - 8, h - 8)
      c.clip()
      let age = 1.228
      if (i === 0) {
        type('BEACH', 228, 125, 397, 168, white)
        star(510, 127, 64, white)
        type('MOTEL', 791, 125, 396, 168, white)
      } else if (i === 1) tide()
      else if (i === 2) {
        const pink = '#f883b0'
        c.shadowColor = '#ef188f'
        c.shadowBlur = 18
        type('AFTER DARK', 257, 318, 428, 42, pink, true)
        c.strokeStyle = pink
        c.lineJoin = 'round'
        c.lineWidth = 7
        c.strokeRect(21, 19, 470, 346)
        line(pink, 5, 92, 245, 143, 245)
        line(pink, 5, 358, 245, 419, 245)
        age = 0.346
      } else if (i < 7) {
        const t = ['#504033', '#384851', '#743635', '#253839']
        tag(69, 46, 1.249, t[(i + 2) % 4], i)
        tag(203, 144, 0.826, t[i % 4], i + 4)
        tag(7, 179, 0.711, t[(i + 3) % 4], i + 2)
        line(t[(i + 1) % 4], 7, 196, 76, 167, 18, 224, 42, 247, 16, 268, 48, 314, 26, 291, 70)
        age = 5.61
      } else if (i < 10) {
        weather(w, h, i)
        age = 2.334
      } else if (i === 10 || i === 11) {
        if (i === 10) {
          poster(151, 213, 1.043, rust, 'LIVE')
          poster(308, 114, 0.768, aqua, 'JAZZ')
          poster(389, 246, 0.826, '#53484a', '08/21')
          tag(71, 219, 0.986, tar, 5)
        } else {
          rect('#362f29', 62, 47, 384, 287)
          rect(salt, 69, 55, 369, 268)
          type('BEER', 252, 119, 289, 89, rust, true)
          type('ON TAP', 252, 198, 311, 39, tar)
          type('4.20', 253, 262, 229, 61, tar)
        }
        age = 3.62
      } else if (i === 12) {
        for (let j = 0; j < 3; j++) type(['SURF', 'SKATE', 'BEER'][j], 251, 76 + j * 116, 392, 73, white, true)
      } else if (i === 13) {
        type('STAFF ONLY', 256, 198, 432, 249, salt)
        age = 2.126
      } else if (i === 14 || i === 15 || i === 16) {
        // Old surf rental and radio-station stickers on the camper.
        poster(79, 75, 0.491, red, 'LIVE')
        poster(181, 78, 0.681, aqua, '69')
        oval(salt, 297, 81, 62)
        oval('#7d4d3e', 297, 81, 56)
        star(297, 81, 49, salt)
        poster(413, 87, 0.534, '#373332', '420')
        age = 3.71
      } else if (i === 17) {
        rect(salt, 39, 9, 434, 141)
        rect(aqua, 46, 15, 420, 129)
        type('HIGH TIDE', 256, 56, 372, 48, salt, true)
        type('SURF CLUB', 262, 111, 276, 24, salt)
      } else if (i === 18) {
        rect('#c2a159', 22, 14, 466, 131)
        rect('#61523f', 31, 22, 448, 115)
        rect('#c1a05d', 36, 27, 438, 105)
        type('4B • 20', 256, 78, 376, 73, '#573e2f')
      } else if (i === 19) {
        c.save()
        c.translate(256, 80)
        oval(salt, 0, 0, 169, 74)
        oval('#6f452e', 0, 0, 153, 67)
        type('PACIFIC', 0, -16, 246, 39, salt)
        type('COAST', 0, 28, 173, 29, salt, true)
        c.restore()
      } else if (i === 20 || i === 21) {
        tag(42, 13, 1.005, i % 2 ? salt : tar, i)
        poster(361, 59, 0.511, sand, '69')
        poster(439, 83, 0.447, aqua, 'S')
        age = 5.264
      } else if (i <= 24) {
        weather(w, h, i)
        age = 2.98
      } else if (i === 25) {
        rect('#b49560', 19, 14, 479, 132)
        rect('#544637', 25, 24, 467, 114)
        type('DISPOSAL', 256, 87, 399, 67, salt, true)
        age = 2.743
      } else {
        type(String(i - 15), 65, 84, 86, 103, '#48372b', true)
      }
      paintLoss(w, h, age)
      c.restore()
    }
  })
  const sign: Sign = (g, i, x, y, z, w, h) => {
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
  return { tex, sign }
}
