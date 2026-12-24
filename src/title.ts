import { rng, tau, sin } from './geo'

// Screen-printed boardwalk sign. Retain the lettering as a single piece of
// artwork at all viewport scales, including local file launches without a CDN.
export function paintTitle(canvas: HTMLCanvasElement, winter = false) {
  const W = 1490,
    H = 884
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  const rand = rng(28274)
  const ink = '#201b1a',
    bone = '#fff0ce',
    honey = winter ? '#ffcd72' : '#efb457'
  function path(d: string, color = ink) {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  function tree(x: number, y: number, d: number, angle: number, scale: number) {
    c.save()
    c.translate(x, y)
    c.scale(d * scale, scale)
    c.rotate(angle)
    path('M-16 -4 C-49 61 -58 167 -29 304 L26 307 Q-30 143 7 -2 Z')
    for (let j = 0; j < 13; j++) {
      const a = -2.081 + j * 0.323 + rand() * 0.16
      const length = 146 + rand() * 123
      const width = 29 + rand() * 23
      c.save()
      c.rotate(a)
      const coord = (t: number, s: number) => [length * t, (-0.694 * t + 0.885 * t * t) * length + s]
      c.fillStyle = ink
      for (const side of [-1, 1]) {
        c.beginPath()
        c.moveTo(0, 0)
        for (let i = 1; i <= 27; i++) {
          const t = i / 27
          const span = side * width * Math.pow(sin(Math.PI * t), 0.74)
          const [x, y] = coord(t, span * (0.51 + rand() * 0.57))
          c.lineTo(x + 7, y + 6 * t)
          const [u, v] = coord(t + 0.02, span * 0.248)
          c.lineTo(u, v)
        }
        c.lineTo(length, 0.191 * length)
        c.quadraticCurveTo(length * 0.5, -length * 0.34, 0, 0)
        c.fill()
      }
      c.restore()
    }
    c.restore()
  }
  // Sun, a few birds and the silhouettes of two palms.
  c.save()
  c.beginPath()
  c.arc(744, 359, 328, 0, tau)
  c.clip()
  const g = c.createLinearGradient(0, 31, 0, 623)
  g.addColorStop(0, winter ? '#ff794e' : '#ffd57f')
  g.addColorStop(0.51, '#f9a450')
  g.addColorStop(1, '#c45b33')
  c.fillStyle = g
  c.fillRect(0, 0, W, H)
  for (let y = 285; y < 674; y += 38) c.clearRect(370, y, 749, 4 + (y - 280) * 0.038)
  c.restore()
  tree(562, 223, 1, -0.158, 1.02)
  tree(946, 308, -1, -0.364, 0.652)
  for (let j = 0; j < 3; j++) {
    c.save()
    c.translate(765 + j * 57, 182 - 35 * sin(j * 2.31) - j * 29)
    c.scale(0.818 - j * 0.108, 0.818 - j * 0.108)
    c.rotate(-0.11 + j * 0.153)
    path('M-59 -15Q-27 -25 0 -3Q19 -21 52 -21Q20 -12 -1 8Q-28 -13 -59 -15')
    c.restore()
  }
  c.save()
  c.translate(744, 469)
  c.rotate(-0.058)
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.font = 'italic 900 390px "Barlow Condensed"'
  c.letterSpacing = '-7px'
  const word = 'CANNABIES',
    fit = 1345 / c.measureText(word).width
  c.scale(fit, 1.119)
  c.strokeStyle = ink
  c.lineWidth = 28
  c.strokeText(word, 0, 106)
  c.strokeText(word, 0, 119)
  c.fillStyle = '#775035'
  c.fillText(word, 0, 118)
  c.fillStyle = bone
  c.fillText(word, 0, 104)
  c.restore()
  // Cracked enamel, in type and sun only.
  c.save()
  c.globalCompositeOperation = 'destination-out'
  for (let j = 0; j < 16875; j++) {
    const x = 45 + rand() * (W - 90),
      y = rand() * 677
    c.fillStyle = 'rgba(0,0,0,' + (0.146 + rand() * 0.619) + ')'
    c.fillRect(x, y, 0.51 + 4.37 * rand() ** 3, 0.71 + 3.98 * rand() ** 3)
  }
  for (let j = 0; j < 254; j++) {
    const x = 93 + rand() * (W - 181),
      y = 333 + rand() * 323
    for (let k = 0; k < rand() * 89; k++) {
      const u = x + rand() * 64
      c.fillRect(u, y - (u - x) * 0.071 + rand() * 2.2, rand() * 3.8, rand() * 2.4)
    }
  }
  c.restore()
  c.save()
  c.translate(748, 719)
  c.rotate(-0.09)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.font = '400 205px Yellowtail'
  c.letterSpacing = '-1.6px'
  c.strokeStyle = ink
  c.lineWidth = 25
  c.textAlign = 'center'
  c.strokeText('Bong Beach', 0, 12)
  c.fillStyle = honey
  c.fillText('Bong Beach', 0, 12)
  for (const dir of [-1, 1]) {
    c.save()
    c.scale(dir, 1)
    path('M473 -30 656 -20 486 -10 Z M463 -5 607 3 455 13 Z', honey)
    c.restore()
  }
  c.restore()
  if (winter) {
    // A stitched Santa cap follows the tilt of the sign.
    c.save()
    c.translate(209, 337)
    c.rotate(-0.27)
    c.lineJoin = 'round'
    c.lineWidth = 23
    const cap = (d: string, color: string) => {
      const p = new Path2D(d)
      c.strokeStyle = ink
      c.stroke(p)
      c.fillStyle = color
      c.fill(p)
    }
    cap('M-122 -49 Q19 -355 245 -92 Q165 -120 142 -92 L161 -36 Z', '#bc2034')
    path('M-64 -92 Q47 -218 159 -139 Q43 -154 23 -81Z', '#eb4242')
    cap(
      'M-146 -60 Q-40 -95 147 -61 Q179 -54 170 -15 Q167 6 132 -3 Q-40 -29 -150 10 Q-179 6 -171 -29 Q-168 -54 -146 -60Z',
      '#fff6da',
    )
    cap('M205 -104 Q225 -151 264 -124 Q295 -125 291 -86 Q298 -49 248 -48 Q204 -40 205 -104Z', '#fff7db')
    c.restore()
    for (const [x, y, size] of [
      [1217, 126, 37],
      [1087, 183, 16],
      [1344, 181, 13],
      [464, 189, 19],
      [109, 87, 20],
    ]) {
      c.save()
      c.translate(x, y)
      c.scale(size / 24, size / 24)
      path('M0 -33 Q3 -3 25 0 Q3 2 0 33 Q-3 3 -25 0 Q-3 -3 0 -33', '#fff5d6')
      c.restore()
    }
  }
}
