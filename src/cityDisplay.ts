import { labelWrap } from './packaging'
import { type P, pi, sin, cos, add, unit, tone, rng } from './geo'
import { type Kit, type Model, timber, enamel, pair, plant, local, fabric } from './cityModel'
import { upright, ash, oak, oxide, shell, tar, sisal } from './cityCraft'

export function palmPot(kit: Kit, x: number, y: number, z: number, S: number) {
  const { g, mid } = kit,
    Q = rng(Math.round((x * 41 + z * 13 + y + 347) * 137))
  const pot = tone('94694e', 0.916 + 0.138 * Q())
  // Throwing rings and a foot keep the terracotta rim distinct from the wall.
  g.paint(20, () =>
    g.lathe(
      pot,
      x,
      y,
      z,
      [
        [0.207, 0.01],
        [0.231, 0.019],
        [0.258, 0.124],
        [0.339, 0.493],
        [0.366, 0.52],
        [0.369, 0.578],
        [0.341, 0.603],
        [0.302, 0.587],
        [0.307, 0.538],
      ].map(([r, v]) => [r * S, v * S]),
      17,
    ),
  )
  mid.paint(20, () => {
    for (let [b, r] of [
      [0.038, 0.248],
      [0.473, 0.342],
      [0.542, 0.372],
    ]) {
      mid.cyl(tone(pot, 0.879), x, y + b * S, z, r * S, 0.019 * S, r * S, 16)
    }
  })
  g.paint(17, () => g.cyl('38251d', x, y + 0.551 * S, z, 0.316 * S, 0.043 * S, 0.312 * S, 15))
  for (let i = 0; i < 15; i++) {
    const L = 0.349 + 0.563 * Q(),
      H = 0.539 + 0.509 * Q(),
      a = 2.397 * i + Q() * 0.22
    const wid = 0.059 + 0.087 * Q(),
      lean = (i % 3) * 0.131 + 0.213
    const col = ['50602f', '384a24', '687134', '485726', '4c5f3b'][i % 5]
    const pt = (t: number, u: number): P => {
      const w = wid * Math.pow(Math.max(0.001, sin(pi * t)), 0.693) * u
      const l = lean * t * L + 0.312 * t * t
      const y0 =
        0.507 + H * sin(1.82 * t) - 0.166 * t * t - Math.abs(w) * 0.36 + 0.009 * sin(18 * t + i) * u * t
      return [x + S * (l * sin(a) + w * cos(a)), y + S * y0, z + S * (l * cos(a) - w * sin(a))]
    }
    const mesh = i < 8 ? g : mid
    mesh.paint(plant, () => {
      let o = mesh.pos.length / 3
      for (let k = 0; k <= 9; k++) {
        const t = k / 9
        const dh = H * 1.82 * cos(1.82 * t) - 0.332 * t,
          dl = lean * L + 0.624 * t
        for (let j = 0; j <= 4; j++) {
          const u = (j - 2) * 0.5
          const N = unit([-dh * sin(a) + u * 0.712 * cos(a), dl, -dh * cos(a) - u * 0.712 * sin(a)])
          const c = tone(col, (u === 0 ? 1.279 : u > 0 ? 1 : 0.876) * (0.528 + 0.696 * t))
          mesh.v(pt(t, u), N, c, t, u)
          if (j && k) mesh.idx.push(o - 6, o - 5, o, o, o - 1, o - 6)
          o++
        }
      }
    })
  }
}

export function plankBox(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c = oak,
  count = 4,
) {
  const { g, mid, hi } = kit
  g.paint(timber, () => {
    g.box(tone(c, 0.576), x, y + h * 0.5, z, w - 0.054, h, d - 0.025)
    for (let j = 0; j < count; j++) {
      const H = h / count
      g.box(tone(c, 0.819 + 0.076 * ((j + 1) % 3)), x, y + H * (j + 0.5), z - d * 0.5, w, H - 0.013, 0.054)
    }
  })
  for (let s of pair) {
    mid.paint(upright, () =>
      mid.box(
        tone(c, 0.776),
        x + s * (w / 2 - 0.063),
        y + h * 0.5,
        z - d * 0.5 - 0.027,
        0.088,
        h + 0.02,
        0.076,
      ),
    )
    hi.plumb(oxide, x + s * (w / 2 - 0.071), y + h * 0.847, z - d * 0.5 - 0.078, 0.012, 0.024, 0.012, 6)
  }
}

export function board(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  H: number,
  c: string,
  pin: string,
  lean: number,
  striped = false,
) {
  const { g, mid, hi } = kit
  const w = H * 0.141
  const p = (u: number, t: number, d = 0): P => {
    const r = w * Math.sqrt(Math.max(0, sin(pi * t))) * (0.858 + 0.261 * t)
    return [
      x + u * r + lean * H * (t - 0.46),
      y + t * H,
      z + 0.157 * t + H * (d - 0.027 * (1 - u * u) - 0.039 * t ** 7),
    ]
  }
  const n = 20
  g.paint(enamel, () => {
    for (let i = 0; i < n; i++) {
      const t = i / n,
        b = (i + 1) / n,
        band = striped && [4, 6].includes(i) ? pin : c
      for (let s of pair) {
        const norm: P = [s * 0.197, 0.201 * (t - 0.5), -0.967]
        g.face(band, [p(0, t), p(s, t), p(s, b), p(0, b)], norm)
        g.face(pin, [p(s, t), p(s, b), p(s, b, 0.023), p(s, t, 0.023)], [s, 0.9 * (t - 0.5), 0])
        mid.face(
          pin,
          [p(0.793 * s, t, -0.009), p(0.844 * s, t, -0.008), p(0.844 * s, b, -0.008), p(0.793 * s, b, -0.009)],
          norm,
        )
      }
      g.face(pin, [p(-1, t, 0.023), p(1, t, 0.023), p(1, b, 0.023), p(-1, b, 0.023)], [0, -0.091, 0.988])
      if (i > 0 && i < n - 1)
        mid.face(
          '8d704c',
          [p(-0.016, t, -0.001), p(0.016, t, -0.001), p(0.016, b, -0.001), p(-0.016, b, -0.001)],
          [0, 0.077, -1],
        )
    }
  })
  for (let s of pair)
    hi.face(
      tar,
      [p(0.089 * s, 0.193, -0.004), p(0.376 * s, 0.079, -0.004), p(0.341 * s, 0.179, -0.004)],
      [0, 0, -1],
    )
}

export function bottles(g: Model, x: number, y: number, z: number, w: number, n: number, seed: number) {
  const Q = rng(seed)
  for (let j = 0; j < n; j++) {
    const h = 0.14 + 0.149 * Q(),
      a = x + w * ((j + 0.5) / n - 0.5),
      r = 0.033 + 0.019 * Q()
    const col = ['634126', '34544a', '4d522f', '7e5329', 'a49671', '402e22'][Math.floor(6 * Q())]
    g.paint(enamel, () =>
      g.lathe(
        col,
        a,
        y,
        z,
        [
          [r, 0.002],
          [r, h * 0.674],
          [r * 0.867, h * 0.741],
          [r * 0.397, h * 0.818],
          [r * 0.41, h],
          [r * 0.499, h + 0.013],
        ],
        7,
      ),
    )
    labelWrap(g, a, y + h * 0.38, z, r * 1.032, h * 0.453, (j + seed) % 2, false, 12)
    g.paint(2, () => g.cyl(j % 3 ? 'e3b254' : 'a74932', a, y + h + 0.017, z, r * 0.53, 0.011, r * 0.49, 7))
  }
}

export function beachTowel(kit: Kit, x: number, y: number, z: number, w: number, h: number, c: string) {
  const { mid, hi } = kit
  const curve = [
    [0.004, -0.126],
    [0.053, -0.102],
    [0.067, -0.011],
    [0.052, 0.066],
    [-0.045, 0.087],
    [-0.144, 0.079],
    [-0.205, 0.072],
    [-0.316, 0.088],
    [-0.482, 0.076],
    [-0.588, 0.098],
    [-0.632, 0.083],
    [-0.745, 0.119],
  ]
  const p = (u: number, i: number): P => [
    x + (u - 0.5) * w,
    y + curve[i][0] * h + 0.012 * cos(u * 17 + i * 0.58),
    z - curve[i][1] + 0.017 * sin(u * 22 + 0.419 * i),
  ]
  // Fasten the first five rows over the rail, let the loose edge catch the breeze.
  const weight = (i: number) => Math.max(0, i - 4) ** 2 / 149
  mid.paint(fabric, () => {
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < curve.length - 1; i++) {
        const a = j / 10,
          b = a + 0.1
        const col = i === 9 || j === 1 || j === 8 ? tone(shell, 0.821) : tone(c, 0.923 + 0.107 * sin(j * 2.67))
        mid.face(
          col,
          [p(a, i), p(b, i), p(b, i + 1), p(a, i + 1)],
          [0.33 * sin(j * 2.67), i < 3 ? 1 : 0.168, -1],
          [a, weight(i), b, weight(i), b, weight(i + 1), a, weight(i + 1)],
        )
      }
  })
  for (let j = 0; j < 24; j++) {
    const a = p(j / 23, curve.length - 1)
    const b = add(a, [0.004 * sin(j), -0.029 - 0.009 * cos(j), -0.006]),
      v = weight(curve.length - 1)
    hi.paint(fabric, () =>
      hi.face(
        j % 2 ? shell : c,
        [a, add(a, [0.009, 0.002, 0]), add(b, [0.008, 0.001, 0]), b],
        [0, 0.1, -1],
        [0, v, 1, v, 1, v, 0, v],
      ),
    )
  }
}

export function hammock(kit: Kit, x: number, z: number, width: number) {
  const { g, mid, hi } = kit
  const pt = (t: number, s: number): P => {
    const sling = sin(pi * t) ** 0.87
    return [
      x + width * (t - 0.5),
      2.057 - 1.08 * sling - 0.302 * sling * (1 - s * s),
      z + s * 0.247 * sling - 0.036 * sin(t * 7.6),
    ]
  }
  const shades = ['704134', '934734', 'a95136', 'c49b58', '9e4735', '8b3e31', 'bc8556', '883f36', 'bd7a46']
  const rows = 18
  const weight = (t: number, s: number) => sin(pi * t) * (1 - s * s) * 0.491
  g.paint(fabric, () => {
    for (let j = 0; j < rows; j++) {
      const l = (2 * j) / rows - 1,
        r = l + 2 / rows
      for (let i = 1; i < 20; i++) {
        const a = i / 21,
          b = (i + 1) / 21
        g.face(
          shades[j % shades.length],
          [pt(a, l), pt(a, r), pt(b, r), pt(b, l)],
          unit([1.3 * (0.5 - a), 0.51, l]),
          [l, weight(a, l), r, weight(a, r), r, weight(b, r), l, weight(b, l)],
        )
      }
      for (let s of pair) {
        const x0 = s === 1 ? 1 : 0,
          dx = -s / 21
        mid.rod(sisal, pt(x0, 0), pt(x0 + dx, l), 0.008, 0.009, 4, false)
      }
    }
  })
  for (let s of pair)
    for (let i = 0; i < 21; i++) {
      const a = i / 21,
        b = (i + 1) / 21
      mid.rod('b58651', pt(a, s), pt(b, s), 0.018, 0.017, 6, false)
      if (i > 1 && i < 19)
        hi.rod(ash, pt(a, s), add(pt(a, s), [0.008, -0.064 + 0.029 * cos(i), -0.01]), 0.008, 0.006, 4, false)
    }
}

export function shirt(kit: Kit, x: number, y: number, z: number, c: string, S = 1) {
  const { g, mid, hi } = kit
  const p = (u: number, v: number, t = 0): P => [x + u * S, y - v * S, z + S * (t + 0.014 * cos(u * 47))]
  for (let s of pair) {
    mid.rod(ash, p(0, -0.045), p(0.29 * s, 0.064), 0.011, 0.013, 5)
    mid.rod(ash, p(0, -0.027), p(0, -0.108), 0.009, 0.008, 5)
    g.paint(fabric, () => {
      g.face(
        tone(c, 0.925),
        [
          p(0.132 * s, 0.011),
          p(s * 0.249, 0.042),
          p(s * 0.392, 0.226),
          p(s * 0.249, 0.313),
          p(s * 0.182, 0.213),
        ],
        [s * 0.567, 0.075, -0.842],
        [0, 0, 0.2, 0.04, 0.5, 0.136, 0.8, 0.128, 1, 0.085],
      )
      const ring = (t: number, u: number) =>
        p((0.174 + 0.037 * t) * s * u, 0.078 + 0.637 * t - 0.069 * u * (1 - t), -0.028 - 0.035 * t)
      for (let i = 0; i < 5; i++) {
        const a = i / 5,
          b = a + 0.2
        g.face(
          tone(c, 0.926 + 0.07 * sin(i * 3)),
          [ring(0, a), ring(0, b), ring(1, b), ring(1, a)],
          [0.221 * s * cos(i * 3), 0.117, -1],
          [a, 0, b, 0, b, 0.231, a, 0.231],
        )
      }
      mid.rod(tone(c, 0.75), p(0, 0.082, -0.042), p(s * 0.149, 0.014, -0.042), 0.012, 0.013, 5, false)
    })
  }
  hi.plumb(tone(c, 0.417), x + 0.073 * S, y - 0.206 * S, z - 0.077 * S, 0.043 * S, 0.018 * S, 0.043 * S, 8)
}

export function sandwichBoard(kit: Kit, x: number, z: number, angle: number, cell: number) {
  const { g, mid, sign } = kit
  local(kit, x, 0, z, angle, () => {
    g.paint(timber, () => {
      g.box('322b25', 0, 0.756, 0, 0.737, 1.128, 0.074)
      for (let s of pair) {
        g.box(oak, s * 0.397, 0.675, 0, 0.063, 1.347, 0.081)
        g.box(ash, 0, 0.751 + 0.571 * s, -0.013, 0.823, 0.071, 0.089)
        mid.rod(oak, [s * 0.376, 0.043, 0.423], [s * 0.376, 1.296, 0.036], 0.044, 0.042, 6)
      }
    })
    sign(g, cell, 0, 0.747, -0.049, 0.688, 0.979)
  })
}
