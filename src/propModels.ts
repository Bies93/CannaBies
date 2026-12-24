import { labelWrap } from './packaging'
import { Geo, cos, sin, tau, pi, type P } from './geo'
import { Model } from './cityModel'
import { gift } from './holidayModels'

const white = 'd8cfc0',
  red = 'c54b27',
  orange = 'bb572c'
function beachBall(r: number, variant: number) {
  const g = new Geo()
  g.bone = 1
  const panels = [variant ? '51848e' : 'bc4741', white, 'dda040', white, variant ? '9d4e4c' : '276d69', white]
  const n = 48,
    m = 20
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const offset = g.pos.length / 3
      for (const [x, y] of [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ]) {
        const theta = (x * tau) / n,
          t = (y * pi) / m
        const dir: P = [sin(theta) * sin(t), cos(t), cos(theta) * sin(t)]
        const section = (6 * x) / n,
          panel = Math.floor((6 * i) / n)
        const belly = sin(pi * (section - panel))
        const R = r * (0.971 + 0.029 * belly * sin(t))
        const tilt = -0.088 * cos(pi * (section - panel)) * sin(t)
        g.v(
          [dir[0] * R, dir[1] * R, dir[2] * R],
          [dir[0] + tilt * cos(theta), dir[1], dir[2] - tilt * sin(theta)],
          panels[panel],
          x / n,
          y / m,
        )
      }
      g.idx.push(offset, offset + 1, offset + 2, offset + 2, offset + 3, offset)
    }
  g.bone = 2
  for (const s of [-1, 1]) {
    g.ball('ffeeb3', 0, s * r * 0.954, 0, r * 0.285, r * 0.058, r * 0.285, 16, 6)
    g.cyl('ceb780', 0, s * r * 1.011, 0, r * 0.105, r * 0.014, r * 0.105, 20)
    g.cyl('986443', 0, s * r * 1.026, 0, r * 0.074, r * 0.023, r * 0.074, 16)
    g.cyl('f5b25d', 0, s * r * 1.039, 0, r * 0.062, r * 0.011, r * 0.062, 16)
    g.box('ffcf82', r * 0.088, s * r * 1.037, 0, r * 0.124, r * 0.012, r * 0.046)
  }
  return g
}
function cone() {
  const g = new Model()
  // Chamfered rubber foot, moulded ribs and four recessed fixings.
  g.bone = 6
  g.slab('262332', 0, -0.339, 0, 0.544, 0.061, 0.544, 0.052, 4, 0.538, 0.538)
  g.slab('3d3843', 0, -0.296, 0, 0.543, 0.026, 0.543, 0.048, 4, 0.498, 0.498)
  for (const s of [-1, 1]) {
    for (const z of [-0.212, 0.212]) {
      g.cyl('1a1920', 0.212 * s, -0.283, z, 0.032, 0.006, 0.032, 14)
      g.cyl('635a59', 0.212 * s, -0.278, z, 0.021, 0.005, 0.021, 12)
      g.cyl('171821', 0.212 * s, -0.274, z, 0.012, 0.005, 0.012, 8)
    }
    for (let i = -3; i <= 3; i++) {
      g.box('47434c', 0.049 * i, -0.308, s * 0.245, 0.024, 0.012, 0.03)
      g.box('47434c', s * 0.245, -0.308, 0.049 * i, 0.03, 0.012, 0.024)
    }
  }
  g.bone = 2
  // Open shade with inset interior. The reflective film has raised hems.
  const profile: [number, number, string][] = [
    [-0.285, 0.228, '932d1c'],
    [-0.265, 0.232, red],
    [-0.252, 0.218, 'e66931'],
    [-0.233, 0.212, red],
    [-0.074, 0.167, red],
    [-0.068, 0.17, 'f3e5d5'],
    [-0.061, 0.168, white],
    [0.016, 0.148, 'fff4de'],
    [0.023, 0.147, red],
    [0.136, 0.115, orange],
    [0.142, 0.117, 'fff4de'],
    [0.149, 0.115, white],
    [0.216, 0.096, 'fff4de'],
    [0.222, 0.093, red],
    [0.335, 0.062, orange],
    [0.348, 0.061, '973116'],
    [0.352, 0.068, red],
    [0.366, 0.068, 'ea7943'],
    [0.37, 0.062, 'dc6432'],
    [0.3705, 0.048, '81321e'],
    [0.362, 0.045, '481d19'],
    [0.204, 0.083, '27171b'],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [y, r, c] = profile[i - 1],
      [Y, R] = profile[i]
    g.rod(c, [0, y, 0], [0, Y, 0], r, R, 28, false)
  }
  g.cyl('180e14', 0, 0.203, 0, 0.083, 0.005, 0.083, 24)
  return g
}

const balls = [
  [1.01, -5.84],
  // Beach balls between the parasols and at the edges of the promenade.
  [-2.27, -12.365],
  [3.17, -11.54],
  [7.06, 11.62],
  [-3.29, 11.419],
  [7.51, 13.43],
  [-9.61, 17.12],
  [1.73, 15.46],
  [-11.47, -2.16],
  [-24.12, 17.92],
  [26.4, 17.1],
  [18.07, -17.21],
  [-16.21, -25.6],
]
const cones = [
  // Cones mark a short slalom along either road.
  [-6.91, -8.44],
  [-6.93, -12.51],
  [-7.04, -10.58],
  [6.68, -11.46],
  [7.28, -10.18],
  [7.88, -9.01],
  [10.47, -11.45],
  [10.45, -12.77],
  [-17.2, -12.52],
  [-18.32, -12.61],
  [-19.55, -12.81],
  [19.08, -25.92],
  [20.41, -24.83],
  [21.7, -23.98],
]

// The glass, the paper sleeve and the fluted brass cap have separate finishes,
// but all the detail shares a single draw with the bottle.
function bottle(i: number) {
  const g = new Geo()
  const glass = i ? '175749' : '77411c'
  const ink = i ? '0a534d' : '9f2d20'
  g.bone = 3
  const profile: [number, number][] = [
    [-0.321, 0.087],
    [-0.317, 0.101],
    [-0.305, 0.112],
    [-0.292, 0.113],
    [-0.281, 0.109],
    [-0.267, 0.111],
    [-0.248, 0.11],
    [0.006, 0.11],
    [0.037, 0.108],
    [0.066, 0.099],
    [0.092, 0.082],
    [0.12, 0.061],
    [0.143, 0.05],
    [0.167, 0.046],
    [0.24, 0.04],
    [0.259, 0.041],
    [0.265, 0.051],
    [0.276, 0.053],
    [0.291, 0.049],
  ]
  // Continuous lathed normals, including the raised moulded heel.
  for (let j = 0; j < profile.length; j++) {
    const [y, r] = profile[j],
      lo = profile[Math.max(0, j - 1)],
      hi = profile[Math.min(profile.length - 1, j + 1)]
    const dy = (lo[1] - hi[1]) / (hi[0] - lo[0]),
      len = Math.hypot(1, dy)
    for (let k = 0; k <= 36; k++) {
      const a = (k * tau) / 36,
        x = sin(a),
        z = cos(a),
        at = g.pos.length / 3
      g.v([r * x, y, r * z], [x / len, dy / len, z / len], glass, k / 36, y)
      if (j && k) g.idx.push(at - 38, at - 37, at, at, at - 1, at - 38)
    }
  }
  g.cyl('362719', 0, -0.317, 0, 0.088, 0.007, 0.089, 24)
  g.bone = 2
  g.cyl('d29639', 0, 0.301, 0, 0.055, 0.028, 0.051, 24)
  g.cyl(ink, 0, 0.317, 0, 0.042, 0.005, 0.042, 16)
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16
    g.rod(
      'efc574',
      [0.055 * cos(a), 0.284, 0.055 * sin(a)],
      [0.05 * cos(a), 0.31, 0.05 * sin(a)],
      0.005,
      0.004,
      4,
    )
  }
  g.cyl(ink, 0, 0.211, 0, 0.047, 0.061, 0.044, 28)
  for (const s of [-1, 1]) {
    g.cyl('deb565', 0, 0.211 + s * 0.026, 0, 0.048, 0.005, 0.046, 28)
    g.cyl('c18c45', 0, -0.114 + s * 0.115, 0, 0.112, 0.003, 0.112, 40)
  }
  labelWrap(g, 0, -0.114, 0, 0.112, 0.228, i)
  return g
}
function coconut() {
  const g = new Geo()
  g.bone = 4
  g.ball('804322', 0, 0, 0, 0.209, 0.219, 0.209, 22, 14)
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3
    g.ball('472413', 0.059 * cos(a), 0.205, 0.059 * sin(a), 0.037, 0.013, 0.037, 10, 5)
    g.ball('231816', 0.059 * cos(a), 0.215, 0.059 * sin(a), 0.022, 0.007, 0.022, 10, 5)
  }
  for (let i = 0; i < 32; i++) {
    const a = i * 2.39996,
      t = 0.51 + 0.48 * sin(14 * a)
    const p = (u: number): P => [
      0.209 * cos(a + u * 0.16) * sin(u),
      0.219 * cos(u),
      0.209 * sin(a + u * 0.16) * sin(u),
    ]
    g.path(i % 3 ? '995530' : '582916', [p(t + 0.37), p(t + 0.66), p(t + 0.96), p(t + 1.24)], 0.0037, 3)
  }
  return g
}
function parcel(i: number) {
  const g = new Model()
  gift(g, 0, -0.214, 0, 0.51, i, 5)
  return g
}

// Relative mass controls momentum transfer. Drag is applied per second and
// restitution is the fraction of the normal speed retained after a bounce.
export const propSets = {
  ball: {
    name: 'Wasserball',
    model: (i: number) => beachBall(0.347, i),
    variants: 2,
    r: 0.347,
    h: 0.347,
    mass: 0.43,
    bounce: 0.68,
    drag: 0.57,
    speed: 14,
    sites: balls,
  },
  cone: {
    name: 'Pylon',
    model: cone,
    variants: 1,
    r: 0.267,
    h: 0.37,
    mass: 1.26,
    bounce: 0.28,
    drag: 0.23,
    speed: 10.4,
    sites: cones,
  },
  bottle: {
    name: 'Strandbrause',
    model: bottle,
    variants: 2,
    r: 0.127,
    h: 0.321,
    mass: 0.83,
    bounce: 0.19,
    drag: 0.13,
    speed: 13.9,
    sites: [
      [-1.28, -5.51],
      [3.77, -2.61],
      [-4.6, 1.3],
      [8.14, 4.76],
      [-8.35, 7.26],
      [13.7, -9.51],
      [-15.91, -8.34],
      [2.4, -16.3],
      [-3.4, -23.9],
      [14.5, 15.2],
      [-23.36, 11.75],
      [24.78, 4.59],
      [-21.91, -27.9],
      [19.17, -30.46],
      [-0.74, 16.71],
      [0.38, -31.66],
    ],
  },
  coconut: {
    name: 'Kokosnuss',
    model: coconut,
    variants: 1,
    r: 0.215,
    h: 0.215,
    mass: 1.85,
    bounce: 0.44,
    drag: 0.102,
    speed: 11.2,
    sites: [
      [-3.37, -7.07],
      [3.82, -8.98],
      [-5.66, 5.51],
      [6.68, 9.24],
      [-17.63, 16.86],
      [20.33, 16.81],
      [-4.17, -17.94],
      [4.86, -22.05],
      [-8.37, -31.58],
      [11.62, -25.1],
      [24.69, -13.6],
      [-25.1, -13.7],
    ],
  },
  parcel: {
    name: 'Geschenk',
    model: parcel,
    variants: 4,
    r: 0.295,
    h: 0.214,
    mass: 1.08,
    bounce: 0.24,
    drag: 0.322,
    speed: 11.8,
    sites: [
      [2.81, -4.73],
      [-3.87, -1.62],
      [-4.45, 8.35],
      [4.47, 8.35],
      [-2.73, -14.5],
      [1.84, -22.27],
      [18.29, -10.51],
      [-20.65, -9.74],
      [-24.7, 14.53],
      [25.77, 14.23],
    ],
  },
}
export type PropKind = keyof typeof propSets
