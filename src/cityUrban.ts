import { type P, pi, tone, rng } from './geo'
import { type Kit, timber, enamel, glow, reflect, pair, local } from './cityModel'
import { upright, iron, deck, oxide, plankWall, sconce, beam, stringLights } from './cityCraft'
import { board, bottles, palmPot, beachTowel, plankBox, sandwichBoard } from './cityDisplay'

const concrete = 20,
  ashWhite = 'c7bda9',
  soot = '433f38'
const glass = '2f3334'

function tubeLight(kit: Kit, x: number, y: number, z: number, w: number) {
  const { g, mid } = kit
  g.paint(iron, () => g.box('4a453c', x, y + 0.033, z, w + 0.112, 0.098, 0.183))
  g.paint(glow, () =>
    g.rod('ffd39a', [x - w * 0.5, y - 0.027, z - 0.069], [x + w * 0.5, y - 0.027, z - 0.069], 0.032, 0.032, 7),
  )
  for (let s of pair) {
    mid.paint(iron, () => mid.box(soot, x + s * w * 0.5, y - 0.011, z, 0.061, 0.116, 0.169))
  }
}

function louver(kit: Kit, x: number, y: number, z: number) {
  const { g, mid, hi } = kit
  g.paint(iron, () => {
    g.box('898075', x, y, z, 0.859, 0.523, 0.317)
    g.box(soot, x, y, z - 0.168, 0.746, 0.411, 0.036)
    mid.box('6d6053', x + 0.247, y, z - 0.189, 0.189, 0.429, 0.027)
  })
  for (let i = 0; i < 9; i++) {
    mid.flat('918577', x - 0.117, y + 0.159 - 0.04 * i, z - 0.198, 0.474, 0.013)
    hi.flat(soot, x + 0.249, y + 0.16 - 0.04 * i, z - 0.209, 0.139, 0.016)
  }
  for (let s of pair)
    hi.paint(iron, () => hi.box('57493f', x + 0.301 * s, y - 0.279, z + 0.017, 0.042, 0.041, 0.481))
  mid.paint(iron, () =>
    mid.path(
      '53483c',
      [
        [x + 0.281, y - 0.249, z],
        [x + 0.281, y - 0.433, z],
        [x + 0.391, y - 0.541, z + 0.124],
        [x + 0.391, y - 0.647, z + 0.153],
      ],
      0.018,
      5,
    ),
  )
}

function glassWindow(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  split = true,
  dark = false,
) {
  const { g, mid, hi } = kit
  g.paint(concrete, () => g.box('91867b', x, y, z, w + 0.093, h + 0.121, 0.081))
  g.paint(reflect, () => g.flat(dark ? '202328' : glass, x, y, z - 0.053, w, h))
  g.paint(iron, () => {
    for (let s of pair) {
      g.box('5c554c', x + s * (w * 0.5 - 0.029), y, z - 0.072, 0.057, h, 0.071)
      g.box('796c5d', x, y + s * (h * 0.5 - 0.019), z - 0.072, w, 0.043, 0.081)
      mid.box('baa895', x + s * (w * 0.5 - 0.057), y, z - 0.092, 0.016, h, 0.027)
    }
    g.box('a19180', x, y - h * 0.5 - 0.047, z - 0.063, w + 0.103, 0.058, 0.176)
    if (split) {
      g.box('4f4741', x, y, z - 0.067, 0.046, h - 0.064, 0.051)
      mid.box('7d7368', x, y + h * 0.308, z - 0.074, w, 0.048, 0.077)
    }
  })
  if (split)
    for (let j = 0; j < 4; j++) hi.flat('524b47', x, y + h * 0.391 - j * 0.029, z - 0.064, w - 0.081, 0.012)
}

function hotelDoor(kit: Kit, x: number, y: number, z: number, num: number) {
  const { g, mid, hi, sign } = kit
  const c = ['bc8d46', 'bd8b38', 'be8832', 'b48434', 'b99134'][num % 5]
  g.paint(concrete, () => {
    g.box('736659', x, y + 1.166, z, 0.996, 2.316, 0.121)
    g.box('8f8171', x, y + 2.35, z - 0.033, 1.091, 0.093, 0.198)
  })
  g.paint(enamel, () => g.box(c, x, y + 1.137, z - 0.077, 0.872, 2.238, 0.066))
  g.paint(iron, () => {
    for (let s of pair) g.box('716154', x + 0.484 * s, y + 1.164, z - 0.079, 0.081, 2.336, 0.068)
    g.box('5a5043', x, y + 0.023, z - 0.079, 0.989, 0.037, 0.253)
    mid.box('6c5533', x + 0.338, y + 1.058, z - 0.121, 0.057, 0.168, 0.026)
    mid.ball('a69366', x + 0.338, y + 1.031, z - 0.158, 0.042, 0.041, 0.047, 8, 5)
    mid.plumb(soot, x, y + 1.528, z - 0.127, 0.023, 0.039, 0.023, 7)
    hi.flat('8c622d', x, y + 0.512, z - 0.12, 0.841, 0.012)
    for (let h of [0.134, 1.103, 2.156]) hi.cyl('4c4131', x - 0.419, y + h, z - 0.111, 0.011, 0.113, 0.011, 5)
  })
  sign(g, 26 + num, x, y + 1.803, z - 0.132, 0.452, 0.422)
}

function drain(kit: Kit, x: number, y: number, z: number, h: number) {
  const { g, mid } = kit
  g.paint(iron, () => {
    g.cyl('6d6154', x, y + h * 0.5, z, 0.063, h, 0.061, 9)
    for (let b = 0.247; b < h; b += 1.233) {
      mid.cyl('4e4740', x, y + b, z, 0.072, 0.062, 0.074, 9)
      mid.box('675e50', x, y + b, z + 0.087, 0.171, 0.089, 0.073)
    }
  })
}

// Open breezeblocks. The eight fins in each tile leave deep, real apertures.
function screen(kit: Kit, left: number, right: number, y: number, z: number) {
  const { g, mid } = kit
  const n = Math.max(2, Math.round((right - left) / 0.472))
  const w = (right - left) / n,
    h = 0.454
  g.paint(concrete, () => {
    for (let r = 0; r <= 2; r++) g.box(ashWhite, (right + left) * 0.5, y + h * r, z, right - left, 0.061, 0.161)
    g.box('b4a896', (right + left) * 0.5, y + 0.976, z, right - left + 0.036, 0.096, 0.211)
    for (let i = 0; i <= n; i++) g.box('b7ad9e', left + w * i, y + h, z, 0.047, 0.929, 0.164)
  })
  for (let tile = 0; tile < n; tile++) {
    const x = left + (tile + 0.5) * w
    for (let row = 0; row < 2; row++) {
      const Y = y + h * (row + 0.5)
      for (let s of pair) {
        beam(
          g,
          ashWhite,
          [x - w * 0.455, Y - h * 0.452 * s, z],
          [x + w * 0.455, Y + h * 0.452 * s, z],
          0.046,
          0.137,
          concrete,
        )
      }
      mid.paint(concrete, () => {
        mid.box('c1b6a6', x, Y, z, 0.033, h - 0.044, 0.125)
        mid.box(ashWhite, x, Y, z, w - 0.051, 0.041, 0.129)
      })
    }
  }
}

function metalRail(kit: Kit, l: number, r: number, y: number, z: number) {
  const { g, mid } = kit
  const n = Math.ceil((r - l) / 0.179)
  g.paint(iron, () => {
    g.box('594f46', (r + l) * 0.5, y + 0.982, z, r - l, 0.063, 0.071)
    g.box('675d51', (r + l) * 0.5, y + 0.126, z, r - l, 0.042, 0.047)
    for (let x of [l, r]) g.box('58524b', x, y + 0.497, z, 0.051, 0.985, 0.053)
    for (let i = 1; i < n; i++) mid.box('655e54', l + ((r - l) * i) / n, y + 0.547, z, 0.024, 0.809, 0.027)
  })
}

// The shore-end fire escape doubles back into the recessed wing. The entire
// overhead run clears the common camera collision plane, including its stringers.
function stair(kit: Kit, x: number, y: number) {
  const { g, mid, hi } = kit
  const landing = 2.921,
    end = 7.216,
    top = -0.634,
    back = 1.957,
    W = 1.134
  function flight(a: P, b: P, n: number) {
    const h = (a[1] - b[1]) / n,
      step = (b[0] - a[0]) / n
    const pt = (i: number, side: number, H = 0): P => [a[0] + step * i, a[1] - h * i + H, a[2] + W * 0.5 * side]
    g.paint(iron, () => {
      for (let i = 0; i < n; i++) {
        const origin = pt(i, 0)
        const u = origin[0] + step * 0.5
        g.box('71695e', u, origin[1] - 0.042, a[2], step + 0.004, 0.079, W)
        mid.box('998977', u + step * 0.5 - 0.022, origin[1] - 0.023, a[2], 0.067, 0.046, W + 0.061)
        hi.box('46443d', u + 0.022, origin[1] + 0.002, a[2], 0.019, 0.008, W - 0.066)
      }
      for (let s of pair) {
        g.rod('554e44', pt(0, s, 0.011), pt(n, s, 0.011), 0.086, 0.092, 6)
        g.rod('493f37', pt(0, s, 1.015), pt(n, s, 1.015), 0.042, 0.039, 7)
        mid.rod('5b554d', pt(0, s, 0.179), pt(n, s, 0.179), 0.027, 0.023, 6)
        const m = Math.max(n, Math.ceil((n * step) / 0.177))
        for (let j = 0; j <= m; j++) {
          const radius = j % 5 === 0 ? 0.033 : 0.014
          const i = (j * n) / m
          g.rod('575048', pt(i, s), pt(i, s, 1.017), radius, radius, 5, false)
        }
      }
    })
  }
  flight([x, y, top], [end, landing, top], 6)
  flight([end + 1.092, landing, back], [10.413, 0, back], 13)
  // The intermediate landing is carried by a beam recessed in the side wall.
  g.paint(iron, () => {
    g.box('665f55', x - 0.628, y - 0.104, -0.219, 1.314, 0.204, 2.073)
    g.box('665f55', end + 0.572, landing - 0.071, 0.647, 1.177, 0.138, 3.713)
    g.box('554e44', end + 0.559, landing - 0.129, 1.002, 0.154, 0.078, 4.114)
    for (let a of [end + 0.113, end + 1.077]) g.box('584e41', a, 1.411, 2.414, 0.132, 2.823, 0.142)
  })
  metalRail(kit, x - 1.339, x, y, -1.198)
  metalRail(kit, end, end + 1.123, landing, -1.198)
  local(kit, end + 1.127, landing, 0, -pi * 0.5, () => metalRail(kit, -1.198, 1.369, 0, 0))
  local(kit, end, landing, 0, -pi * 0.5, () => metalRail(kit, -0.074, 2.454, 0, 0))
}

function trash(kit: Kit, x: number, z: number, S: number) {
  const { g, mid, hi, sign } = kit
  g.paint(iron, () => {
    g.slab('474a43', x, 0.493 * S, z, 0.713 * S, 0.891 * S, 0.588 * S, 0.063, 3, 0.764 * S, 0.619 * S)
    g.slab('313330', x, 0.936 * S, z, 0.821 * S, 0.103 * S, 0.664 * S, 0.042, 3)
    g.slab('4e514a', x, 1.012 * S, z, 0.779 * S, 0.116 * S, 0.633 * S, 0.062, 3, 0.617 * S, 0.501 * S)
    g.box('242923', x, 0.918 * S, z - 0.335 * S, 0.5 * S, 0.128 * S, 0.116 * S)
    for (let s of pair) {
      mid.plumb('252523', x + s * 0.248 * S, 0.093 * S, z + 0.18 * S, 0.091 * S, 0.143 * S, 0.091 * S, 8)
      hi.box('6a6750', x + s * 0.282 * S, 0.496 * S, z - 0.308 * S, 0.022 * S, 0.658 * S, 0.028 * S)
    }
  })
  sign(g, 25, x, 0.709 * S, z - 0.317 * S, 0.391 * S, 0.179 * S)
}

function neonPanel(kit: Kit, x: number, y: number, z: number) {
  const { g, mid, sign } = kit
  glassWindow(kit, x, y, z, 1.841, 1.639, false, true)
  g.flat('301827', x, y, z - 0.073, 1.652, 1.391)
  sign(g, 2, x, y, z - 0.116, 1.633, 1.334)
  g.paint(glow, () => {
    for (let s of pair) {
      g.box('f2539f', x, y + s * 0.667, z - 0.136, 1.57, 0.013, 0.012)
      g.box('d64084', x + s * 0.781, y, z - 0.136, 0.015, 1.321, 0.013)
    }
    const p = (u: number, v: number): P => [x + u, y + v, z - 0.146]
    const neon = 'ff4da6'
    mid.hoop(neon, x + 0.066, y + 0.372, z - 0.146, 0.066, 0.013, 9, true)
    mid.path(
      neon,
      [
        p(0.029, 0.309),
        p(-0.138, 0.118),
        p(-0.171, -0.034),
        p(0.049, 0.211),
        p(0.08, 0.106),
        p(-0.042, -0.059),
        p(-0.051, -0.32),
      ],
      0.013,
      5,
    )
    mid.path(
      neon,
      [
        p(0.102, 0.321),
        p(0.274, 0.121),
        p(0.233, 0.116),
        p(0.123, 0.229),
        p(0.184, 0.072),
        p(0.127, -0.022),
        p(0.181, -0.338),
      ],
      0.013,
      5,
    )
  })
}

export function urbanHotel(kit: Kit) {
  const { g, mid, hi, sign } = kit
  const w = 20.72,
    h = 6.779,
    y = 3.842,
    l = -10.364,
    r = 4.537
  const walls = 'aea292',
    eave = -1.173,
    front = 0.424
  // Set the end wing back to leave room for the open steel stair.
  g.paint(7, () => {
    g.box('8f8577', 0, h * 0.5, 4.797, w, h, 3.257)
    g.box(walls, (r + l) / 2, h * 0.5, 1.833, r - l, h, 2.786)
  })
  g.paint(concrete, () => {
    g.box('948b81', (r + l) / 2, 0.121, 0.377, r - l, 0.244, 0.191)
    g.box('9d9487', (r + l) / 2, 0.02, 0.192, r - l, 0.041, 1.107)
    g.box('a59c8d', (r + l) / 2, y - 0.121, 0.903, r - l + 0.107, 0.248, 4.059)
    g.box('958b7e', (r + l) / 2, h - 0.128, 0.947, r - l + 0.112, 0.243, 4.122)
    g.box('b2a898', (r + l) / 2, h, eave, r - l + 0.278, 0.197, 0.193)
    g.box('71695e', (r + l) / 2, h - 0.141, eave, r - l + 0.203, 0.053, 0.138)
    g.box('8f8678', 0, h, 4.689, w + 0.21, 0.133, 3.735)
    g.box('878177', (l + r) / 2, y - 0.607, eave, r - l + 0.034, 0.893, 0.213)
    g.box('b4ab99', (l + r) / 2, y - 1.024, eave, r - l + 0.089, 0.136, 0.261)
    g.box('b0a896', (l + r) / 2, y - 0.052, eave, r - l + 0.081, 0.121, 0.239)
  })
  g.paint(iron, () => {
    g.box('584e44', (l + r) / 2, h + 0.104, eave, r - l + 0.211, 0.051, 0.23)
    g.box('6d6055', (l + r) / 2, y - 1.086, eave, r - l + 0.108, 0.044, 0.269)
  })
  const pillars = [l, -7.41, -4.069, -0.833, 2.18, r]
  for (let j = 0; j < pillars.length; j++) {
    const x = pillars[j]
    g.paint(concrete, () => g.box('aba193', x, y + (h - y) * 0.5, -0.979, 0.137, h - y, 0.214))
    if (j === pillars.length - 1) break
    const to = pillars[j + 1]
    if (j === 3 || j === 4) {
      screen(kit, x, to - 0.947, y + 0.017, -1.066)
      metalRail(kit, to - 0.947, to, y + 0.013, -1.066)
    } else if (j === 2) {
      screen(kit, x, to - 0.926, y + 0.017, -1.066)
      metalRail(kit, to - 0.925, to, y + 0.013, -1.066)
    } else screen(kit, x, to, y + 0.017, -1.066)
  }
  // Painted sheet sign flush against the slab, with worn steel framing.
  g.paint(iron, () => {
    g.box('547979', -0.01, 3.309, -1.314, 8.243, 1.048, 0.107)
    for (let s of pair) {
      g.box('88847c', -0.011, 3.31 + s * 0.519, -1.378, 8.315, 0.047, 0.061)
      g.box('807764', -0.006 + s * 4.116, 3.31, -1.379, 0.047, 1.067, 0.063)
    }
  })
  sign(g, 0, -0.013, 3.311, -1.381, 8.069, 1.019)
  for (let x of [-4.02, -1.391, 1.314, 4.017])
    for (let b of [2.876, 3.709]) mid.plumb(oxide, x, b, -1.377, 0.028, 0.052, 0.026, 7)
  for (let floor = 0; floor < 2; floor++) {
    const Y = floor ? y : 0.031
    for (let j = 0; j < 4; j++) {
      const a = -9.678 + j * 3.646
      if (!floor && j === 2) continue
      if (!floor && j === 1) {
        hotelDoor(kit, -7.211, Y, front, j)
        continue
      }
      hotelDoor(kit, a, Y, front, j + floor * 4)
      glassWindow(kit, a + 1.689, Y + 1.484, front, 1.312, 1.396)
      if (j % 2 === 0) louver(kit, a + 0.816, Y + 2.172, front - 0.169)
    }
    for (let j = 0; j < 5; j++) {
      const x = -9.216 + j * 2.881
      sign(g, 7 + ((j + floor) % 3), x, Y + 1.271, front - 0.014, 2.796, 2.457)
    }
    tubeLight(kit, -7.726, Y + (floor ? 2.576 : 2.661), -0.382, 1.352)
    tubeLight(kit, -2.628, Y + (floor ? 2.593 : 2.631), -0.504, 1.341)
    tubeLight(kit, 1.832, Y + (floor ? 2.611 : 2.663), -0.557, 1.331)
  }
  neonPanel(kit, -3.897, 1.399, front)
  hotelDoor(kit, -0.74, 0.033, front, 6)
  glassWindow(kit, -6.117, 1.392, front, 0.858, 1.181)
  sign(g, 3, -2.313, 1.109, front - 0.029, 1.346, 1.791)
  sign(g, 4, 0.292, 1.413, front - 0.028, 0.921, 1.614)
  sign(g, 5, 3.939, 0.927, front - 0.028, 0.968, 1.627)
  sign(g, 6, -6.024, 0.458, front - 0.028, 1.552, 0.607)
  sign(g, 10, -8.728, 1.379, front - 0.056, 1.061, 1.362)
  sign(g, 10, 3.775, 1.688, front - 0.021, 0.837, 1.167)
  for (let x of [r - 0.108, -5.56, -8.777]) drain(kit, x, 0.013, 0.297, 3.59)
  beachTowel(kit, 1.78, y + 1.021, -1.067, 0.502, 0.903, '78463d')
  beachTowel(kit, 0.966, y + 1.058, -1.074, 0.566, 0.993, '4b5a68')
  // Exposed ducts above the wing, street bins and two service hatches.
  for (let x of [-7.36, 1.361, 6.097]) {
    mid.paint(iron, () => {
      mid.box('7e7b6f', x, h + 0.381, 4.831, 1.309, 0.716, 1.267)
      mid.box('3d403b', x, h + 0.371, 4.159, 0.933, 0.474, 0.086)
      for (let i = 0; i < 5; i++) hi.box('696657', x, h + 0.188 + 0.089 * i, 4.108, 0.899, 0.034, 0.036)
    })
  }
  for (let x of [5.742, 8.983]) {
    hotelDoor(kit, x, 0.025, 3.149, x < 7 ? 5 : 6)
    glassWindow(kit, x + 0.911, 1.779, 3.149, 0.764, 0.957)
    glassWindow(kit, x + 0.261, 5.166, 3.149, 1.538, 1.424)
  }
  sign(g, 5, 7.931, 1.941, 3.133, 2.077, 1.319)
  tubeLight(kit, 7.863, 3.495, 3.072, 1.292)
  drain(kit, 6.991, 0.044, 3.021, h - 0.089)
  stair(kit, 4.993, y)
  trash(kit, -4.731, -0.426, 0.717)
  trash(kit, 0.277, 0.161, 1.087)
  trash(kit, 5.619, 0.691, 1.164)
  plankBox(kit, -9.991, 0.044, -0.277, 0.721, 0.594, 0.681)
}
// Galvanised roofing with rolled ridges, weathered valleys and a folded lip.
function corrugated(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  rise: number,
  seed: number,
) {
  const { g, mid, hi } = kit,
    Q = rng(seed)
  const n = Math.max(2, Math.round(w / 0.134))
  const p = (u: number, v: number, t = 0): P => [x + (u / n - 0.5) * w, y + v * rise + t, z + v * d]
  const hues = ['827264', '86796b', '8e8272', '948778', '7e7469', '9f8c7c']
  g.paint(iron, () => {
    for (let i = 0; i < n; i++) {
      const c = hues[Math.floor(i / 7) % hues.length],
        base = tone(c, 0.874 + 0.166 * Q()),
        k = i + 0.518
      const j = -(0.006 + 0.012 * Q()) / d
      g.face(base, [p(i, j), p(k, j, 0.037), p(k, 1, 0.037), p(i, 1)], [-0.418, 1, -rise / d])
      g.face(
        tone(base, 0.887),
        [p(k, j, 0.037), p(i + 1, j), p(i + 1, 1), p(k, 1, 0.037)],
        [0.418, 1, -rise / d],
      )
      mid.face(
        '6a5747',
        [p(i, j), p(k, j, 0.037), p(i + 1, j), p(i + 1, j, -0.011), p(k, j, 0.023), p(i, j, -0.011)],
        [0, 0.126, -1],
      )
      if (i % 3 === 0) hi.ball(oxide, ...p(k, 0.165, 0.041), 0.016, 0.009, 0.017, 5, 3)
      if (i % 7 === 0) {
        const t = 0.093 + 0.271 * Q()
        hi.face('734734', [p(k - 0.176, 0, 0.03), p(k + 0.157, 0, 0.032), p(k, t, 0.041)], [0, 1, -rise / d])
      }
    }
    g.box('544a41', x, y - 0.061, z + 0.111, w - 0.064, 0.107, 0.079)
  })
}

function boardWall(kit: Kit, x: number, y: number, z: number, w: number, h: number, seed: number) {
  const { g, mid, hi } = kit,
    Q = rng(seed),
    n = Math.ceil(w / 0.297)
  const shades = ['535a5a', '6a6761', '626564', '5c6060', '504f4a', '74685c']
  g.paint(upright, () => {
    g.flat('353330', x, y, z + 0.031, w, h)
    for (let i = 0; i < n; i++) {
      const col = shades[Math.floor(Q() * shades.length)],
        X = x + ((i + 0.5) / n - 0.5) * w,
        D = z + 0.022 * Q()
      const v = (w / n) * 0.5 - 0.004
      g.face(
        tone(col, 0.963 + 0.112 * Q()),
        [
          [X - v, y - h / 2, D],
          [X + v, y - h / 2, D + 0.009],
          [X + v, y + h / 2, D + 0.009],
          [X - v, y + h / 2, D],
        ],
        [0.053, 0, -1],
      )
      mid.face(
        '453c35',
        [
          [X - v, y - h / 2, D],
          [X - v - 0.007, y - h / 2, z + 0.033],
          [X - v - 0.007, y + h / 2, z + 0.033],
          [X - v, y + h / 2, D],
        ],
        [-1, 0.041, -0.131],
      )
      if (i % 2 === 0)
        for (let s of pair) hi.plumb(oxide, X, y + s * (h / 2 - 0.103), D - 0.011, 0.016, 0.029, 0.014, 5)
    }
  })
}

function barrel(kit: Kit, x: number, z: number, S: number) {
  const { g, mid, hi, sign } = kit
  g.paint(iron, () => {
    g.lathe(
      '958879',
      x,
      0,
      z,
      [
        [0.267, 0.012],
        [0.287, 0.033],
        [0.286, 0.139],
        [0.273, 0.191],
        [0.274, 0.621],
        [0.28, 0.852],
        [0.293, 0.913],
        [0.289, 0.943],
        [0.273, 0.944],
        [0.269, 0.911],
        [0.007, 0.905],
      ].map(([r, v]) => [r * S, v * S]),
      17,
    )
    for (let y of [0.041, 0.341, 0.647, 0.894])
      mid.cyl('665a4e', x, y * S, z, 0.293 * S, 0.031 * S, 0.296 * S, 15)
    hi.cyl('705f4b', x + 0.161 * S, 0.916 * S, z, 0.047 * S, 0.026 * S, 0.052 * S, 8)
  })
  sign(g, 25, x, 0.507 * S, z - 0.289 * S, 0.286 * S, 0.119 * S)
}

function pubWindow(kit: Kit, x: number, w: number, seed: number) {
  const { g, mid, hi, sign } = kit
  // Open counter with a deep recess, bottle racks and rolled-up shutters.
  plankWall(g, x, 1.364, 2.031, w, 2.713, '3b2b22', 13)
  g.paint(timber, () => {
    g.box('584738', x, 0.479, 0.586, w, 0.931, 0.976)
    g.box('856446', x, 1.036, 0.349, w + 0.137, 0.117, 1.001)
    g.box('73563e', x, 2.537, 0.231, w + 0.112, 0.157, 0.737)
    for (let i = 0; i < 5; i++) mid.box('644c38', x, 0.144 + 0.17 * i, 0.078, w - 0.067, 0.152, 0.093)
    g.box('6c553f', x, 1.021, -0.231, w + 0.021, 0.072, 0.126)
  })
  g.paint(upright, () => {
    for (let s of pair) {
      g.box('4c3f32', x + s * w * 0.5, 1.361, 1.002, 0.142, 2.731, 2.098)
      g.box('73604b', x + s * w * 0.5, 1.386, 0.021, 0.141, 2.773, 0.157)
    }
  })
  if (seed === 4) {
    glassWindow(kit, x - 0.087, 1.782, 0.414, w - 0.285, 1.261, true, true)
    sign(g, 10, x + 0.422, 1.607, 0.301, 0.636, 0.924)
  } else {
    for (let i = 0; i < 3; i++) {
      const y = 1.071 + 0.452 * i
      g.paint(timber, () => g.box('705641', x, y, 1.334, w, 0.056, 0.572))
      bottles(mid, x, y + 0.027, 1.137, w * 0.761, 7, seed * 71 + i)
    }
    g.paint(iron, () => {
      g.box('544439', x + 0.569, 1.782, 0.518, 0.488, 0.702, 0.037)
      for (let s of pair)
        mid.rod(
          '554b3d',
          [x + 0.569 + s * 0.174, 2.127, 0.518],
          [x + 0.569 + s * 0.174, 2.511, 0.491],
          0.009,
          0.008,
          5,
          false,
        )
    })
    sign(g, 11, x + 0.569, 1.782, 0.491, 0.638, 0.886)
    bottles(mid, x - 0.502, 1.105, 0.273, 0.568, 4, 711)
    g.paint(iron, () => g.box('6d6053', x + 0.314, 1.26, 0.361, 0.343, 0.315, 0.377))
    mid.box('3d3228', x + 0.314, 1.314, 0.17, 0.248, 0.076, 0.031)
    hi.flat('a4b778', x + 0.314, 1.314, 0.149, 0.174, 0.046)
  }
  for (let s of pair) {
    const u = x + s * w * 0.268
    mid.paint(iron, () => {
      mid.cyl('554939', u, 0.283, -0.126, 0.034, 0.539, 0.041, 8)
      mid.cyl('625546', u, 0.071, -0.126, 0.161, 0.058, 0.103, 9)
    })
    g.paint(timber, () => g.cyl('705842', u, 0.562, -0.126, 0.206, 0.081, 0.207, 11))
  }
}

export function urbanTide(kit: Kit) {
  const { g, mid, hi, sign } = kit
  const w = 20.72,
    h = 5.093
  const x = -3.982,
    L = -10.371,
    R = 2.407
  g.paint(upright, () => {
    g.box('443d37', 0, h * 0.5, 4.369, w, h, 4.217)
    g.box('5c5448', x, 4.105, 0.742, R - L, 1.952, 3.481)
    g.box('49433e', -8.937, 1.543, 2.407, 2.798, 3.147, 2.074)
    g.box('645446', 6.339, 1.732, 1.293, 8.013, 3.437, 2.353)
  })
  g.paint(deck, () => g.box('655648', 0, 0.031, 1.071, w, 0.063, 2.735))
  boardWall(kit, x, 4.043, -1.041, R - L + 0.021, 2.061, 194)
  boardWall(kit, -8.959, 1.664, 1.312, 2.856, 3.289, 365)
  boardWall(kit, 6.275, 1.874, 0.106, 8.197, 3.662, 267)
  boardWall(kit, 1.193, 1.392, 0.408, 2.368, 2.751, 529)
  boardWall(kit, -7.134, 1.448, 1.312, 1.153, 2.893, 861)
  for (let s of pair)
    local(kit, s * (w * 0.5 - 0.028), 0, 3.892, -s * pi * 0.5, () =>
      boardWall(kit, 0, 1.723, -0.064, 5.139, 3.457, s * 61 + 91),
    )
  g.paint(timber, () => {
    g.box('493d31', x, h - 0.073, -1.103, R - L + 0.341, 0.181, 0.151)
    g.box('67513e', x, 2.779, -0.106, R - L + 0.151, 0.149, 0.196)
    g.box('453b30', 6.112, 3.613, 0.061, 7.931, 0.148, 0.176)
  })
  corrugated(kit, x, 5.111, -1.293, R - L + 0.482, 7.939, 0.39, 711)

  corrugated(kit, 6.461, 3.754, -0.378, 8.174, 7.17, 0.73, 789)
  corrugated(kit, x, 2.692, -1.691, R - L + 0.212, 1.675, 0.441, 733)
  corrugated(kit, 6.338, 2.939, -1.093, 8.19, 1.329, 0.485, 128)

  // A dark hand-lettered band on the shed wall, clear of the rusting canopy.
  const boardX = -4.295
  g.paint(upright, () => g.box('2d3539', boardX, 3.929, -1.118, 8.807, 1.45, 0.144))
  for (let i = 0; i < 24; i++) mid.flat('262b2c', boardX + (i - 11.5) * 0.359, 3.924, -1.197, 0.012, 1.412)
  sign(g, 1, boardX, 3.932, -1.211, 8.653, 1.371)
  sign(g, 8, -9.641, 3.831, -1.102, 1.327, 1.343)
  sign(g, 9, 0.892, 4.811, -1.101, 2.245, 0.292)
  local(kit, 0, 0, 1.327, 0, () => pubWindow(kit, -5.624, 2.058, 4))
  boardWall(kit, -3.828, 1.298, 0.229, 1.449, 2.592, 16)
  g.paint(upright, () => g.box('504439', -4.562, 1.296, 0.804, 0.111, 2.583, 1.263))
  glassWindow(kit, -3.827, 1.603, 0.203, 1.121, 1.228, true, true)
  plankBox(kit, -3.827, 0.059, 0.289, 1.249, 0.761, 0.574, '71563f', 4)
  bottles(mid, -3.827, 0.824, 0.211, 1.041, 6, 809)
  pubWindow(kit, -1.572, 2.792, 7)
  for (let k of [-7.419, -4.532, -3.02, -0.133, 2.325, 4.612, 7.832, 10.298]) {
    const y = k > 2.42 ? 2.871 : 2.688,
      base = k < -4.54 ? 1.225 : -0.076
    g.paint(upright, () => g.box('58483a', k, y * 0.5, base, 0.115, y, 0.127))
    mid.paint(iron, () =>
      mid.rod(
        '554235',
        [k, y - 0.846, base - 0.051],
        [k, k > 2.42 ? 2.906 : 2.66, k > 2.42 ? -0.989 : -1.577],
        0.031,
        0.037,
        5,
        false,
      ),
    )
    if (k === -4.532 || k === -0.133 || k === 2.325 || k === 7.832) sconce(kit, k, y - 0.46, -0.119, 0.678)
  }
  stringLights(kit, [-5.776, 2.607, -0.889], [-0.171, 2.613, -0.889], 0.204, 12)
  glassWindow(kit, 4.868, 1.477, 0.067, 1.572, 1.509, true)
  glassWindow(kit, 8.877, 1.581, 0.069, 1.281, 1.323, true)
  glassWindow(kit, -9.112, 1.392, 1.239, 1.417, 1.283, true)
  for (let k of [0.652, 6.499]) {
    const z = k < 1 ? 0.326 : 0.026
    g.paint(upright, () => g.box('352d27', k, 1.191, z, 1.144, 2.343, 0.164))
    g.paint(reflect, () => g.flat('171b1c', k, 1.183, z - 0.097, 0.943, 2.218))
    mid.paint(iron, () => mid.box('95836a', k + 0.401, 1.093, z - 0.136, 0.041, 0.417, 0.044))
    g.paint(iron, () => g.box('604337', k, 1.874, z - 0.116, 0.556, 0.142, 0.024))
    sign(g, 13, k, 1.874, z - 0.139, 0.514, 0.121)
    for (let s of pair) hi.plumb('89806a', k + s * 0.254, 1.874, z - 0.132, 0.009, 0.021, 0.009, 5)
  }
  sign(g, 4, 3.113, 1.476, 0.052, 0.748, 1.21)
  sign(g, 10, -7.183, 1.481, 1.296, 0.591, 0.924)
  sign(g, 10, 7.443, 1.582, 0.031, 0.559, 0.946)
  sign(g, 8, 9.965, 1.479, 0.077, 0.702, 2.442)
  sign(g, 6, 5.541, 0.483, 0.051, 1.298, 0.71)
  // The collision circles are the same six display positions as in the wood shop.
  barrel(kit, 1.279, -0.352, 1.021)
  board(kit, 1.867, 0.05, -0.257, 2.719, '944235', 'cdaf89', 0.082, false)
  sandwichBoard(kit, 2.579, -0.366, 0.111, 12)
  board(kit, 3.547, 0.062, -0.378, 2.407, 'd6bea0', '9b5b39', 0.074, true)
  board(kit, -6.292, 0.056, -0.321, 2.444, 'b37a42', '355453', 0.083, true)
  board(kit, -6.791, 0.059, -0.279, 2.221, '415d62', 'efe8c9', 0.086, false)
  barrel(kit, -7.278, -0.216, 0.974)
  palmPot(kit, -8.054, 0.031, 0.541, 1.153)
  palmPot(kit, 9.296, 0.029, -0.38, 1.079)
}
