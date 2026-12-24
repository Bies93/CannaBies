import { type P, tau, sin, cos, add, sub, mul, tone, rng, unit, cross } from './geo'
import { type Kit, type Model, timber, glow, pair, local } from './cityModel'

// TOWN material channels. Direction follows the grain of the individual piece.
export const upright = 8,
  iron = 9,
  linen = 10,
  roughStone = 11,
  reed = 12,
  painted = 13,
  deck = 14,
  brick = 15
export const ebony = '302923',
  tar = '201c1a',
  oxide = '513829',
  oak = '926b4d',
  teak = '6d4834',
  ash = 'b59268',
  sisal = 'c7a773',
  brass = 'b38a4b',
  shell = 'ded0b3',
  chalk = 'e7d8bd',
  pine = '355a50',
  petrol = '365657',
  rust = '9a442c',
  ocean = '2e4b54',
  amber = 'ffbc5f'

export const mix = (a: P, b: P, t: number) => add(a, mul(sub(b, a), t))

// Beams use a rectangular section in the local XY plane, including rafters and braces.
export function beam(g: Model, c: string, a: P, b: P, w: number, d: number, mat = timber) {
  const v = unit(sub(b, a)),
    q = mul(unit(cross(v, [0, 0, 1])), w * 0.5),
    h: P = [0, 0, d * 0.5]
  const ring = (p: P) => [sub(sub(p, h), q), add(sub(p, h), q), add(add(p, h), q), sub(add(p, h), q)]
  const bot = ring(a),
    top = ring(b)
  g.paint(mat, () => {
    for (let j = 0; j < 4; j++)
      g.face(
        c,
        [bot[j], top[j], top[(j + 1) % 4], bot[(j + 1) % 4]],
        j === 0 ? [0, 0, -1] : j === 2 ? [0, 0, 1] : mul(unit(q), j === 1 ? 1 : -1),
      )
    g.face(tone(c, 0.79), bot, mul(v, -1))
    g.face(tone(c, 0.79), top, v)
  })
}

export function plankWall(
  g: Model,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  c: string,
  count = Math.round(h / 0.24),
  mat = timber,
  split = true,
) {
  const r = rng(Math.round((x * 9321 + y * 107 + z * 381 + 21) * 1171))
  const left = x - w / 2,
    right = x + w / 2,
    H = h / count
  g.paint(mat, () => {
    g.flat(tone(c, 0.349), x, y, z + 0.052, w, h)
    for (let j = 0; j < count; j++) {
      const bottom = y - h / 2 + j * H,
        top = bottom + H - 0.009
      let l = left
      while (l < right - 0.015) {
        let e = split && right - l > 4.62 ? Math.min(l + 2.35 + r() * 3.77, right) : right
        if (right - e < 0.47) e = right
        const k = mat === painted ? 0.822 + 0.265 * r() : 0.847 + 0.242 * r()
        const col = tone(c, k),
          Z = z + r() * 0.017
        // The lower edge catches the light. The next board shades its lap,
        // including where the painted siding is too distant to resolve the gap.
        const index = g.pos.length / 3,
          lip = tone(col, 1.054),
          lap = tone(col, mat === painted ? 0.917 : 0.79)
        g.v([l, bottom, Z], [0, 0.154, -0.988], lip)
        g.v([e, bottom, Z], [0, 0.154, -0.988], lip)
        g.v([e, top, Z + 0.019], [0, 0.012, -1], lap)
        g.v([l, top, Z + 0.019], [0, 0.012, -1], lap)
        g.idx.push(index, index + 1, index + 2, index, index + 2, index + 3)
        g.face(
          tone(col, 0.59),
          [
            [l, bottom, Z],
            [e, bottom, Z],
            [e, bottom, z + 0.053],
            [l, bottom, z + 0.053],
          ],
          [0, -1, 0],
        )
        l = e + 0.013
      }
    }
  })
}

export function signboard(
  kit: Kit,
  cell: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg = petrol,
  slats = 5,
) {
  const { g, mid, hi, sign } = kit
  g.paint(timber, () => {
    g.box(ebony, x, y, z + 0.087, w + 0.079, h + 0.062, 0.171)
    for (const s of pair) {
      g.box(oak, x, y + s * (h * 0.5 + 0.029), z - 0.028, w + 0.099, 0.059, 0.191)
      mid.box(ash, x, y + s * (h * 0.5 + 0.052), z - 0.121, w + 0.101, 0.014, 0.025)
    }
  })
  plankWall(g, x, y, z - 0.056, w, h, bg, slats, painted, false)
  sign(g, cell, x, y, z - 0.082, w * 0.965, h * 0.956)
  // Recessed heads and old nail holes across the ends of the cladding.
  for (let s of pair)
    for (let k = 0; k < slats; k++) {
      const a = x + s * (w * 0.5 - 0.087),
        b = y - h * 0.5 + (h * (k + 0.537)) / slats
      mid.paint(iron, () => mid.plumb(oxide, a, b, z - 0.064, 0.022, 0.038, 0.021, 7))
      hi.flat(tone(bg, 0.61), a - 0.036, b - 0.071, z - 0.069, 0.029, 0.116)
    }
}

export function rope(g: Model, x: number, y: number, z: number, r: number, turns = 3, width = 0.031) {
  const n = turns * 13,
    pts: P[] = []
  for (let j = 0; j <= n; j++) {
    const t = j / 13,
      a = t * tau,
      rad = r + 0.004 * cos(t * 4.11)
    pts.push([x + rad * sin(a), y + (t - turns / 2) * width * 1.72 + 0.012 * sin(t * 4.2), z + rad * cos(a)])
  }
  g.paint(linen, () => {
    for (let j = 0; j < n; j++)
      g.rod(tone(sisal, 0.923 + 0.075 * sin(j * 4.52)), pts[j], pts[j + 1], width, width, 5, false)
  })
}

export function windowFrame(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frame: string,
  lit = false,
  small = false,
) {
  const { g, mid, hi } = kit
  g.paint(upright, () => {
    g.box(ebony, x, y, z, w + 0.151, h + 0.141, 0.125)
    for (let s of pair) g.box(frame, x + s * w * 0.5, y, z - 0.096, 0.106, h + 0.223, 0.156)
  })
  g.paint(timber, () => {
    for (let s of pair) g.box(frame, x, y + s * h * 0.5, z - 0.102, w + 0.125, 0.107, 0.166)
  })
  mid.paint(timber, () => {
    mid.box(tone(frame, 1.15), x, y - h * 0.5 - 0.075, z - 0.128, w + 0.254, 0.064, 0.231)
    mid.flat(tone(frame, 0.61), x, y - h * 0.5 - 0.124, z - 0.057, w + 0.129, 0.039)
    mid.flat(tone(frame, 1.29), x, y + h * 0.5 + 0.034, z - 0.19, w + 0.124, 0.023)
  })
  kit.panes.add(g, lit ? 'a87841' : '253133', lit, x, y, z - 0.079, w - 0.083, h - 0.084)
  g.paint(upright, () => {
    g.box(frame, x, y, z - 0.113, 0.044, h - 0.094, 0.078)
    g.box(frame, x, y, z - 0.109, w - 0.092, 0.042, 0.076)
  })
  if (small) return
  if (lit) {
    for (let j = 0; j < 4; j++) hi.flat('76583f', x + (j - 1.5) * w * 0.209, y, z - 0.088, 0.018, h - 0.102)
  } else {
    for (let s of pair) {
      const l = x + s * (w * 0.5 + 0.268)
      mid.paint(upright, () => mid.box(tone(frame, 0.86), l, y, z - 0.065, 0.361, h + 0.193, 0.142))
      mid.paint(timber, () => {
        for (let i = 0; i < 8; i++) {
          const b = y + (i - 3.5) * h * 0.116
          mid.face(
            tone(frame, 1.19),
            [
              [l - 0.15, b - 0.046, z - 0.183],
              [l + 0.15, b - 0.046, z - 0.183],
              [l + 0.15, b + 0.046, z - 0.132],
              [l - 0.15, b + 0.046, z - 0.132],
            ],
            [0, 0.485, -0.874],
          )
          mid.flat(tone(frame, 0.52), l, b - 0.051, z - 0.139, 0.301, 0.018)
        }
      })
      hi.paint(iron, () => {
        for (const end of pair) {
          const b = y + h * end * 0.475
          hi.box(oxide, l - s * 0.083, b, z - 0.182, 0.194, 0.046, 0.032)
          hi.flat(brass, l - s * 0.023, b, z - 0.2, 0.016, 0.016)
        }
      })
    }
  }
}

export function door(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  c: string,
  lit: boolean,
  num = -1,
) {
  const { g, mid, hi, sign } = kit
  g.paint(upright, () => {
    g.box(ebony, x, y + h * 0.5, z, w + 0.18, h + 0.107, 0.142)
    g.box(c, x, y + h * 0.5, z - 0.083, w, h - 0.031, 0.055)
    for (let s of pair) g.box(oak, x + s * (w * 0.5 + 0.069), y + h * 0.5, z - 0.112, 0.103, h + 0.079, 0.142)
    for (let j = -2; j < 3; j++)
      mid.flat(tone(c, 0.64), x + j * w * 0.176, y + h * 0.289, z - 0.117, 0.009, h * 0.451)
  })
  g.paint(timber, () => {
    g.box(teak, x, y + h + 0.073, z - 0.094, w + 0.297, 0.138, 0.178)
    for (let b of [0.114, 0.517, 0.914])
      mid.box(tone(c, 0.826), x, y + h * b, z - 0.126, w - 0.089, 0.084, 0.057)
  })
  kit.panes.add(g, lit ? 'b67738' : '1d2829', lit, x, y + h * 0.718, z - 0.119, w * 0.793, h * 0.348)
  mid.box(tone(c, 0.87), x, y + h * 0.716, z - 0.134, 0.036, h * 0.351, 0.037)
  mid.box(tone(c, 0.87), x, y + h * 0.716, z - 0.134, w * 0.802, 0.039, 0.037)
  mid.paint(iron, () => {
    mid.plaque(oxide, x + w * 0.382, y + h * 0.424, z - 0.137, 0.087, 0.181, 0.034, 0.016, 2)
    mid.ball(brass, x + w * 0.382, y + h * 0.435, z - 0.18, 0.039, 0.043, 0.049, 8, 4)
  })
  if (num >= 0) {
    g.box(ebony, x, y + h * 0.952, z - 0.126, 0.31, 0.141, 0.04)
    sign(g, num, x, y + h * 0.952, z - 0.158, 0.266, 0.124)
  }
  hi.box(ebony, x, y + 0.019, z - 0.117, w, 0.037, 0.239)
}

// The two sizes of oil lantern share the same rolled shade, glass and wire cage.
export function lantern(kit: Kit, x: number, y: number, z: number, S: number, detailed = true) {
  const { g, mid, hi } = kit
  const W = S * (detailed ? 1.203 : 1.027)
  const shape = (c: string, p: number[][], n = 12) =>
    g.lathe(
      c,
      x,
      y,
      z,
      p.map(([r, y]) => [r * W, y * S]),
      n,
    )
  g.paint(iron, () => {
    shape('45382d', [
      [0.001, -0.278],
      [0.142, -0.268],
      [0.166, -0.237],
      [0.171, -0.207],
      [0.135, -0.184],
    ])
    shape('433529', [
      [0.119, 0.141],
      [0.206, 0.148],
      [0.216, 0.164],
      [0.204, 0.185],
      [0.137, 0.229],
      [0.088, 0.282],
      [0.052, 0.286],
      [0.038, 0.333],
      [0.001, 0.338],
    ])
  })
  // The chimney is brightest at the wick. Bronze bands shade both glass ends.
  g.paint(glow, () => {
    const chimney: [number, number, string][] = [
      [0.118, -0.193, '994018'],
      [0.139, -0.143, 'f39529'],
      [0.138, -0.046, 'ffcc71'],
      [0.138, 0.026, 'ffe1a1'],
      [0.138, 0.108, 'ed8b26'],
      [0.122, 0.151, '9a451c'],
    ]
    const n = detailed ? 12 : 8
    let idx = g.pos.length / 3
    for (let j = 0; j < chimney.length; j++) {
      const [r, h, c] = chimney[j]
      for (let i = 0; i <= n; i++) {
        const a = (i * tau) / n
        g.v([x + r * W * sin(a), y + h * S, z + r * W * cos(a)], [sin(a), 0, cos(a)], c)
        if (i && j) g.idx.push(idx - 1, idx - n - 2, idx, idx, idx - n - 2, idx - n - 1)
        idx++
      }
    }
  })
  const source = detailed ? g : mid
  source.paint(iron, () => {
    const count = detailed ? 6 : 4
    for (let j = 0; j < count; j++) {
      const a = (tau * (j + 0.5)) / count
      source.cyl(
        '382f29',
        x + 0.142 * W * sin(a),
        y - 0.027 * S,
        z + 0.142 * W * cos(a),
        0.011 * W,
        0.384 * S,
        0.011 * W,
        5,
      )
    }
  })
  if (detailed)
    mid.paint(iron, () => {
      for (let [b, r] of [
        [-0.19, 0.148],
        [-0.016, 0.144],
        [0.112, 0.149],
      ])
        mid.cyl(oxide, x, y + b * S, z, r * W, 0.019 * S, r * W, 12)
      hi.cyl(brass, x, y + 0.282 * S, z, 0.065 * W, 0.021 * S, 0.063 * W, 10)
      hi.cyl(brass, x, y - 0.248 * S, z, 0.164 * W, 0.011 * S, 0.166 * W, 12)
    })
}
export function sconce(kit: Kit, x: number, y: number, z: number, S = 0.82) {
  const { g } = kit
  g.paint(iron, () => {
    g.box(oxide, x, y + 0.221 * S, z, 0.103 * S, 0.375 * S, 0.11 * S)
    g.rod(oxide, [x, y + 0.365 * S, z], [x, y + 0.355 * S, z - 0.247 * S], 0.024 * S, 0.023 * S, 6)
    g.rod(oxide, [x, y + 0.355 * S, z - 0.247 * S], [x, y + 0.289 * S, z - 0.247 * S], 0.021 * S, 0.021 * S, 6)
  })
  lantern(kit, x, y, z - 0.247 * S, S, false)
}

export function stringLights(kit: Kit, a: P, b: P, sag: number, n: number) {
  const { mid, hi } = kit
  const p = (t: number): P => add(mix(a, b, t), [0, -sag * 4 * t * (1 - t), 0])
  for (let i = 0; i < n; i++) {
    const l = p(i / n),
      r = p((i + 1) / n),
      m = mix(l, r, 0.5)
    mid.rod(tar, l, r, 0.009, 0.009, 4, false)
    hi.rod(ebony, m, add(m, [0, -0.076, 0]), 0.024, 0.018, 5, false)
    mid.paint(glow, () =>
      mid.ball(i % 4 === 0 ? 'c98341' : 'f7b661', m[0], m[1] - 0.08, m[2], 0.034, 0.046, 0.032, 5, 4),
    )
  }
}

export function benchSeat(kit: Kit, x: number, z: number, w: number, y = 0) {
  const { g, mid, hi } = kit
  local(kit, x, y, z, 0, () => {
    g.paint(timber, () => {
      for (let j = 0; j < 4; j++) {
        g.box(tone(oak, 0.876 + 0.097 * (j % 3)), 0, 0.517, 0.194 - 0.134 * j, w, 0.073, 0.121)
        if (j > 0)
          g.box(tone(oak, 0.912 + 0.116 * (j % 2)), 0, 0.632 + j * 0.143, 0.244 + j * 0.033, w, 0.128, 0.077)
      }
    })
    for (let s of pair) {
      const a = s * (w * 0.5 - 0.183)
      g.paint(upright, () => {
        for (let k of pair) g.box(teak, a, 0.24, k * 0.208, 0.082, 0.478, 0.094)
        g.rod(teak, [a, 0.04, 0.162], [a, 1.126, 0.396], 0.06, 0.051, 5, false)
      })
      g.paint(timber, () => g.box(teak, a, 0.422, -0.017, 0.104, 0.128, 0.622))
      for (let k of pair) mid.box(oak, a, 0.606, 0.208 * k, 0.071, 0.203, 0.079)
      mid.box(oak, a, 0.717, 0.02, 0.116, 0.065, 0.593)
      for (let j = 1; j <= 3; j++)
        hi.plumb(oxide, a, 0.632 + j * 0.143, 0.193 + j * 0.033, 0.014, 0.04, 0.014, 5)
    }
  })
}
