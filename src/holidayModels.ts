import { printPanel } from './packaging'
import { Model, timber, chrome, plant } from './cityModel'
import { sin, cos, tau, tone, rng, unit, type P } from './geo'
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
  g.paint(bulb, () => shell(g, color, at, [r, 1.22 * r, r], 6, 3))
  glows.push({
    at: g.point(at),
    r: r * 6.35,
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
  shell(g, tone(c, 1.14), [x, y, z - 0.11 * r], [r * 0.255, r * 0.255, r * 0.241], 8, 4)
}
export function gift(g: Model, x: number, y: number, z: number, r: number, i: number, finish = 1) {
  g.at(x, y, z, i * 1.795, () => {
    const base = [scarlet, pine, '224465', '862335', '176868'][i % 5]
    const wrap = i % 2 ? gold : cream
    g.paint(finish, () => {
      g.slab(base, 0, 0.341 * r, 0, r, 0.682 * r, 0.9 * r, 0.027 * r, 2)
      g.slab(tone(base, 0.49), 0, 0.642 * r, 0, 1.015 * r, 0.038 * r, 0.92 * r, 0.025 * r, 2)
      g.slab(tone(base, 1.22), 0, 0.72 * r, 0, 1.046 * r, 0.152 * r, 0.946 * r, 0.035 * r, 2)
      g.slab(tone(base, 1.44), 0, 0.794 * r, 0, 1.031 * r, 0.011 * r, 0.933 * r, 0.029 * r, 2)
    })
    for (let j = 0; j < 4; j++)
      g.at(0, 0, 0, j * Math.PI * 0.5, () => {
        const depth = r * (j % 2 ? 0.5 : 0.45),
          w = r * (j % 2 ? 0.425 : 0.475)
        g.paint(38, () =>
          g.face(
            base,
            [
              [-w, 0, -depth - 0.001],
              [w, 0, -depth - 0.001],
              [w, 0.622 * r, -depth - 0.001],
              [-w, 0.622 * r, -depth - 0.001],
            ],
            [0, 0, -1],
            [0, 0, 1, 0, 1, 1, 0, 1],
          ),
        )
        g.paint(39, () => {
          g.flat(gold, 0, r * 0.68, -depth - 0.025 * r, 2 * w, 0.012 * r)
          for (const s of [-1, 1])
            g.flat(cream, s * 0.054 * r, 0.319 * r, -depth - 0.005 * r, 0.004 * r, 0.62 * r)
        })
      })
    g.paint(39, () => {
      for (let j = 0; j < 2; j++)
        g.at(0, 0, 0, j * Math.PI * 0.5, () => {
          const d = r * (j ? 0.501 : 0.451)
          for (const s of [-1, 1]) {
            g.box(wrap, 0, 0.312 * r, s * d, 0.134 * r, 0.623 * r, 0.012 * r)
            g.box(wrap, 0, 0.716 * r, s * (d + r * 0.023), 0.135 * r, 0.187 * r, 0.008 * r)
          }
          g.box(wrap, 0, r * (0.803 + j * 0.006), 0, 0.135 * r, 0.014 * r, 2 * d + 0.05 * r)
        })
      // Folded, open satin loops with a dark return and curled tails.
      for (const s of [-1, 1]) {
        for (let j = 0; j < 13; j++) {
          const loop = (t: number, edge: number): P => [
            s * r * (0.038 + 0.263 * sin(t * Math.PI)),
            r * (0.887 + 0.054 * sin(t * Math.PI) + 0.108 * sin(t * tau)),
            r * (edge * 0.058 + t * 0.072 - 0.026),
          ]
          g.face(tone(wrap, 0.87 + 0.28 * cos(j * 0.48)), [
            loop(j / 13, -1),
            loop(j / 13, 1),
            loop((j + 1) / 13, 1),
            loop((j + 1) / 13, -1),
          ])
        }
        g.face(wrap, [
          [0, 0.864 * r, 0],
          [s * 0.072 * r, 0.861 * r, 0.048 * r],
          [s * 0.317 * r, 0.81 * r, 0.263 * r],
          [s * 0.262 * r, 0.814 * r, 0.254 * r],
          [s * 0.253 * r, 0.813 * r, 0.325 * r],
        ])
      }
      shell(g, wrap, [0, 0.884 * r, 0], [0.081 * r, 0.064 * r, 0.078 * r], 10, 5)
      g.rod(wrap, [0, 0.871 * r, 0], [0.23 * r, 0.812 * r, -0.469 * r], 0.007 * r, 0.007 * r, 5)
      g.rod(wrap, [0.23 * r, 0.812 * r, -0.469 * r], [0.237 * r, 0.65 * r, -0.489 * r], 0.007 * r, 0.007 * r, 5)
    })
    printPanel(g, 0.237 * r, 0.586 * r, -0.492 * r, 0.292 * r, 0.146 * r, 3)
  })
}
// A closed shell shares the two poles and each intermediate ring. This leaves
// room for more detail in silhouette without adding a mesh or a material.
function shell(g: Model, c: string, center: P, size: P, n: number, rows: number, snow = false) {
  const first = g.pos.length / 3
  const [x, y, z] = center,
    [rx, ry, rz] = size
  for (let j = 0; j <= rows; j++) {
    const t = (j * Math.PI) / rows
    const radius = sin(t),
      h = cos(t)
    for (let i = 0; i < (!j || j === rows ? 1 : n); i++) {
      const a = (i * tau) / n
      const u = radius * cos(a),
        v = radius * sin(a)
      // Broad distortions, not individual vertex jitter, keep the lumps smooth.
      const ridge = snow ? sin(7 * u + 4 * v - 5 * h) * cos(8 * v + 3 * h + 5 * y) : 0
      const scale = 1 + ridge * 0.028
      const shade = snow ? tone(c, 0.885 + 0.099 * h + 0.049 * ridge) : c
      g.v(
        [x + rx * u * scale, y + ry * h * scale, z + rz * v * scale],
        unit([(u + ridge * 0.082) / rx, h / ry, (v + ridge * 0.058) / rz]),
        shade,
      )
    }
  }
  const last = first + 1 + (rows - 1) * n
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n
    g.idx.push(first, first + 1 + next, first + 1 + i, last, last - n + i, last - n + next)
    for (let j = 0; j < rows - 2; j++) {
      const start = first + 1 + j * n
      const a = start + i,
        b = start + next
      g.idx.push(a, b, a + n, b, b + n, a + n)
    }
  }
}

// Narrow forked sprays grow from a sagging centreline, with a different
// silhouette on every tier. The shaded undersides and snow sit on the same
// branch instead of cutting through each other as two overlapping fans.
export function fir(o: Obstacle, sparks: Spark[]) {
  const g = new Model(),
    rand = rng(Math.round((o.x + 36) * 3135)),
    h = o.h * 0.936
  const polar = (a: number, r: number, y: number): P => [cos(a) * r, y, sin(a) * r]
  const rad = (t: number) => h * (0.019 + 0.206 * (1 - t))
  const levels = 13
  g.at(o.x, 0, o.z, 0, () => {
    g.paint(timber, () => g.cyl('603e2a', 0, h * 0.45, 0, 0.205, h * 0.9, 0.062, 10))
    g.paint(powder, () => shell(g, 'f6fcff', [0, 0.023, 0], [0.894, 0.204, 0.854], 16, 6, true))
    for (let j = 0; j < levels; j++) {
      const t = j / levels,
        y = h * (0.166 + t * 0.822),
        r = rad(t)
      const count = 17 - Math.floor(10 * t)
      const angle = j * 2.39 + rand() * 0.36
      for (let k = 0; k < count; k++) {
        const a = (tau * (k + 0.28 * rand())) / count + angle
        const reach = r * (0.86 + 0.216 * rand())
        const width = ((r * tau) / count) * (0.62 + 0.21 * rand())
        const dip = h * (0.02 + 0.031 * rand()) * (1 - 0.46 * t)
        const drift = (rand() - 0.5) * 0.51 * width
        const rise = h * (0.071 - 0.031 * t)
        const place = (u: number, side: number, lift = 0): P => {
          const arc = width * side + u * u * drift
          const d = reach * (0.15 + 0.85 * u)
          const b = y + rise * (1 - u) ** 2 - dip * u ** 2 - 0.17 * width * Math.abs(side) + lift
          return [cos(a) * d - sin(a) * arc, b, sin(a) * d + cos(a) * arc]
        }
        // Fold a spray over its stem. UVs follow the curved surface and
        // narrow at the tip. Crossed offshoots break up the side silhouette.
        const variation = Math.min(3, Math.floor(rand() * 4.77))
        const exposure = 0.83 + rand() * 0.28
        const base = g.pos.length / 3
        g.paint(48, () => {
          for (let l = 0; l <= 4; l++) {
            const row = base + l * 3
            const u = l / 4
            const width = 0.49 + 0.81 * sin(u * Math.PI) ** 0.72
            for (const s of [-1, 0, 1]) {
              const normal = polar(a + s * 0.88, 0.63 + 0.19 * u, 0.76 - 0.51 * Math.abs(s))
              const tint = tone('f4fff5', exposure * (0.43 + 0.64 * u - 0.06 * Math.abs(s)))
              g.v(place(u * 1.103, s * width), unit(normal), tint, u, (variation + 0.5 + 0.486 * s) * 0.25)
            }
            if (l) for (const e of [row, row + 1]) g.idx.push(e - 3, e - 2, e, e, e - 2, e + 1)
          }
          // View from below: stagger tips in height and length.
          for (const s of [-1, 1]) {
            const at = g.pos.length / 3
            const side = s * (0.22 + rand() * 0.25)
            const spread = s * (0.37 + rand() * 0.46)
            const fall = dip * (0.69 + 1.01 * rand())
            for (let l = 0; l <= 2; l++) {
              const u = l * 0.5
              for (const d of [-1, 1]) {
                const p = place(0.139 + u * 0.857, side * u + spread * d * 0.44, -fall * (u + 0.55 * u * d))
                const color = tone('dce9d5', 0.44 + 0.56 * u + 0.11 * d)
                g.v(
                  p,
                  unit(polar(a + s * 0.5, 0.92, 0.19)),
                  color,
                  u,
                  (((variation + 1) % 4) + 0.5 + 0.49 * d) * 0.25,
                )
              }
              const e = at + 2 * l
              if (l) g.idx.push(e - 2, e - 1, e, e, e - 1, e + 1)
            }
          }
        })
        if ((k + 2 * j) % 4 === 0 && j < 12) {
          const [x, b, z] = place(0.994, 0)
          const radius = 0.058 + 0.035 * rand()
          const col = ornament[(Math.floor(k / 4) + j) % ornament.length]
          g.paint(lacquer, () =>
            shell(g, col, [x, b - radius - 0.057, z], [radius, radius * 1.07, radius], 10, 5),
          )
          g.paint(chrome, () => {
            g.rod(gold, [x, b - 0.062, z], [x, b - 0.027, z], radius * 0.29, radius * 0.224, 5, false)
            g.rod(gold, [x, b - 0.032, z], place(0.94, 0), 0.007, 0.006, 3, false)
          })
        }
      }
    }
    const count = 128
    let prev: P | undefined
    for (let j = 0; j <= count; j++) {
      const u = j / count,
        a = u * tau * 6.37
      const p = polar(a, rad(u) * 1.02, h * (0.138 + u * 0.823 + 0.014 * sin(a * 3.1)))
      if (prev) g.rod('3c422d', prev, p, 0.009, 0.009, 3, false)
      lamp(g, sparks, p, j % 3 ? 0 : j, 0.028 + 0.01 * (1 - u))
      prev = p
    }
    const top = h * 1.029,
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

// A soft knitted strip following the curvature of the torso. Stop at each
// stripe so that colour changes stay crisp even at arm's length.
function scarf(g: Model) {
  shell(g, 'a21a27', [0, 0.923, 0], [0.395, 0.078, 0.38], 26, 6)
  shell(g, 'cf2334', [0, 0.959, 0], [0.377, 0.054, 0.364], 26, 4)
  shell(g, scarlet, [0.13, 0.934, -0.341], [0.104, 0.081, 0.077], 12, 5)
  const point = (t: number, s: number, front: number): P => [
    0.13 + 0.055 * sin(t * 2.7) + 0.079 * s,
    0.925 - 0.438 * t + 0.013 * s,
    -0.367 - 0.104 * sin(2.17 * t) - front * 0.022 + 0.024 * s + 0.005 * cos(5 * s + t * 4),
  ]
  const stops = [0, 0.18, 0.36, 0.52, 0.62, 0.65, 0.735, 0.81, 0.9, 0.935, 1]
  for (let i = 1; i < stops.length; i++) {
    const c = i === 5 || i === 9 ? gold : i === 7 ? cream : scarlet
    const base = g.pos.length / 3
    for (const t of [stops[i - 1], stops[i]]) {
      for (let j = 0; j < 10; j++) {
        const a = (tau * j) / 10
        g.v(
          point(t, cos(a), sin(a)),
          unit([0.44 * cos(a) + 0.21 * sin(a), 0.18 * cos(t * 2.17), -sin(a)]),
          tone(c, 0.91 + 0.11 * sin(a) + 0.053 * cos(4 * a + t)),
          j / 10,
          t,
        )
      }
    }
    for (let j = 0; j < 10; j++) {
      const a = base + j,
        b = base + ((j + 1) % 10)
      g.idx.push(a, b, a + 10, a + 10, b, b + 10)
    }
  }
  for (let i = -4; i <= 4; i++) {
    const p = point(0.976, i * 0.2, 0)
    g.rod(
      i % 2 ? scarlet : 'a81a2b',
      p,
      [p[0] - 0.009, p[1] - 0.062 + 0.008 * cos(i * 4), p[2] - 0.008],
      0.009,
      0.006,
      5,
      false,
    )
  }
}

export function snowman(o: Obstacle) {
  const g = new Model()
  let body: number[], head: number[]
  g.at(o.x, 0, o.z, o.x > 0 ? 0.36 : -0.39, () => {
    g.paint(powder, () => {
      shell(g, 'f2faff', [0, 0.19, 0], [0.56, 0.27, 1.31], 18, 7, true)
      g.detach('base')
      shell(g, 'ffffff', [0, 0.553, 0], [0.477, 0.494, 0.475], 23, 13, true)
      body = g.detach('snow')
      shell(g, 'ffffff', [0, 1.107, 0], [0.35, 0.309, 0.348], 24, 13, true)
      head = g.detach('head')
      shell(g, 'f7feff', [0.031, 1.732, 0], [0.322, 0.064, 0.321], 21, 5, true)
      shell(g, 'eff6ff', [-0.191, 1.395, -0.267], [0.14, 0.038, 0.086], 12, 4, true)
    })
    g.paint(10, () => {
      const start = g.idx.length
      scarf(g)
      body!.push(...g.idx.splice(start))
      g.cyl('251e2f', 0, 1.374, 0, 0.427, 0.042, 0.431, 30)
      g.rod('342c3c', [0, 1.391, 0], [0.032, 1.735, 0], 0.26, 0.31, 28, false)
      g.rod('bd2533', [0, 1.4, 0], [0.01, 1.497, 0], 0.269, 0.286, 28, false)
      g.rod(gold, [0.009, 1.483, 0], [0.01, 1.492, 0], 0.286, 0.287, 28, false)
    })
    // Holly pinned into the hatband.
    g.paint(plant, () => {
      for (const a of [-0.61, 0.62, 1.82]) {
        const leaf = (length: number, w: number): P => [
          0.145 + sin(a) * length + cos(a) * w,
          1.461 + cos(a) * length - sin(a) * w,
          -0.251 + 0.35 * length - 1.6 * Math.abs(w),
        ]
        for (const s of [-1, 1]) {
          const c = s < 0 ? '215539' : '498647'
          const root = leaf(0, 0),
            tip = leaf(0.157, 0),
            mid = leaf(0.083, 0.022 * s)
          g.face(c, [root, leaf(0.045, 0.037 * s), mid, tip], [s * 0.46, 0.3, -0.83])
          g.face(c, [mid, leaf(0.098, 0.036 * s), tip], [s * 0.55, 0.36, -0.75])
        }
      }
    })
    g.paint(lacquer, () => {
      for (let j = 0; j < 3; j++) {
        const a = (j * tau) / 3
        shell(
          g,
          'bd1721',
          [0.151 + 0.028 * sin(a), 1.457 + 0.028 * cos(a), -0.265],
          [0.027, 0.028, 0.026],
          7,
          4,
        )
      }
      g.detach('hat')
      for (const s of [-1, 1]) {
        const x = s * 0.122,
          y = 1.172 + s * 0.005
        shell(g, '282029', [x, y, -0.319], [0.042, 0.045, 0.037], 9, 5)
        shell(g, 'ffefd2', [x - 0.009, y + 0.011, -0.351], [0.009, 0.01, 0.006], 5, 3)
      }
      for (let j = -3; j <= 3; j++) {
        const x = 0.048 * j,
          y = 1.024 + 0.0057 * j * j
        const z = -0.348 * Math.sqrt(1 - (x / 0.35) ** 2 - ((y - 1.107) / 0.309) ** 2)
        shell(g, '342628', [x, y, z], [0.017, 0.018 + 0.003 * sin(j), 0.02], 6, 4)
      }
      head!.push(...g.idx.splice(0))
      for (let j = -1; j < 2; j++) {
        const y = 0.637 + 0.162 * j
        shell(
          g,
          '3d2526',
          [0, y, -0.475 * Math.sqrt(1 - ((y - 0.553) / 0.494) ** 2)],
          [0.036, 0.039, 0.037],
          7,
          4,
        )
      }
    })
    body!.push(...g.idx.splice(0))
    // Taper and bend through a few ridges in the carrot.
    let prev: P = [0, 1.108, -0.321]
    for (let i = 1; i <= 6; i++) {
      const t = i / 6
      const p: P = [0.041 * t * t, 1.108 + 0.028 * t - 0.021 * t * t, -0.321 - 0.267 * t]
      g.rod(i % 2 ? 'f78b2c' : 'df6720', prev, p, 0.061 - 0.009 * (i - 1), 0.059 - 0.009 * i, 10, false)
      prev = p
    }
    head!.push(...g.idx.splice(0))
    g.paint(timber, () => {
      for (const s of [-1, 1]) {
        const elbow: P = [s * 0.487, 0.89 + s * 0.041, 0.047]
        const fork: P = [s * 0.638, 1.022 + s * 0.072, -0.02]
        g.rod('65412a', [s * 0.265, 0.749, 0], elbow, 0.039, 0.029, 7, false)
        g.rod('583324', elbow, fork, 0.034, 0.024, 7, false)
        g.rod('74422a', fork, [s * 0.796, 1.086 + s * 0.118, -0.11], 0.026, 0.011, 6)
        g.rod('65412a', fork, [s * 0.652, 1.181 + s * 0.066, 0.01], 0.021, 0.009, 6)
        g.rod(
          '573224',
          [s * 0.7, 1.048 + s * 0.093, -0.055],
          [s * 0.792, 1.001 + s * 0.112, -0.092],
          0.014,
          0.008,
          5,
        )
        g.detach('twig')
      }
    })
    for (const s of [-1, 1]) {
      gift(g, 0.04, 0.22, s * 0.791, 0.49, s + 2)
      g.detach('gift')
    }
  })
  return g
}

// Pinwheel of paired spruce tips. The same sprig lies around a vertical
// wreath or wraps around the plinth using the model's local orientation.
function sprig(g: Model, center: P, a: number, r: number, i: number) {
  const [x, y, z] = center
  const p = (u: number, v: number, depth: number): P => [
    x + r * (u * cos(a) + v * sin(a)),
    y + r * (v * cos(a) - u * sin(a)),
    z - r * depth,
  ]
  g.paint(plant, () => {
    shell(g, i % 2 ? pine : '123827', center, [r, r, r * 0.93], 6, 4)
    for (const s of [-1, 1]) {
      const normal: P = [sin(a) * 0.56 * s, cos(a) * 0.56 * s, -0.83]
      const c = i % 2 ? '27613b' : '23543a'
      const length = 1.29 + 0.17 * cos(i * 3 + s)
      const root = p(-0.48, 0, 0.67),
        middle = p(0.39, 0.55 * s, 0.9)
      g.face(c, [root, p(-0.04, 0.73 * s, 0.47), p(0.79, length * s, 0.47), middle], normal)
      g.face(tone(c, 1.27), [root, middle, p(1.47, 0.85 * s, 0.62), p(0.78, 0.13 * s, 0.83)], normal)
      g.face(c, [root, p(0.77, 0.12 * s, 0.81), p(1.56, 0.34 * s, 0.74)], normal)
    }
  })
}

export function wreath(g: Model, x: number, y: number, z: number, angle: number, r = 0.327) {
  g.at(x, y, z, angle, () => {
    for (let i = 0; i < 22; i++) {
      const a = (tau * i) / 22
      sprig(g, [r * sin(a), r * cos(a), 0], a, 0.3 * r, i)
      if (i % 2 === 0)
        g.paint(lacquer, () => {
          const size = r * (i % 4 ? 0.175 : 0.141)
          shell(g, i % 4 ? scarlet : gold, [r * sin(a), r * cos(a), -r * 0.289], [size, size, size], 7, 4)
        })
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
    g.rod('725438', [x, y - d + 0.026, z], [x, y - d - 0.008, z], 0.021, 0.031, 4, false)
    lamp(g, sparks, [x, y - d - 0.048, z], j, 0.056)
    last = p
  }
}
export function wreathBase(g: Model, sparks: Spark[]) {
  for (let i = 0; i < 72; i++) {
    const a = (tau * i) / 72,
      x = sin(a),
      z = cos(a),
      y = 0.389 + 0.095 * cos(6 * a)
    g.at(x * 1.809, y, 3 + z * 1.809, a + Math.PI, () => sprig(g, [0, 0, 0], 0.17 * sin(6 * a), 0.132, i))
    if (i % 2 === 0) lamp(g, sparks, [x * 1.925, y, 3 + z * 1.925], i % 4 ? 0 : i, 0.043)
    if (i % 12 === 6) g.at(x * 1.943, y, 3 + z * 1.943, a + Math.PI, () => ribbon(g, 0, 0, 0, 0.214, scarlet))
  }
}
