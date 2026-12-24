import { rng, sin, cos, tau } from './geo'

// Shared travel poster for loading and the shorter, right-aligned pause header.
// Both are drawn once per season without any extra texture request.
export function paintBeach(canvas: HTMLCanvasElement, winter = false, banner = false) {
  const c = canvas.getContext('2d')!,
    r = rng(78446)
  canvas.width = 1800
  canvas.height = banner ? 432 : 990
  if (banner) c.translate(0, -201)
  const path = (pts: number[][], color: string, line = 0) => {
    c.beginPath()
    for (const [x, y] of pts) c.lineTo(x, y)
    if (line) {
      c.lineWidth = line
      c.strokeStyle = color
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  const disc = (x: number, y: number, d: number, col: string, line = 0) => {
    c.beginPath()
    c.arc(x, y, d, 0, tau)
    if (line) {
      c.strokeStyle = col
      c.lineWidth = line
      c.stroke()
    } else {
      c.fillStyle = col
      c.fill()
    }
  }
  const sky = c.createLinearGradient(0, 0, 0, 990)
  for (const [p, col] of [
    [0, '#1c1732'],
    [0.24, '#7c4255'],
    [0.48, '#ec8057'],
    [0.556, '#ffc079'],
    [0.558, '#804560'],
    [0.743, '#241831'],
    [1, '#130f21'],
  ] as const)
    sky.addColorStop(
      p,
      winter
        ? {
            0: '#060e32',
            0.24: '#123566',
            0.48: '#60558b',
            0.556: '#dc91a0',
            0.558: '#463b67',
            0.743: '#101e3d',
            1: '#070e1c',
          }[p]
        : col,
    )
  c.fillStyle = sky
  c.fillRect(0, 0, 1800, 990)
  const sunX = banner ? 1075 : 495,
    sunY = winter ? 345 : 483
  const sun = c.createRadialGradient(sunX, sunY, 45, sunX, sunY, 394)
  sun.addColorStop(0, winter ? '#aaceff76' : '#ffb34799')
  sun.addColorStop(1, winter ? '#98cfff00' : '#ff942c00')
  c.fillStyle = sun
  c.fillRect(0, 0, 1800, 890)
  for (let i = 0; i < 158; i++) disc(r() * 1800, r() * 347, r() * 1.7, '#ffecd283')
  for (let j = 0; j < 90; j++) {
    const x = r() * 1800,
      y = 125 + r() * 380,
      w = 40 + r() * 380
    path(
      [
        [x - w, y],
        [x, y - r() * 13],
        [x + w * 0.21, y - 5],
        [x + w, y + 1],
      ],
      j % 2 ? (winter ? '#ccd9ff19' : '#ffa37523') : '#45244921',
    )
  }
  if (winter) {
    disc(sunX, sunY, 70, '#fff6d8')
    disc(sunX - 17, sunY + 24, 22, '#eddabe80')
    disc(sunX + 11, sunY + 36, 11, '#eddabe80')
    disc(sunX + 28, sunY - 24, 15, '#eddbbf71')
  } else {
    c.save()
    c.beginPath()
    for (let j = 0; j < 32; j++) c.rect(sunX - 215, 310 + j * 8, 420, 8 - Math.max(0, j - 14) * 0.29)
    c.clip()
    disc(sunX, sunY, 122, '#ffde8a')
    c.restore()
  }
  for (let j = 0; j < 3; j++) {
    const h = 545 + j * 6,
      pts = [[0, h]]
    for (let x = 0; x <= 1800; x += 16)
      pts.push([
        x,
        h - Math.max(0, 16 + 42 * cos(x * 0.004 + j * 0.33) + sin(x * 0.016 + j * 2) * 16 + r() * 9),
      ])
    path(
      [...pts, [1800, h]],
      (winter ? ['#554677', '#353767', '#21234a'] : ['#ae5455', '#873b50', '#642e48'])[j],
    )
  }
  for (let i = 0; i < 1050; i++) {
    const x = r() * 1800,
      y = 560 + 185 * r(),
      w = (1 + r() * 28) * (1 + (y - 560) * 0.015)
    c.fillStyle =
      Math.abs(x - sunX - 3) < 46 + 0.61 * (y - 560) + r() * 46
        ? winter
          ? '#f4faff9e'
          : '#ffc67678'
        : '#f3a78420'
    c.fillRect(x, y, w, r() * 3)
  }
  const wharf = winter ? '#0c142e' : '#351d36'
  path(
    [
      [1250, 522],
      [1800, 522],
    ],
    wharf,
    14,
  )
  for (let i = 0; i < 22; i++)
    path(
      [
        [1252 + 26 * i, 522],
        [1253 + 26 * i, 577],
      ],
      wharf,
      5,
    )
  const x = 1432,
    y = 380
  for (const s of [-1, 1])
    path(
      [
        [x, y],
        [x + s * 53, 522],
      ],
      wharf,
      10,
    )
  for (const d of [116, 111, 86]) disc(x, y, d, wharf, 3)
  for (let j = 0; j < 20; j++) {
    const a = (tau * j) / 20,
      u = x + 116 * cos(a),
      v = y + 116 * sin(a)
    path(
      [
        [x, y],
        [u, v],
      ],
      wharf,
      2,
    )
    path(
      [
        [u - 10, v + 4],
        [u + 10, v + 4],
        [u + 7, v + 19],
        [u - 7, v + 19],
      ],
      wharf,
    )
    disc(u, v, winter ? 5.5 : 2.4, '#ffe19f')
  }
  disc(x, y, 15, wharf)
  function palm(x: number, y: number, s: number, dir: number, col: string) {
    c.save()
    c.translate(x, y)
    c.scale(dir * s, s)
    const trunk = [
      [0, 0],
      [24, -165],
      [72, -323],
      [141, -457],
      [159, -456],
      [99, -320],
      [58, -157],
      [49, 0],
    ]
    path(trunk, col)
    c.translate(149, -454)
    for (let i = 0; i < 13; i++) {
      c.save()
      c.rotate((i - 6) * 0.398 - 1.42)
      const length = 128 + 93 * r()
      const point = (t: number, d = 0) => [t * length, 79 * t * t - 62 * t + d]
      const spine = []
      for (let j = 0; j <= 32; j++) {
        const t = j / 32,
          w = 40 * Math.pow(Math.sin(Math.PI * t), 0.63)
        spine.push(point(t))
        for (const side of [-1, 1]) {
          const h = side * w * (0.63 + 0.54 * r())
          path(
            [
              point(t),
              point(t + 0.05),
              point(t + 0.22, h * 0.69),
              point(t + 0.28, h),
              point(t + 0.081, h * 0.58),
            ],
            col,
          )
        }
      }
      path(spine, col, 4)
      c.restore()
    }
    c.restore()
  }
  for (let i = 0; i < 17; i++)
    palm(i % 2 ? 1755 - r() * 137 : r() * 237, 621, 0.25 + r() * 0.49, i % 2 ? -1 : 1, wharf)
  for (const s of [-1, 1]) {
    const x = s > 0 ? 0 : 1800
    palm(x + 84 * s, 756, 1.42, s, '#1e1429')
    palm(x - 61 * s, 772, 1.13, s, '#1c1225')
    path(
      [
        [x, 578],
        [x + 169 * s, 601],
        [x + 622 * s, 818],
        [x, 902],
      ],
      '#1b1124',
    )
  }
  const fade = c.createLinearGradient(0, 567, 0, 862)
  fade.addColorStop(0, '#19102200')
  fade.addColorStop(0.64, '#150f22e6')
  fade.addColorStop(1, '#130f21')
  c.fillStyle = fade
  c.fillRect(0, 567, 1800, 423)
  if (winter) {
    c.fillStyle = '#1327451c'
    c.fillRect(0, 0, 1800, 990)
    for (let i = 0; i < 1192; i++) {
      c.globalAlpha = 0.23 + r() * 0.72
      c.fillStyle = '#fff9ed'
      c.beginPath()
      c.arc(r() * 1800, r() * 960, 0.79 + r() ** 4 * 3.1, 0, tau)
      c.fill()
    }
    c.globalAlpha = 1
    for (const side of [-1, 1]) {
      for (let j = 0; j < 20; j++) {
        const x = 900 + side * (900 - 26 * j),
          y = 227 + 91 * sin(j * 0.182) - j * 6
        if (j)
          path(
            [
              [x + side * 26, 227 + 91 * sin((j - 1) * 0.182) - (j - 1) * 6],
              [x, y],
            ],
            '#112028',
            4,
          )
        path(
          [
            [x, y],
            [x, y + 13],
          ],
          '#182837',
          3,
        )
        c.shadowBlur = 22
        c.fillStyle = c.shadowColor = ['#ffc369', '#f15047', '#fff1a7', '#53edc7'][j % 4]
        c.beginPath()
        c.ellipse(x, y + 21, 6, 9, 0, 0, tau)
        c.fill()
        c.shadowBlur = 0
      }
    }
  }
}
