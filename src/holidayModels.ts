import { Model, timber, chrome } from './cityModel'
import { sin, cos, tau, tone, rng, type P } from './geo'
import type { Obstacle } from './physics'

const bulb = 45,
  powder = 46,
  lacquer = 47
const gold = 'efb441',
  scarlet = 'bd1c2b',
  pine = '154533',
  cream = 'fff3ce'
const ornament = ['b91f27', 'e6a739', 'cc2332', '228f85', 'ffcc66', '982e31']
const lights = ['ffae36', 'ff421b', 'ffe9a1', '41ceaa', 'ffc75c']
export type Spark = { at: P; color: P; r: number }
export function lamp(g: Model, glows: Spark[], at: P, i: number, r = 0.048) {
  const color = lights[i % lights.length]
  const [x, y, z] = at
  g.paint(bulb, () => g.ball(color, x, y, z, r, 1.18 * r, r, 5, 3))
  glows.push({
    at: g.point(at),
    r: r * 5,
    color: [
      parseInt(color.slice(0, 2), 16) / 255,
      parseInt(color.slice(2, 4), 16) / 255,
      parseInt(color.slice(4), 16) / 255,
    ],
  })
}
function ribbon(g: Model, x: number, y: number, z: number, r: number, c: string) {
  for (const s of [-1, 1]) {
    const pin: P = [x, y, z]
    const a: P = [x + s * r, y + 0.49 * r, z]
    const b: P = [x + s * 0.91 * r, y - 0.25 * r, z - 0.06 * r]
    const m: P = [x + s * r * 0.69, y + 0.19 * r, z - r * 0.44]
    g.face(c, [pin, a, m])
    g.face(tone(c, 0.75), [m, a, b, pin])
    g.face(c, [
      pin,
      [x + s * r * 0.12, y - r * 0.88, z - 0.09 * r],
      [x + s * r * 0.33, y - r * 0.76, z - 0.13 * r],
      [x + s * r * 0.53, y - r * 0.85, z - 0.09 * r],
      [x + s * 0.35 * r, y, z],
    ])
  }
  g.ball(tone(c, 1.14), x, y, z - 0.11 * r, r * 0.255, r * 0.255, r * 0.241, 8, 4)
}
export function gift(g: Model, x: number, y: number, z: number, r: number, i: number, finish = 1) {
  g.at(x, y, z, i * 1.795, () => {
    const base = [scarlet, pine, '224465', '862335', '176868'][i % 5]
    const wrap = i % 2 ? gold : cream
    g.paint(finish, () => {
      g.box(base, 0, r * 0.367, 0, r, r * 0.733, r * 0.9)
      g.box(tone(base, 1.17), 0, r * 0.72, 0, r * 1.058, r * 0.154, r * 0.952)
      g.box(wrap, 0, 0.4 * r, 0, 0.138 * r, 0.818 * r, 0.964 * r)
      g.box(wrap, 0, 0.4 * r, 0, r * 1.07, 0.824 * r, 0.129 * r)
      ribbon(g, 0, r * 0.872, 0, r * 0.261, wrap)
    })
  })
}
// Serrated bough fans, overhanging layers and pockets of snow on the tips.
export function fir(o: Obstacle, sparks: Spark[]) {
  const g = new Model(),
    rand = rng(Math.round((o.x + 36) * 3135)),
    h = o.h * 0.936
  const polar = (a: number, r: number, y: number): P => [cos(a) * r, y, sin(a) * r]
  const rad = (t: number) => h * (0.029 + 0.201 * (1 - t))
  g.at(o.x, 0, o.z, 0, () => {
    g.paint(timber, () => g.cyl('603e2a', 0, h * 0.45, 0, 0.205, h * 0.9, 0.062, 10))
    g.paint(powder, () => g.ball(cream, 0, 0.033, 0, 0.813, 0.235, 0.813, 14, 5))
    for (let j = 0; j < 13; j++) {
      const t = j / 13,
        y = h * (0.161 + t * 0.823),
        r = rad(t),
        count = 18 - Math.floor(t * 9)
      g.paint(6, () =>
        g.cyl(tone('174833', 0.8 + rand() * 0.32), 0, y + 0.045 * h, 0, r * 0.791, h * 0.183, r * 0.16, count),
      )
      for (let k = 0; k < count; k++) {
        const a = (tau * (k + 0.28 * rand())) / count + j * 2.39
        const length = r * (0.88 + 0.18 * rand()),
          w = (tau / count) * 0.86
        const drop = h * (0.024 + 0.043 * rand())
        const core = polar(a, 0.18 * length, y + h * 0.077)
        const end = polar(a, length, y - drop)
        const ridge = polar(a, length * 0.68, y + 0.006 * h)
        const color = tone(j % 2 ? '145139' : '254f39', 0.74 + 0.49 * rand())
        for (const s of [-1, 1]) {
          const edge = polar(a + s * w, length * 0.665, y - 0.31 * drop)
          const normal: P = [cos(a + s * 0.54) * 0.59, 0.817, sin(a + s * 0.54) * 0.59]
          g.face(color, [core, edge, ridge], normal)
          g.face(tone(color, 1.19), [edge, end, ridge], normal)
          const snowy = rand() > 0.42
          for (let l = 0; l < 5; l++) {
            const p = l / 5
            const tip = polar(
              a + s * w * (0.83 - 0.48 * p),
              length * (0.598 + 0.437 * p + 0.064 * rand()),
              y - drop * (0.25 + 0.94 * p),
            )
            const base = polar(a, length * (0.298 + p * 0.48), y + 0.066 * h * (1 - p) - drop * 0.56 * p)
            const root = polar(a, length * (0.576 + p * 0.52), y + 0.04 * h * (1 - p) - drop * p)
            g.face(tone(color, 0.84 + 0.55 * rand()), [base, tip, root], normal)
            if (snowy && l < 4 && rand() > 0.19) {
              const white = polar(a + s * w * 0.375, length * (0.721 + p * 0.287), y + 0.012 * h - drop * p)
              g.paint(powder, () => g.face('e2e8ef', [base, white, root], normal))
            }
          }
        }
        if (k % 3 === 0 && j < 12) {
          const [x, b, z] = polar(a, length * 0.997, y - drop - 0.031)
          const r = 0.052 + 0.046 * rand()
          g.paint(lacquer, () => g.ball(ornament[(k + j) % 6], x, b, z, r, r, r, 8, 5))
          g.paint(chrome, () => g.cyl(gold, x, b + r, z, r * 0.26, 0.043, r * 0.26, 5))
        }
      }
    }
    const count = 140
    let prev: P | undefined
    for (let j = 0; j <= count; j++) {
      const u = j / count,
        a = u * tau * 6.37
      const p = polar(a, rad(u) * 1.007, h * (0.139 + u * 0.823 + 0.014 * sin(a * 3.1)))
      if (prev) g.rod('755d2e', prev, p, 0.012, 0.012, 4, false)
      lamp(g, sparks, p, j % 3 ? 0 : j, 0.034 + 0.011 * (1 - u))
      prev = p
    }
    const top = h * 1.025,
      r = h * 0.068
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10,
        b = a + tau / 10
      const edge = (t: number, d: number): P => [sin(t) * r * d, top + cos(t) * r * d, 0]
      const from = edge(a, i % 2 ? 0.46 : 1),
        to = edge(b, i % 2 ? 1 : 0.46)
      for (const s of [-1, 1])
        g.paint(bulb, () => g.face(i % 2 ? 'ffae24' : 'fff5c3', [from, to, [0, top, s * r * 0.29]]))
    }
    sparks.push({ at: g.point([0, top, 0]), color: [1, 0.61, 0.12], r: 1.04 })
    for (let i = 0; i < 6; i++)
      gift(g, sin((i * tau) / 6) * 0.52, 0.053, cos((i * tau) / 6) * 0.52, 0.226 + rand() * 0.275, i)
  })
  return g
}

export function snowman(o: Obstacle) {
  const g = new Model()
  g.at(o.x, 0, o.z, o.x > 0 ? 0.36 : -0.39, () => {
    g.paint(powder, () => {
      g.ball('faf7eb', 0, 0.19, 0, 0.56, 0.27, 1.31, 18, 8)
      g.ball('faf7eb', 0, 0.553, 0, 0.477, 0.494, 0.475, 19, 10)
      g.ball('ffffff', 0, 1.107, 0, 0.35, 0.309, 0.348, 19, 11)
    })
    g.paint(1, () => {
      g.cyl('201b29', 0, 1.374, 0, 0.427, 0.054, 0.427, 23)
      g.cyl('252131', 0, 1.552, 0, 0.261, 0.356, 0.309, 23)
      g.cyl('bd2533', 0, 1.452, 0, 0.281, 0.089, 0.286, 23)
      g.cyl(cream, 0, 1.744, 0, 0.31, 0.037, 0.302, 20)
      g.ball(scarlet, 0, 0.927, 0, 0.377, 0.11, 0.367, 21, 6)
      for (let i = 0; i < 6; i++)
        g.box(
          i === 2 || i === 4 ? cream : scarlet,
          0.138,
          0.93 - 0.071 * i,
          -0.37 - 0.091 * sin(i * 0.344),
          0.166,
          0.077,
          0.055,
        )
      for (const s of [-1, 1]) {
        g.ball('2c242a', s * 0.122, 1.166, -0.324, 0.036, 0.042, 0.034, 8, 5)
        g.rod('613829', [s * 0.269, 0.777, 0], [s * 0.717, 1.067, 0], 0.035, 0.021, 7)
        g.rod('613829', [s * 0.543, 0.964, 0], [s * 0.567, 1.138, 0], 0.021, 0.014, 5)
      }
      g.rod('e77529', [0, 1.094, -0.334], [0.043, 1.102, -0.581], 0.058, 0.009, 9)
      for (let j = -2; j <= 2; j++)
        g.ball('2b2223', 0.063 * j, 1.012 + j * j * 0.012, -0.338, 0.016, 0.018, 0.018, 6, 4)
      for (let j = -1; j < 2; j++)
        g.ball('3d2526', 0, 0.565 + j * 0.183, -0.47 + j * j * 0.029, 0.033, 0.036, 0.035, 6, 4)
    })
    for (const s of [-1, 1]) gift(g, 0.04, 0.22, s * 0.791, 0.49, s + 2)
  })
  return g
}

export function wreath(g: Model, x: number, y: number, z: number, angle: number, r = 0.327) {
  g.at(x, y, z, angle, () => {
    for (let i = 0; i < 22; i++) {
      const a = (tau * i) / 22
      g.paint(6, () =>
        g.ball(i % 2 ? '245f39' : '133f2d', r * sin(a), r * cos(a), 0, r * 0.305, r * 0.293, r * 0.27, 6, 4),
      )
      if (i % 2 === 0)
        g.paint(lacquer, () =>
          g.ball(i % 4 ? scarlet : gold, r * sin(a), r * cos(a), -r * 0.236, 0.057, 0.058, 0.06, 6, 4),
        )
    }
    ribbon(g, 0, -r * 0.78, -r * 0.339, r * 0.684, scarlet)
  })
}

export function garland(g: Model, sparks: Spark[], a: P, b: P, depth: number, arches = 1) {
  const len = Math.hypot(a[0] - b[0], a[2] - b[2])
  const n = Math.ceil(len / 0.337)
  let last = a
  for (let j = 1; j <= n; j++) {
    const k = j / n,
      wave = sin(k * Math.PI * arches)
    const p: P = [
      a[0] + k * (b[0] - a[0]),
      a[1] + k * (b[1] - a[1]) - depth * wave * wave,
      a[2] + k * (b[2] - a[2]),
    ]
    g.rod('263c2d', last, p, 0.021, 0.021, 4, false)
    const [x, y, z] = p
    const d = j % 4 === 0 ? 0.178 : 0.078
    g.rod('293428', p, [x, y - d, z], 0.012, 0.013, 4, false)
    lamp(g, sparks, [x, y - d - 0.039, z], j, 0.056)
    last = p
  }
}
export function wreathBase(g: Model, sparks: Spark[]) {
  for (let i = 0; i < 72; i++) {
    const a = (tau * i) / 72,
      x = sin(a),
      z = cos(a),
      y = 0.389 + 0.095 * cos(6 * a)
    g.paint(6, () => g.ball(i % 2 ? pine : '22683e', x * 1.809, y, 3 + z * 1.809, 0.128, 0.139, 0.129, 7, 5))
    if (i % 2 === 0) lamp(g, sparks, [x * 1.925, y, 3 + z * 1.925], i % 4 ? 0 : i, 0.043)
    if (i % 12 === 6) g.at(x * 1.943, y, 3 + z * 1.943, a + Math.PI, () => ribbon(g, 0, 0, 0, 0.214, scarlet))
  }
}
