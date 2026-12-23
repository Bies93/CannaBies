import { type P, pi, tau, sin, cos, add, tone, rng } from './geo'
import { type Kit, glow, reflect, pair, fabric } from './cityModel'
import { iron, painted, mix } from './cityCraft'

const dark = '383631',
  faded = '5a554c',
  steel = '726b60',
  rust = '6e4e3e'

function lamp(kit: Kit, pole: number, z: number) {
  const { g, mid, hi } = kit
  const reach = pole > 5 && pole < 7 ? -0.988 : pole < 0 && z === 11.45 ? 1.061 : 0
  const x = pole + reach
  const top = z === 11.45 ? 3.942 : 4.245
  // A spun, shallow metal shade atop a cast-iron column and frosted lenses.
  g.paint(iron, () => {
    g.lathe(
      '35332f',
      pole,
      0,
      z,
      [
        [0.207, 0.016],
        [0.209, 0.09],
        [0.187, 0.127],
        [0.155, 0.177],
        [0.139, 0.689],
        [0.149, 0.774],
        [0.158, 0.792],
        [0.151, 0.829],
        [0.123, 0.849],
        [0.097, 0.912],
        [0.079, 0.948],
        [0.071, 1.161],
        [0.049, top - (reach ? 0.837 : 0.699)],
      ],
      13,
    )
    if (reach) {
      g.cyl(dark, pole, top - 0.853, z, 0.087, 0.134, 0.078, 9)
      g.rod(dark, [pole, top - 0.852, z], [x, top - 0.852, z], 0.057, 0.042, 7)
      g.cyl(dark, x, top - 0.741, z, 0.053, 0.286, 0.061, 9)
      mid.rod(dark, [pole, top - 1.189, z], [pole + reach * 0.726, top - 0.852, z], 0.019, 0.024, 6)
    }
    g.lathe(
      '3e3a35',
      x,
      top,
      z,
      [
        [0.061, -0.751],
        [0.084, -0.693],
        [0.108, -0.659],
        [0.115, -0.568],
        [0.197, -0.541],
        [0.21, -0.477],
        [0.163, -0.452],
      ],
      12,
    )
    g.lathe(
      dark,
      x,
      top,
      z,
      [
        [0.207, -0.047],
        [0.278, -0.029],
        [0.301, 0.037],
        [0.298, 0.062],
        [0.118, 0.097],
        [0.001, 0.098],
      ],
      10,
    )
  })
  g.paint(glow, () =>
    g.lathe(
      'bcb098',
      x,
      top,
      z,
      [
        [0.168, -0.471],
        [0.169, -0.429],
        [0.229, -0.045],
        [0.229, -0.029],
      ],
      8,
    ),
  )
  for (let i = 0; i < 4; i++) {
    const a = i * pi * 0.5 + pi * 0.25
    const p = (r: number, h: number): P => [x + sin(a) * r, top + h, z + cos(a) * r]
    g.paint(iron, () => g.rod(dark, p(0.169, -0.465), p(0.239, -0.026), 0.011, 0.016, 5, false))
  }
  mid.paint(iron, () => {
    for (let [b, r] of [
      [0.102, 0.202],
      [0.729, 0.147],
      [0.811, 0.155],
      [1.046, 0.082],
      [top - 0.692, 0.088],
      [top - 0.555, 0.194],
      [top + 0.026, 0.303],
    ])
      mid.cyl('4b4338', b < 1.6 ? pole : x, b, z, r, 0.039, r, 13)
  })
  for (let j = 0; j < 7; j++) {
    const a = (tau * j) / 7
    hi.paint(iron, () =>
      hi.ball('796454', pole + 0.173 * cos(a), 0.136, z + 0.173 * sin(a), 0.017, 0.018, 0.017, 5, 4),
    )
  }
}

function pennants(kit: Kit, a: P, b: P, seed: number) {
  const { g, mid } = kit,
    Q = rng(seed)
  const lead = a[2] < 0 || b[2] < 0
  const span = Math.hypot(a[0] - b[0], a[2] - b[2])
  const n = Math.floor(span / (lead ? 0.527 : 0.413))
  const pt = (t: number) => add(mix(a, b, t), [0, -4 * t * (1 - t) * (lead ? 0.473 : 0.381), 0])
  const colors = ['994e39', '937042', '627571', 'ac925e', '75674e', '85423a', 'a18f77']
  g.paint(iron, () => {
    for (let i = 0; i < n; i++) g.rod('382e28', pt(i / n), pt((i + 1) / n), 0.012, 0.013, 5, false)
  })
  for (let i = 0; i < n; i++) {
    const c = colors[Math.floor(Q() * colors.length)]
    const l = pt((i + 0.071) / n),
      r = pt((i + 0.83) / n),
      m = pt((i + 0.442) / n)
    const tip = add(m, [(Q() - 0.5) * 0.064, -0.19 - 0.097 * Q(), 0.037 * Q()])
    const v: P = lead ? [1, 0.156, 0.087] : [0.176, 0.181, -1]
    const seam: P = add(m, [0.018, -0.029, 0.026])
    g.paint(fabric, () => {
      g.face(c, [l, seam, tip], v, [0, 0, 0.4, 0.06, 0.5, 0.677])
      g.face(tone(c, 0.852), [seam, r, tip], v, [0.4, 0.06, 1, 0, 0.5, 0.677])
    })
    mid.rod('584a37', l, r, 0.012, 0.013, 5, false)
  }
}

function metalBench(kit: Kit, x: number, z: number) {
  const { g, mid, hi } = kit
  g.paint(painted, () => {
    for (let i = 0; i < 4; i++) {
      const c = i % 2 ? '666457' : '736c56'
      g.box(c, x, 0.531, z - 0.252 + i * 0.143, 2.638, 0.064, 0.128)
      g.box(c, x, 0.671 + i * 0.134, z + 0.235 + 0.042 * i, 2.638, 0.119, 0.052)
    }
  })
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 1.081
    g.paint(iron, () => {
      g.rod(dark, [a, 0.039, z + 0.126], [a, 1.118, z + 0.392], 0.051, 0.045, 7)
      g.rod(dark, [a, 0.035, z - 0.213], [a, 0.463, z - 0.179], 0.047, 0.041, 7)
      g.box(faded, a, 0.451, z - 0.042, 0.092, 0.084, 0.625)
      g.box('4a453e', a, 0.037, z - 0.053, 0.138, 0.059, 0.536)
      mid.path(
        '534c42',
        [
          [a, 0.491, z - 0.179],
          [a, 0.72, z - 0.207],
          [a, 0.768, z - 0.154],
          [a, 0.773, z + 0.212],
          [a, 0.723, z + 0.264],
        ],
        0.029,
        6,
      )
      for (let k = 0; k < 4; k++)
        hi.plumb('3f382b', a, 0.647 + 0.134 * k, z + 0.192 + 0.042 * k, 0.012, 0.023, 0.013, 5)
    })
  }
}

function railing(kit: Kit) {
  const { g, mid, hi } = kit
  function post(x: number, z: number, dx: number, dz: number) {
    g.paint(iron, () => {
      g.box('58534c', x, 0.535, z, 0.113, 1.071, 0.11)
      g.box('564638', x, 1.064, z, 0.153, 0.083, 0.147)
      g.box('686258', x, 0.098, z, 0.194, 0.182, 0.197)
      mid.box(rust, x, 0.197, z, 0.142, 0.046, 0.128)
      if (!dx && !dz) return
      for (let y of [0.394, 0.741, 1.051]) {
        const t = y > 1 ? 0.047 : 0.033
        g.rod(y > 1 ? faded : '61584d', [x, y, z], [x + dx, y, z + dz], t, t, 7, false)
        hi.cyl('504a43', x, y, z, 0.083, 0.073, 0.082, 6)
      }
    })
  }
  for (let j = -10; j <= 10; j++) post(j * 2, 19.83, j < 10 ? 2 : 0, 0)
  for (let s of pair) for (let j = -9; j < 10; j++) post(s * 20, j * 2 - 0.169, 0, 2)
}

function viewingScope(kit: Kit, x: number, z: number) {
  const { g, mid, hi } = kit
  g.paint(iron, () => {
    g.lathe(
      '535654',
      x,
      0,
      z,
      [
        [0.272, 0.002],
        [0.269, 0.086],
        [0.181, 0.119],
        [0.143, 0.256],
        [0.096, 0.308],
        [0.092, 1.133],
        [0.117, 1.151],
        [0.117, 1.263],
      ],
      10,
    )
    g.ball('676b67', x, 1.364, z, 0.264, 0.216, 0.239, 11, 7)
    for (let s of pair) {
      g.plumb(dark, x + s * 0.109, 1.426, z - 0.231, 0.092, 0.228, 0.082, 9)
      g.plumb(steel, x + s * 0.111, 1.438, z + 0.209, 0.118, 0.237, 0.129, 11)
      mid.paint(reflect, () => mid.plumb('233638', x + s * 0.109, 1.426, z - 0.351, 0.071, 0.023, 0.071, 8))
    }
    g.plaque(dark, x, 1.064, z - 0.109, 0.163, 0.189, 0.059, 0.026)
    mid.flat('9d9071', x, 1.077, z - 0.141, 0.102, 0.056)
    hi.flat('232629', x, 1.078, z - 0.144, 0.069, 0.014)
  })
}

// The same play space is occupied by a public table and its two stools.
function table(kit: Kit, x: number, z: number) {
  const { g, mid, hi } = kit
  g.paint(20, () => {
    g.cyl('827c70', x, 0.432, z, 0.247, 0.86, 0.206, 10)
    g.cyl('817b70', x, 0.879, z, 0.793, 0.201, 0.792, 24)
  })
  g.paint(iron, () => {
    g.cyl('595954', x, 0.887, z, 0.801, 0.113, 0.801, 24)
    for (let s of pair) {
      const u = x + 1.166 * s
      g.cyl('635d51', u, 0.241, z, 0.096, 0.477, 0.086, 8)
      g.cyl(faded, u, 0.059, z, 0.209, 0.118, 0.189, 9)
      g.cyl('56574f', u, 0.519, z, 0.316, 0.113, 0.317, 15)
      mid.cyl('817665', u, 0.579, z, 0.299, 0.019, 0.296, 15)
    }
  })
  // Faded chequerboard cast into the stone table.
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const u = x + (i - 3.5) * 0.114,
        v = z + (j - 3.5) * 0.114,
        r = 0.057
      mid.face(
        (i + j) % 2 ? '504a41' : 'a5977f',
        [
          [u - r, 0.983, v - r],
          [u + r, 0.983, v - r],
          [u + r, 0.983, v + r],
          [u - r, 0.983, v + r],
        ],
        [0, 1, 0],
      )
      if ((i + j) % 2 && (j < 2 || j > 5))
        hi.cyl(j < 2 ? '3f3831' : '855038', u, 1.009, v, 0.041, 0.045, 0.041, 8)
    }
}

export function urbanPromenade(kit: Kit) {
  for (let side of pair) {
    for (let j of [-10.7, -0.83]) lamp(kit, side * 13.63, j)
    for (let j of [-15.4, 11.45]) lamp(kit, side * 4.61, j)
    const x = side < 0 ? -4.02 : 6.01
    lamp(kit, x, -0.28)
    pennants(kit, [x, 3.271, -0.28], [side * 4.61, 3.068, 11.45], 372 + side)
    metalBench(kit, side * 1.85, 17.8)
    viewingScope(kit, side * 7.644, 18.713)
  }
  pennants(kit, [-4.61, 3.068, 11.45], [4.61, 3.068, 11.45], 375)
  railing(kit)
  table(kit, -8.6, 15.32)
  table(kit, 9.11, 15.57)
}
