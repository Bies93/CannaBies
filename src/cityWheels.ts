import { type P, pi, tau, sin, cos, sub, unit, cross, tone, rng } from './geo'
import { type Kit, type Model, timber, chrome, enamel, reflect, pair, local } from './cityModel'
import { iron, linen, deck, painted, teak, oak, oxide, ebony } from './cityCraft'
import { plankBox, bottles } from './cityDisplay'

const ivory = 'c9b894',
  nickel = 'aba493',
  steel = '5e5749',
  rubber = '211e1b',
  glass = '243036',
  shadow = '191817'
type Band = [number, number, number, number, number]

// Formed sheet metal. Each ring defines height, half-width, ends and corner radius.
// Interpolated normals carry highlights continuously from the flanks to the corners.
function shellPanel(g: Model, c: string, profile: Band[], material = enamel, caps = false, k = 6) {
  const n = (k + 1) * 4
  const ring = (band: Band, j: number): P => {
    const [y, w, rear, front, r] = band
    const side = Math.floor(j / (k + 1)),
      a = (side + (j % (k + 1)) / k) * pi * 0.5
    return [
      (side === 0 || side === 3 ? 1 : -1) * (w - r) + r * cos(a),
      y,
      (side < 2 ? front - r : rear + r) + r * sin(a),
    ]
  }
  g.paint(material, () => {
    const base = g.pos.length / 3
    for (let i = 0; i < profile.length; i++) {
      const prev = profile[Math.max(0, i - 1)],
        next = profile[Math.min(profile.length - 1, i + 1)]
      for (let j = 0; j < n; j++) {
        const a = (Math.floor(j / (k + 1)) + (j % (k + 1)) / k) * pi * 0.5
        const vertical = sub(ring(next, j), ring(prev, j))
        const N = unit(cross(vertical, [-sin(a), 0, cos(a)]))
        const q = base + i * n + j,
          r = base + i * n + ((j + 1) % n)
        g.v(ring(profile[i], j), N, c)
        if (i > 0) g.idx.push(q - n, q, r, r, r - n, q - n)
      }
    }
    if (caps) {
      const outline = (b: Band) => Array.from({ length: n }, (_, j) => ring(b, j))
      g.face(tone(c, 0.54), outline(profile[0]), [0, -1, 0])
      g.face(c, outline(profile[profile.length - 1]), [0, 1, 0])
    }
  })
}

function pane(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  r: number,
  slope: number,
  style = 0,
) {
  const { g, mid, hi } = kit
  const point = (u: number, v: number, t = 0): P => [x + u, y + v, z + v * slope - t]
  const n = unit([0, slope, -1])
  const layer = (mesh: Model, c: string, inset: number, t: number, mat: number) => {
    const p: P[] = [],
      W = w * 0.5 - inset,
      H = h * 0.5 - inset,
      R = Math.max(0.014, r - 0.48 * inset)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 4; j++) {
        const a = (i + j / 4) * pi * 0.5
        p.push(
          point(
            (i === 0 || i === 3 ? 1 : -1) * (W - R) + R * cos(a),
            (i < 2 ? 1 : -1) * (H - R) + R * sin(a),
            t,
          ),
        )
      }
    mesh.paint(mat, () => mesh.face(c, p, n))
  }
  layer(g, rubber, 0, 0, iron)
  layer(g, style === 1 ? '202b2c' : glass, 0.037, 0.009, reflect)
  const w1 = w * 0.5 - 0.087,
    v = h * 0.5 - 0.058
  mid.paint(iron, () => mid.rod(steel, point(-w1, -v, 0.014), point(w1, -v, 0.014), 0.012, 0.011, 5, false))
  // Thin weather seals, slider rail and the latch at the leading edge.
  if (style === 2) {
    mid.rod(rubber, point(w * 0.211, -v, 0.017), point(w * 0.211, v, 0.017), 0.021, 0.022, 6, false)
    hi.box(steel, x + w * 0.22, y - 0.107, z - 0.034 - 0.106 * slope, 0.052, 0.086, 0.029)
  }
}

function tyres(kit: Kit, Y: number, Z: number, s: number, body: string) {
  const { g, mid, hi } = kit
  local(kit, s * 1.001, Y, Z, -s * pi * 0.5, () => {
    const wheelStart = g.idx.length
    const ring = (r: number, z: number, t: number): P => [r * cos(t), r * sin(t), -z]
    const profile = [
      [0.26, -0.201],
      [0.329, -0.17],
      [0.36, -0.127],
      [0.364, 0.021],
      [0.355, 0.056],
      [0.33, 0.091],
      [0.292, 0.104],
      [0.229, 0.101],
      [0.204, 0.082],
    ]
    const n = 24
    let k = g.pos.length / 3
    for (let i = 0; i < profile.length; i++) {
      const [r, z] = profile[i],
        a = profile[Math.max(0, i - 1)],
        b = profile[Math.min(profile.length - 1, i + 1)]
      for (let j = 0; j <= n; j++) {
        const t = (tau * j) / n
        const normal = unit([(b[1] - a[1]) * cos(t), (b[1] - a[1]) * sin(t), b[0] - a[0]])
        g.v(ring(r, z, t), normal, tone(rubber, 0.796 + 0.144 * cos(i * 1.33)))
        if (i && j) g.idx.push(k - 1, k, k - n - 1, k - 1, k - n - 1, k - n - 2)
        k++
      }
    }
    // Give detached wheels a back face instead of an open torus.
    g.plumb('292525', 0, 0, 0.153, 0.311, 0.074, 0.311, 22)
    const hubStart = g.idx.length
    // Inner wheel well and trim are separate from the tyre face.
    const well: P[] = []
    for (let j = 0; j <= 18; j++) well.push(ring(0.427, 0.045, (pi * j) / 18))
    well.push([-0.421, -0.024, -0.045], [0.421, -0.024, -0.045])
    g.face('151411', well, [0, 0.02, -1])
    const wellFaces = g.idx.splice(hubStart)
    g.plumb('756f62', 0, 0, -0.071, 0.211, 0.063, 0.21, 20)
    g.paint(iron, () => {
      g.plumb('383530', 0, 0, -0.107, 0.162, 0.026, 0.162, 18)
      g.plumb(nickel, 0, 0, -0.121, 0.119, 0.03, 0.118, 18)
    })
    g.paint(chrome, () => g.ball('978e7e', 0, 0, -0.132, 0.096, 0.096, 0.037, 12, 7))
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6,
        p = ring(0.141, 0.133, a)
      mid.plumb('706753', ...p, 0.019, 0.027, 0.02, 6)
      hi.plumb(oxide, ...ring(0.182, 0.111, a + 0.226), 0.017, 0.013, 0.017, 6)
    }
    g.detach('tyre', wheelStart)
    g.idx.push(...wellFaces)
    // A continuous rolled fender. The dark return, crown and shoulder share
    // vertices so the highlight sweeps around the wheel in one piece.
    const flange = [
      [0.402, 0.032, 0.31],
      [0.405, 0.07, 0.55],
      [0.416, 0.082, 0.93],
      [0.434, 0.076, 1.12],
      [0.45, 0.042, 0.89],
      [0.467, 0.004, 0.73],
    ]
    g.paint(enamel, () => {
      const start = g.pos.length / 3
      for (let i = 0; i < flange.length; i++) {
        const [r, z, gain] = flange[i],
          prev = flange[Math.max(0, i - 1)],
          next = flange[Math.min(flange.length - 1, i + 1)],
          tilt = prev[1] - next[1],
          color = tone(body, gain)
        for (let j = 0; j <= n; j++) {
          const a = (pi * j) / n,
            q = start + i * (n + 1) + j
          g.v(ring(r, z, a), unit([tilt * cos(a), tilt * sin(a), prev[0] - next[0]]), color)
          if (i && j) g.idx.push(q - n - 2, q - n - 1, q, q - n - 2, q, q - 1)
        }
      }
    })
    for (let j = 0; j < 25; j++) {
      const a = (j * tau) / 25
      hi.rod('171514', ring(0.338, 0.086, a), ring(0.349, 0.059, a + 0.051), 0.006, 0.009, 4, false)
    }
  })
}

// Pinholes in the lacquer start mostly at joints and sills, with short rust runs.
function oxidation(
  mesh: Model,
  x: number,
  y: number,
  z: number,
  n: number,
  w: number,
  h: number,
  seed: number,
) {
  const Q = rng(seed)
  mesh.paint(iron, () => {
    for (let i = 0; i < n; i++) {
      const u = x + (Q() - 0.5) * w,
        v = y + (Q() - 0.5) * h,
        r = 0.014 + Q() ** 2 * 0.079,
        drop = 0.015 + 0.025 * Q()
      const p = (a: number, b: number): P => [u + r * a, v + drop * b, z]
      mesh.face(
        Q() > 0.5 ? '88482d' : '6d4029',
        [p(-1, 0), p(0.122, -0.414), p(1, 0), p(0.21, 0.56), p(-0.416, 0.271)],
        [0, 0.14, -1],
      )
      if (Q() < 0.32) mesh.face('805038', [p(-0.303, 0.14), p(-0.012, -1.816), p(0.206, 0)], [0, 0.061, -1])
    }
  })
}

function chassis(kit: Kit, c: string, kind: number) {
  const { g, mid, hi, sign } = kit
  g.box(shadow, 0, 0.316, 0, 1.622, 0.171, 3.789)
  shellPanel(
    g,
    c,
    [
      [0.306, 0.917, -1.957, 1.947, 0.272],
      [0.333, 0.961, -1.982, 1.985, 0.281],
      [0.418, 1.007, -2.015, 2.008, 0.29],
      [0.716, 1.019, -2.036, 2.026, 0.317],
      [1.016, 1.026, -2.038, 2.03, 0.333],
      [1.174, 1.023, -2.041, 2.025, 0.341],
      [1.223, 1.011, -2.038, 2.018, 0.344],
    ],
    enamel,
    true,
  )
  shellPanel(
    g,
    tone(c, 0.803),
    [
      [0.322, 0.969, -1.94, 1.943, 0.272],
      [0.353, 0.99, -1.953, 1.953, 0.284],
      [0.376, 1.017, -1.973, 1.973, 0.286],
    ],
    iron,
  )
  for (let s of pair) {
    for (let z of [-1.303, 1.336]) tyres(kit, 0.361, z, s, c)
    // Rolled bumpers and old rubber buffers.
    g.paint(iron, () => {
      g.slab('aaa38d', 0, 0.392, s * 1.994, 2.066, 0.136, 0.274, 0.132)
      g.slab('c0bba9', 0, 0.421, s * 1.999, 2.074, 0.039, 0.291, 0.141)
      for (let k of pair) mid.plaque(steel, k * 0.659, 0.432, s * 2.143, 0.067, 0.219, 0.098, 0.029)
    })
    local(kit, 0, 0.614, s * 2.057, s > 0 ? pi : 0, () => {
      g.plaque(steel, 0, 0, 0, 0.437, 0.193, 0.031, 0.027, 2)
      sign(g, 18 + kind, 0, 0, -0.025, 0.437, 0.181)
      if (s < 0) mid.box(nickel, 0, 0.164, 0.002, 0.221, 0.044, 0.077)
    })
    g.plaque('332e29', s * 0.751, 0.716, -2.033, 0.177, 0.344, 0.079, 0.064, 3)
    g.paint(enamel, () => {
      g.plaque('ab321a', s * 0.751, 0.68, -2.081, 0.13, 0.166, 0.043, 0.039, 3)
      mid.plaque('c44d22', s * 0.751, 0.716, -2.104, 0.108, 0.073, 0.012, 0.033, 2)
      mid.plaque('84402b', s * 0.751, 0.762, -2.103, 0.126, 0.012, 0.011, 0.006, 2)
      for (let i = 0; i < 6; i++) hi.flat('cd5324', s * 0.751, 0.624 + 0.011 * i, -2.104, 0.094, 0.004)
      g.plaque('dc7f2e', s * 0.751, 0.825, -2.075, 0.13, 0.091, 0.042, 0.024, 3)
      mid.plaque('b4a991', s * 0.751, 0.569, -2.071, 0.125, 0.043, 0.037, 0.018, 2)
    })
    mid.paint(iron, () => {
      mid.plumb(steel, s * 0.69, 0.827, 2.026, 0.152, 0.096, 0.151, 16)
      mid.plumb(nickel, s * 0.69, 0.827, 2.076, 0.134, 0.074, 0.135, 17)
    })
    g.paint(reflect, () => g.plumb('bcb093', s * 0.69, 0.827, 2.107, 0.112, 0.062, 0.117, 17))
    g.paint(enamel, () => g.plumb('bb6025', s * 0.813, 1.043, 1.994, 0.053, 0.092, 0.057, 12))
    local(kit, s * 1.037, 0, 0, (-s * pi) / 2, () => {
      // Mirror the door pressings with the cab, keeping the cantina hatch clear.
      const rear = kind === 2 ? 0.735 : kind === 1 ? -0.393 : 0.794
      const front = kind === 1 ? 0.862 : 1.651
      const seam = tone(c, 0.401)
      mid.flat(seam, s * rear, 0.803, 0.004, 0.012, 0.753)
      mid.flat(seam, s * front, 0.984, 0.004, 0.011, 0.398)
      if (kind === 0) mid.flat(seam, -s * 0.891, 0.807, 0.004, 0.011, 0.743)
      for (const handle of kind === 0 ? [0.627, rear + 0.148] : [rear + 0.148]) {
        mid.plaque(tone(c, 0.514), s * handle, 1.009, -0.007, 0.138, 0.079, 0.026, 0.025, 2)
        mid.paint(chrome, () => mid.plaque(nickel, s * handle, 1.023, -0.026, 0.145, 0.028, 0.041, 0.013, 2))
      }
      mid.paint(iron, () => {
        mid.box(steel, 0, 0.395, 0.022, 1.664, 0.042, 0.047)
        mid.box(nickel, 0, 0.414, 0.004, 1.666, 0.012, 0.031)
        for (let k = 0; k < 6; k++) {
          const y = 1.108 - k * 0.04
          mid.flat(tone(c, 0.328), s * -1.414, y, -0.003, 0.433, 0.014)
          mid.flat(tone(c, 1.224), s * -1.414, y + 0.012, -0.004, 0.426, 0.009)
        }
      })
      if (kind === 2) {
        g.paint(enamel, () => {
          // A hand-painted sun over the sea, with twin coach lines along the sill.
          const x = s * 1.317
          g.flat('7a3822', s * 1.205, 1.152, 0.007, 0.902, 0.052)
          g.flat('f0d496', s * 1.205, 1.159, 0.004, 0.902, 0.019)
          g.flat('f0d496', s * 1.205, 1.107, 0.004, 0.902, 0.008)
          for (const [radius, depth, color] of [
            [0.119, 0.007, 'f8dda4'],
            [0.098, 0.004, 'c05229'],
          ] as const) {
            const sun: P[] = []
            for (let j = 0; j <= 12; j++) {
              const a = (pi * j) / 12
              sun.push([x + radius * cos(a), 0.948 + radius * sin(a), depth])
            }
            g.face(color, sun, [0, 0, -1])
          }
          for (let j = 0; j < 4; j++)
            g.flat(j % 2 ? 'f8dda4' : '344748', x, 0.937 - 0.022 * j, 0.004, 0.409 - j * 0.087, 0.016)
        })
      }
      oxidation(hi, 0, 0.462, -0.012, 8, 1.704, 0.061, 443 + kind + s)
      oxidation(hi, 0, 1.148, -0.01, 13, 3.339, 0.124, 457 + s + kind * 55)
    })
  }
  mid.paint(iron, () => mid.plumb(steel, -0.586, 0.24, -1.968, 0.049, 0.362, 0.048, 9))
  mid.plumb(shadow, -0.586, 0.24, -2.156, 0.035, 0.036, 0.035, 9)
  oxidation(mid, 0, 0.931, -2.046, 8, 1.115, 0.222, 234)
}

function deckBoards(kit: Kit) {
  const { g, mid, hi } = kit
  for (let j of pair) {
    const z = j * 1.026
    g.paint(iron, () => g.box(steel, 0, 2.305, z, 1.84, 0.041, 0.062))
    for (let s of pair) {
      g.paint(iron, () => g.rod('50493d', [s * 0.906, 2.099, z], [s * 0.856, 2.358, z], 0.024, 0.022, 6))
      mid.box(oxide, 0.893 * s, 2.158, z, 0.116, 0.084, 0.144)
    }
  }
  // Three lengths, different pinstripes and rockers. Roll each rail into the
  // underside instead of ending in vertical faces at the tip and tail.
  function surf(
    x: number,
    y: number,
    len: number,
    w: number,
    c: string,
    pin: string,
    red: boolean,
    F: boolean,
  ) {
    const tAt = (j: number) => -cos((pi * j) / 27)
    const rocker = (t: number) => 0.089 * Math.max(0, t) ** 3 + 0.035 * t * t
    const radius = (t: number) => Math.max(0, 1 - t * t)
    const pt = (t: number, a: number): P => [
      x + w * sin(a) * Math.pow(radius(t), 0.563),
      y + rocker(t) + cos(a) * (0.009 + 0.062 * Math.pow(radius(t), 0.351)),
      -0.189 + t * len,
    ]
    g.paint(enamel, () => {
      let o = g.pos.length / 3
      for (let j = 0; j <= 27; j++) {
        const t = tAt(j)
        for (let k = 0; k <= 10; k++) {
          const a = (tau * k) / 10
          const normal = unit([0.239 * sin(a), cos(a), 0.067 * t - 0.071 * cos(a) * t])
          const stripe = j === 7 || j === 8 || j === 18 || j === 20
          g.v(pt(t, a), normal, stripe ? pin : k === 4 || k === 6 ? tone(c, 0.73) : c)
          if (k && j) g.idx.push(o - 12, o - 11, o, o, o - 1, o - 12)
          o++
        }
        if (j > 2 && j < 27) {
          const left = pt(t, -0.074),
            right = pt(t, 0.074),
            left2 = pt(tAt(j - 1), -0.074),
            right2 = pt(tAt(j - 1), 0.074)
          mid.face(pin, [left, right, right2, left2], [0, 1, -0.063])
        }
      }
    })
    if (F) {
      const t = -0.727,
        k = -0.189 + len * t,
        A = y + rocker(t) + 0.047
      const edge = [
        [-0.115, 0.0],
        [-0.092, 0.078],
        [-0.113, 0.161],
        [-0.182, 0.243],
        [-0.159, 0.251],
        [-0.066, 0.223],
        [0.022, 0.172],
        [0.104, 0.097],
        [0.171, 0],
        [-0.115, 0],
      ]
      const path = (a: number, b: number, u: number): P => [x + u, A + b, k + a]
      for (let j = 1; j < edge.length; j++) {
        const [p, q] = edge[j - 1],
          [r, s] = edge[j]
        for (let u of pair) {
          const v = 0.009 * u
          g.face(red ? 'a8452a' : '79512f', [path(0, 0.085, v), path(p, q, v), path(r, s, v)], [u, 0.018, 0])
        }
        mid.face(
          '67503c',
          [path(p, q, -0.009), path(p, q, 0.009), path(r, s, 0.009), path(r, s, -0.009)],
          [0, r - p, q - s],
        )
      }
      mid.box('714432', x, A + 0.003, k, 0.048, 0.042, 0.364)
    }
  }
  surf(-0.383, 2.391, 1.963, 0.409, 'eea443', 'fff0c1', false, false)
  surf(0.436, 2.396, 1.663, 0.358, 'c48943', 'f0cb8b', false, false)
  surf(0.321, 2.538, 1.842, 0.404, 'ce4f37', 'f0c476', true, false)
  surf(-0.136, 2.679, 1.869, 0.399, 'eabe67', 'a53e24', false, true)
  for (let j of pair) {
    const z = 1.026 * j
    const p: P[] = [
      [-0.882, 2.341, z],
      [-0.616, 2.486, z],
      [-0.312, 2.782, z],
      [-0.147, 2.811, z],
      [0.147, 2.764, z],
      [0.589, 2.612, z],
      [0.871, 2.343, z],
    ]
    g.paint(linen, () => g.path('574234', p, 0.024, 5))
    hi.box(steel, -0.283, 2.796, z, 0.117, 0.037, 0.062)
    g.paint(iron, () => {
      g.rod(steel, [0.903 * j, 2.338, -1.422], [0.903 * j, 2.338, 1.422], 0.024, 0.024, 7)
      for (let s of pair) {
        g.rod('817765', [0.894 * j, 2.328, s * 1.375], [0.894 * j, 2.466, s * 1.501], 0.024, 0.024, 6)
        mid.rod(nickel, [0.894 * j, 2.458, s * 1.488], [0.894 * j, 2.458, s * 0.921], 0.019, 0.019, 7)
      }
    })
  }
}

function cabFront(kit: Kit, c: string, Z: number) {
  const { g, mid, hi } = kit
  local(kit, 0, 0, Z, pi, () => {
    for (let s of pair) {
      pane(kit, 0.426 * s, 1.636, -0.036, 0.819, 0.629, 0.094, 0.224, 1)
      mid.rod(steel, [0.574 * s, 1.219, -0.143], [0.359 * s, 1.471, -0.099], 0.014, 0.016, 5)
      mid.rod(rubber, [0.118 * s, 1.421, -0.113], [0.609 * s, 1.541, -0.079], 0.016, 0.016, 5)
      mid.rod(steel, [s * 0.973, 1.443, 0.44], [s * 1.113, 1.639, 0.484], 0.017, 0.021, 7)
      mid.paint(iron, () => mid.plaque(nickel, s * 1.116, 1.696, 0.481, 0.141, 0.231, 0.083, 0.051, 3))
      hi.plaque('333b39', s * 1.116, 1.696, 0.532, 0.122, 0.201, 0.028, 0.048, 3)
    }
    g.paint(iron, () => {
      g.plumb(tone(c, 0.61), 0, 0.931, -0.102, 0.089, 0.073, 0.089, 15)
      g.plumb(nickel, 0, 0.931, -0.149, 0.066, 0.029, 0.066, 15)
    })
    for (let j = 0; j < 3; j++) mid.flat(tone(c, 0.381), 0, 1.056 + 0.038 * j, -0.136, 0.416, 0.011)
  })
}

export function shuttle(kit: Kit, x: number, z: number) {
  const { g, mid, hi, sign, town, shade } = kit
  town.rect(x, z, 2.201, 4.256, 2.565, 'van')
  shade.base(x, z, 2.221, 4.21, 2.231)
  const c = '427e79'
  local(kit, x, 0, z, 0, () => {
    chassis(kit, c, 0)
    shellPanel(
      g,
      ivory,
      [
        [1.192, 1.019, -2.04, 2.019, 0.343],
        [1.245, 1.025, -2.042, 2.021, 0.331],
        [1.318, 1.014, -2.039, 2.003, 0.298],
        [1.943, 0.958, -1.968, 1.864, 0.278],
        [2.075, 0.938, -1.956, 1.832, 0.303],
      ],
      enamel,
      true,
    )
    shellPanel(
      g,
      nickel,
      [
        [1.174, 1.024, -2.042, 2.031, 0.331],
        [1.184, 1.036, -2.052, 2.043, 0.335],
        [1.209, 1.03, -2.048, 2.037, 0.34],
      ],
      iron,
    )
    shellPanel(
      g,
      tone(ivory, 0.793),
      [
        [2.014, 0.952, -1.967, 1.857, 0.303],
        [2.033, 0.993, -1.999, 1.884, 0.311],
        [2.061, 0.987, -1.995, 1.881, 0.322],
      ],
      iron,
    )
    shellPanel(
      g,
      ivory,
      [
        [2.051, 0.974, -1.991, 1.872, 0.319],
        [2.112, 0.946, -1.955, 1.819, 0.339],
        [2.169, 0.883, -1.921, 1.771, 0.346],
        [2.205, 0.766, -1.849, 1.71, 0.377],
        [2.243, 0.538, -1.778, 1.627, 0.391],
      ],
      enamel,
      true,
    )
    cabFront(kit, c, 1.919)
    pane(kit, 0, 1.626, -2.024, 1.608, 0.637, 0.116, 0.114, 1)
    mid.flat('665d4b', 0, 1.259, -2.044, 1.528, 0.014)
    mid.box(steel, 0, 1.061, -2.057, 0.221, 0.032, 0.066)
    for (let s of pair) {
      local(kit, s * 1.044, 0, 0, (-s * pi) / 2, () => sign(g, s > 0 ? 15 : 26, 0, 0.791, -0.001, 3.396, 0.782))
      for (let j = 0; j < 2; j++) mid.box(steel, s * 0.472, 1.93 + 0.051 * j, -1.994, 0.126, 0.027, 0.055)
      mid.flat('2c514a', 0.656 * s, 0.821, -2.045, 0.012, 0.699)
      local(kit, s * 1.003, 0, -0.048, (-s * pi) / 2, () => {
        for (let j = 0; j < 4; j++)
          pane(kit, (j - 1.5) * 0.844, 1.636, -0.009, 0.751, 0.622, 0.073, 0.091, j === 1 || j === 3 ? 2 : 0)
        for (let j of [-1, 0, 1]) mid.flat('766d5b', 0.843 * j, 1.619, -0.007, 0.009, 0.551)
        mid.box('4d493d', 0, 2.016, 0.017, 3.339, 0.019, 0.041)
        oxidation(hi, 0, 1.26, -0.033, 17, 3.129, 0.052, 337 + s)
      })
    }
    // Hatch wiper, heated rear glass, a club decal and a patch of old stickers.
    mid.rod('37322b', [0.205, 1.284, -2.091], [0.485, 1.521, -2.062], 0.017, 0.014, 7)
    mid.rod('251f1b', [0.274, 1.442, -2.076], [0.643, 1.585, -2.054], 0.014, 0.016, 7)
    mid.plumb(oxide, 0.208, 1.288, -2.072, 0.026, 0.067, 0.024, 7)
    mid.rod('453d32', [0.01, 1.337, -2.071], [0.01, 1.919, -2.008], 0.013, 0.013, 6)
    for (let i = 0; i < 7; i++) {
      const y = 1.419 + i * 0.068
      hi.flat('403936', 0, y, -2.036 + (y - 1.626) * 0.114, 1.468, 0.003)
    }
    sign(g, 27, 0, 0.807, -2.051, 1.283, 0.724)
    sign(g, 21, 0.397, 0.938, -2.061, 0.406, 0.164)
    sign(g, 22, -0.417, 1.493, -2.062, 0.492, 0.172)
    local(kit, 1.043, 0, 0, -pi / 2, () => sign(g, 22, -0.213, 0.829, -0.009, 0.563, 0.236))
    deckBoards(kit)
  })
}

function pickup(kit: Kit, x: number, z: number) {
  const { g, mid, town, shade, sign } = kit
  town.rect(x, z, 2.19, 4.221, 2.059, 'van')
  shade.base(x, z, 2.193, 4.287, 1.878)
  const c = '8c4232'
  local(kit, x, 0, z, pi, () => {
    chassis(kit, c, 1)
    shellPanel(
      g,
      c,
      [
        [1.192, 1.019, -0.549, 1.265, 0.221],
        [1.274, 0.997, -0.551, 1.232, 0.189],
        [1.872, 0.914, -0.413, 0.836, 0.172],
        [1.941, 0.894, -0.395, 0.811, 0.196],
      ],
      enamel,
      true,
    )
    shellPanel(
      g,
      tone(ivory, 0.931),
      [
        [1.891, 0.921, -0.451, 0.891, 0.194],
        [1.924, 0.958, -0.467, 0.924, 0.207],
        [1.997, 0.899, -0.437, 0.906, 0.219],
        [2.034, 0.731, -0.354, 0.797, 0.224],
      ],
      iron,
      true,
    )
    pane(kit, 0, 1.613, -0.497, 1.524, 0.511, 0.073, 0.237, 1)
    local(kit, 0, 0, 1.036, pi, () => {
      pane(kit, 0, 1.596, -0.025, 1.585, 0.574, 0.093, 0.611)
      for (let s of pair) {
        mid.rod(ebony, [0.162 * s, 1.218, -0.289], [0.527 * s, 1.356, -0.187], 0.014, 0.016, 5)
        mid.rod(ebony, [0.137 * s, 1.307, -0.211], [0.699 * s, 1.415, -0.171], 0.016, 0.016, 5)
        mid.rod(steel, [0.931 * s, 1.408, 0.162], [1.117 * s, 1.478, 0.226], 0.023, 0.026, 7)
        mid.paint(iron, () => mid.plaque(steel, s * 1.121, 1.53, 0.237, 0.17, 0.138, 0.071, 0.032, 2))
      }
    })
    for (let s of pair) {
      local(kit, s * 0.973, 0, 0.226, (-s * pi) / 2, () =>
        pane(kit, 0, 1.567, -0.007, 1.176, 0.547, 0.096, 0.137, 2),
      )
      g.paint(enamel, () => g.box(c, s * 0.933, 1.283, -1.241, 0.106, 0.166, 1.462))
      mid.paint(iron, () => mid.box(nickel, s * 0.935, 1.376, -1.246, 0.112, 0.035, 1.479))
      for (let j of [-1, 0, 1]) mid.box(oxide, s * 0.938, 1.462, -1.264 + 0.609 * j, 0.054, 0.286, 0.054)
      mid.paint(iron, () => mid.box(steel, s * 0.939, 1.599, -1.248, 0.064, 0.043, 1.393))
    }
    g.paint(deck, () => g.box(teak, 0, 1.242, -1.221, 1.753, 0.059, 1.472))
    for (let j of [-1, 0, 1])
      plankBox(kit, j * 0.541, 1.271, -0.987, 0.507, 0.438, 0.644, j === 1 ? '997a51' : oak)
    g.paint(enamel, () => g.box(c, 0, 1.289, -1.951, 1.924, 0.159, 0.119))
    mid.paint(iron, () => {
      mid.plaque(steel, 0, 0.938, 2.034, 1.047, 0.424, 0.072, 0.077)
      for (let j = 0; j < 6; j++) mid.box('8f8873', 0, 0.786 + j * 0.059, 2.081, 0.991, 0.024, 0.044)
    })
    sign(g, 17, 0, 0.985, -2.059, 0.851, 0.293)
  })
}

function cantina(kit: Kit, x: number, z: number) {
  const { g, mid, town, shade, sign } = kit
  const c = 'a46a37'
  town.rect(x, z, 2.19, 4.221, 2.646, 'van')
  shade.base(x, z, 2.193, 4.287, 2.564)
  local(kit, x, 0, z, 0, () => {
    chassis(kit, c, 2)
    shellPanel(
      g,
      ivory,
      [
        [1.192, 1.019, 0.462, 2.019, 0.249],
        [1.271, 1.021, 0.469, 2.012, 0.253],
        [1.928, 0.94, 0.503, 1.869, 0.249],
        [2.091, 0.926, 0.522, 1.825, 0.271],
        [2.17, 0.816, 0.591, 1.723, 0.256],
      ],
      enamel,
      true,
    )
    cabFront(kit, c, 1.926)
    shellPanel(
      g,
      'a1977b',
      [
        [1.121, 1.028, -2.038, 0.711, 0.155],
        [1.231, 1.033, -2.022, 0.712, 0.149],
        [2.438, 1.017, -2.005, 0.713, 0.137],
        [2.566, 0.948, -1.967, 0.637, 0.213],
        [2.609, 0.766, -1.922, 0.587, 0.261],
      ],
      iron,
      true,
    )
    for (let s of pair) {
      local(kit, s * 1.005, 0, 1.26, (-s * pi) / 2, () =>
        pane(kit, 0, 1.611, -0.016, 0.827, 0.592, 0.082, 0.113, 2),
      )
      local(kit, s * 1.047, 0, -0.619, (-s * pi) / 2, () => {
        mid.paint(iron, () => {
          mid.box('665749', 0, 1.17, 0, 2.591, 0.041, 0.039)
          mid.box('82745e', 0, 2.461, 0, 2.618, 0.053, 0.041)
        })
        if (s > 0) {
          g.box('322b22', 0, 1.751, -0.013, 2.239, 0.981, 0.058)
          // Warm ceramic splashback, timber jambs and a shaded strip lamp.
          // The enclosed hatch uses vertex colours without a dynamic light.
          g.paint(enamel, () => {
            for (let row = 0; row < 6; row++) {
              const y = row < 3 ? 1.347 + row * 0.135 : 1.826 + (row - 3) * 0.137
              for (let col = 0; col < 9; col++) {
                const tint = row === 1 ? '4d8380' : 'd7a663'
                const gain = (row % 3 === 2 ? 0.78 : 0.95) + 0.071 * cos(row + col * 4.3)
                g.flat(tone(tint, gain), (col - 4) * 0.24, y, -0.048, 0.233, 0.128)
              }
            }
          })
          g.flat('251f1d', 0.661, 1.945, -0.054, 0.761, 0.377)
          g.paint(timber, () => {
            for (const side of pair) g.box(teak, side * 1.104, 1.743, -0.075, 0.061, 0.952, 0.136)
            g.box(oak, 0, 1.24, -0.119, 2.351, 0.079, 0.289)
            g.box(teak, 0, 1.722, -0.086, 2.176, 0.061, 0.159)
          })
          g.paint(iron, () => {
            g.box('76563f', 0, 2.249, -0.189, 2.382, 0.052, 0.435)
            g.box(nickel, 0, 1.231, -0.263, 2.344, 0.021, 0.014)
            g.box(steel, 0, 2.196, -0.202, 1.847, 0.059, 0.094)
            for (let k of pair)
              mid.rod(oxide, [k * 1.04, 1.958, -0.057], [k * 1.04, 2.247, -0.422], 0.018, 0.021, 7)
          })
          g.lit('ffd78c', 0, 2.186, -0.251, 1.783, 0.022)
          sign(g, 16, 0.661, 1.945, -0.062, 0.738, 0.354)
          bottles(mid, -0.461, 1.754, -0.123, 1.236, 6, 782)
          bottles(mid, 0.549, 1.284, -0.162, 0.689, 4, 581)
          sign(g, 3, -0.25, 0.871, -0.032, 1.448, 0.403)
        } else {
          g.paint(painted, () => g.plaque('6c3026', 0, 1.852, -0.021, 2.166, 0.874, 0.079, 0.095, 3))
          sign(g, 3, 0, 1.853, -0.071, 2.062, 0.576)
          sign(g, 21, 0.551, 0.757, -0.036, 0.433, 0.196)
        }
      })
    }
    g.paint(painted, () => g.plaque('6c3026', 0, 1.862, -2.031, 1.582, 0.696, 0.079, 0.093, 3))
    sign(g, 3, 0, 1.851, -2.083, 1.539, 0.469)
    for (let k = 0; k < 8; k++) mid.flat('594636', -0.542, 1.236 + k * 0.036, -2.046, 0.379, 0.014)
  })
}
export function vehicles(make: import('./fracture').Break) {
  make('van', (kit) => pickup(kit, 11.21, -5.2))
  make('van', (kit) => cantina(kit, -7.7, -13.9))
}
