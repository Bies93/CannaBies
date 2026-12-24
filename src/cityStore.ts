import { pi, tone, rng } from './geo'
import { type Kit, local, timber, glow, pair, fixture, roofHit } from './cityModel'
import {
  upright,
  iron,
  linen,
  deck,
  roughStone,
  teak,
  oak,
  ash,
  oxide,
  pine,
  brass,
  rope,
  beam,
  benchSeat,
  plankWall,
  windowFrame,
  door,
  sconce,
  signboard,
  stringLights,
} from './cityCraft'
import { palmPot, board, plankBox, hammock, beachTowel, bottles, shirt, sandwichBoard } from './cityDisplay'
import { hipRoof, gabledRoof, thatching } from './cityRoofs'

function rail(kit: Kit, x: number, y: number, z: number, w: number, h: number, light = false) {
  const { g, mid } = kit,
    n = Math.round(w / 0.207)
  g.paint(timber, () => {
    g.box(light ? ash : oak, x, y + h, z, w, 0.071, 0.122)
    g.box(teak, x, y + 0.089, z, w, 0.092, 0.084)
  })
  g.paint(upright, () => {
    for (let j = 1; j < n; j++) {
      const X = x + (j / n - 0.5) * w
      const post = j % 4 === 0
      g.box(
        post ? oak : light ? '906e50' : teak,
        X,
        y + h * 0.54,
        z,
        post ? 0.069 : 0.043,
        h - 0.081,
        post ? 0.082 : 0.057,
      )
      if (post) mid.paint(timber, () => mid.box(ash, X, y + h * 0.8, z, 0.084, 0.038, 0.094))
    }
  })
}

function column(kit: Kit, x: number, z: number, y: number, h: number, size = 0.186, braces = true) {
  const { g, mid, hi } = kit
  g.paint(upright, () => g.box(oak, x, y + h * 0.5, z, size, h, size))
  g.paint(timber, () => {
    g.box(teak, x, y + 0.115, z, size + 0.045, 0.226, size + 0.047)
    g.box(teak, x, y + h - 0.109, z, size + 0.051, 0.207, size + 0.058)
  })
  function postBand(offset: number, height: number, color: string) {
    mid.box(color, x, y + offset, z, size + 0.067, height, size + 0.072)
  }
  // A stone shoe keeps the ground-floor timbers out of the surf.
  if (y < 0.1) {
    g.paint(roughStone, () => g.box('6a5949', x, y + 0.048, z, size + 0.104, 0.13, size + 0.104))
    mid.paint(iron, () => postBand(0.134, 0.036, '47382f'))
  }
  mid.paint(timber, () => {
    postBand(0.226, 0.034, oak)
    postBand(h - 0.209, 0.043, 'ad8661')
  })
  if (braces)
    for (let s of pair) beam(mid, oak, [x, y + h - 0.731, z], [x + 0.619 * s, y + h - 0.072, z], 0.086, 0.096)
  hi.paint(iron, () => {
    for (let b of [0.169, h - 0.592, h - 0.193])
      hi.plumb(oxide, x, y + b, z - size * 0.5 - 0.026, 0.023, 0.032, 0.019, 6)
  })
}

// Broad brass shades break up the sign skyline. The warm underside is
// emissive geometry in the same facade batch, even in the reflection pass.
function litSign(
  kit: Kit,
  cell: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: string,
  boards: number,
) {
  const { g, mid } = kit
  signboard(kit, cell, x, y, z, w, h, color, boards)
  const top = y + h / 2
  for (const p of [-0.367, 0, 0.367]) {
    const u = x + w * p
    g.paint(iron, () => {
      g.rod(oxide, [u, top + 0.031, z], [u, top + 0.237, z - 0.129], 0.031, 0.023, 6, false)
      g.rod(oxide, [u, top + 0.237, z - 0.129], [u, top + 0.232, z - 0.393], 0.023, 0.022, 6, false)
      g.cyl('4e4031', u, top + 0.175, z - 0.393, 0.167, 0.134, 0.054, 10)
    })
    mid.paint(iron, () => mid.cyl(brass, u, top + 0.109, z - 0.393, 0.173, 0.024, 0.173, 10))
    g.paint(glow, () => g.cyl('ffc579', u, top + 0.09, z - 0.393, 0.129, 0.042, 0.152, 10))
  }
}

export function motel(kit: Kit) {
  const { g, mid, hi } = kit
  const bays = [-10.351, -7.433, -4.413, -1.426, 1.548, 4.514, 7.471, 10.368]
  const ground = [-10.351, -7.433, -4.413, -2.374, 0.489, 4.514, 7.471, 10.368]
  const w = 20.72,
    upper = 3.42,
    fascia = -1.108,
    top = 6.201
  // The ground floor is recessed behind an open, continuous veranda.
  g.paint(upright, () => g.box(tone(teak, 0.589), 0, top * 0.5, 3.994, w, top, 4.754))
  g.paint(deck, () => {
    g.box('80654b', 0, 0.024, 0.729, w, 0.071, 2.273)
    g.box(teak, 0, upper - 0.082, 0.291, w, 0.167, 2.723)
    g.box(teak, 0, top - 0.051, 1.753, w + 0.18, 0.121, 6.011)
  })
  g.paint(roughStone, () => g.box('7e705b', 0, 0.201, 1.437, w, 0.411, 0.321))
  plankWall(g, 0, top * 0.5, 1.352, w, top, '8f6648', 26)
  g.paint(timber, () => {
    g.box(teak, 0, upper - 0.133, fascia + 0.037, w + 0.096, 0.311, 0.209)
    g.box(oak, 0, upper + 0.021, fascia + 0.026, w, 0.042, 0.193)
    g.box(teak, 0, top - 0.15, fascia + 0.085, w + 0.131, 0.214, 0.217)
  })
  roofHit(kit, 0, -0.619, w, 1.462, 2.743)
  for (let j = 0; j < bays.length; j++) {
    const a = bays[j],
      inside = j > 0 && j < bays.length - 1
    const postDepth = j >= 6 ? 1.126 : -0.068
    const lower = ground[j]
    column(kit, lower, postDepth, 0.042, upper - 0.166, 0.197, inside)
    column(kit, a, fascia + 0.181, upper, top - upper - 0.153, 0.147, false)
    g.paint(timber, () => g.box(oak, lower, upper - 0.251, 0.043, 0.201, 0.226, 2.427))
    if (j < 6)
      mid.paint(upright, () =>
        mid.rod(teak, [lower, upper - 0.905, -0.062], [lower, upper - 0.289, -0.981], 0.087, 0.085, 6, false),
      )
    if (j % 2 !== 0 || j === 4) sconce(kit, lower, 2.314, postDepth - 0.115, 0.921)
    if (j === bays.length - 1) break
    const b = bays[j + 1],
      m = (a + b) / 2
    rail(kit, m, upper, fascia + 0.171, b - a, 1.091, j % 3 === 0)
    if (j === 1 || j === 4)
      rail(kit, (ground[j + 1] + lower) * 0.5, 0.052, -0.015, ground[j + 1] - lower, 0.725)
    // Window proportions, lamps, doors and individual enamel room numbers.
    for (let floor = 0; floor < 2; floor++) {
      const y = floor ? upper + 0.036 : 0.057,
        flip = (j + floor) % 3 === 1 || (!floor && j === 2)
      const l = m + (flip ? 0.792 : -0.792),
        r = m + (flip ? -0.563 : 0.563)
      const col = [pine, '4c645b', '566453', '7b5b39'][((j + 1) * 3 + floor) % 4]
      door(kit, l, y, 1.277, 0.863, floor ? 2.151 : 2.305, col, j === 3 || j === 6, 28 + ((j + floor * 2) % 8))
      windowFrame(kit, r, y + 1.315, 1.287, 1.142, 1.398, col, (j + floor * 2) % 6 === 1, true)
      if ((j + floor) % 3 !== 1) sconce(kit, l + (flip ? -0.547 : 0.564), y + 2.271, 1.152, 0.811)
      if ((j + floor) % 3 === 1) {
        // Interior blinds, drawn partway shut.
        for (let k = 0; k < 4; k++)
          hi.paint(timber, () => hi.box('63513a', r, y + 1.887 - 0.086 * k, 1.143, 1.025, 0.058, 0.021))
      }
    }
    if (j === 1 || j === 3 || j === 6)
      stringLights(kit, [a, top - 0.267, -0.981], [b, top - 0.267, -0.981], 0.155, 6)
  }
  litSign(kit, 0, 0.136, 3.324, fascia - 0.209, 10.186, 1.123, '395859', 5)
  for (let x of [-4.713, -1.307, 1.455, 4.854]) {
    mid.paint(iron, () => mid.box(oxide, x, 3.508, fascia - 0.093, 0.116, 1.307, 0.207))
  }
  beachTowel(kit, -1.893, upper + 1.153, fascia + 0.164, 0.772, 1.034, 'd56d65')
  beachTowel(kit, -0.919, upper + 1.153, fascia + 0.164, 0.594, 0.912, '57889b')
  beachTowel(kit, 5.384, upper + 1.153, fascia + 0.164, 0.844, 1.629, 'ca5c53')
  hammock(kit, (ground[3] + ground[4]) * 0.5, -0.068, ground[4] - ground[3])
  benchSeat(kit, -3.382, 0.069, 1.716, 0.052)
  // Wooden cleats and ropes anchor the two ends of the hammock.
  for (let x of [ground[3], ground[4]]) rope(mid, x, 2.043, -0.068, 0.14, 3, 0.019)
  palmPot(kit, -4.731, 0.041, -0.426, 1.399)
  fixture(kit, -4.731, -0.426, 0.466, 1.439)
  palmPot(kit, 5.619, 0.041, 0.691, 1.111)
  fixture(kit, 5.619, 0.691, 0.399, 1.372)
  plankBox(kit, -9.991, 0.044, -0.277, 0.711, 0.584, 0.672)
  fixture(kit, -9.991, -0.277, 0.418, 0.631, 'crate')
  // Weatherboard return wall at the shore end.
  for (let s of pair)
    local(kit, s * (w * 0.5 - 0.031), 0, 3.992, -s * pi * 0.5, () => {
      plankWall(g, 0, top * 0.5, -0.076, 4.719, top, '815c42', 25)
      for (let y of [1.32, 4.717]) windowFrame(kit, 0, y, -0.132, 1.316, 1.481, pine, false)
    })
  hipRoof(kit, 0, top, -1.434, w + 1.074, 8.376, 2.638, 99)
}

function stalls(kit: Kit, x: number, y: number, z: number, w: number, seed: number) {
  const { g, mid, hi } = kit
  const r = rng(seed)
  plankWall(g, x, y + 1.267, z + 0.236, w, 2.473, tone(teak, 0.561), 11)
  g.paint(upright, () => {
    for (let s of pair) g.box(oak, x + s * (w * 0.5 - 0.044), y + 1.254, z, 0.109, 2.451, 0.541)
  })
  g.paint(timber, () => {
    for (let j = 0; j <= 4; j++) g.box(ash, x, y + 0.247 + j * 0.507, z, w, 0.064, 0.587)
  })
  for (let j = 1; j <= 3; j++) {
    const b = y + 0.281 + j * 0.507
    if ((j + seed) % 2 === 0) bottles(mid, x, b, z - 0.143, w * 0.821, 7, seed + j)
    else {
      for (let i = 0; i < 5; i++) {
        let a = x + w * (i - 2) * 0.173
        for (let k = 0; k < 3; k++) {
          const c = ['825139', '59645a', '263a40', 'a27842', 'c6b895', '874635'][Math.floor(r() * 6)]
          mid.paint(linen, () =>
            mid.slab(c, a, b + 0.039 + k * 0.072, z - 0.043, w * 0.136, 0.071, 0.407, 0.053, 2),
          )
        }
      }
    }
  }
  for (let s of pair)
    hi.paint(iron, () => hi.plumb(brass, x + s * (w * 0.5 - 0.062), y + 2.23, z - 0.27, 0.018, 0.037, 0.018, 6))
}

export function highTide(kit: Kit) {
  const { g, mid } = kit,
    x = -2.38,
    w = 20.727,
    signZ = -1.164,
    gable = -3.631
  const posts = [-10.309, -8.818, -6.931, -4.623, -0.294, 2.194, 4.736, 7.534, 10.298]
  // Main open surf bay, projecting gable, and two lower wings. Everything under
  // the porch is separate geometry, including the stock behind the front counter.
  g.paint(timber, () => {
    g.box('49342a', 0, 1.767, 4.393, w, 3.541, 4.171)
    g.box(teak, 0, 3.243, 0.813, w, 0.149, 3.442)
    g.box(oak, 0, 2.938, -0.409, w, 0.211, 0.297)
  })
  g.paint(deck, () => g.box('896849', 0, 0.027, 1.084, w, 0.074, 2.831))
  plankWall(g, 0, 1.618, 2.221, w, 3.223, '67452e', 13)
  g.paint(roughStone, () => g.box('61503d', 0, 0.163, 2.136, w, 0.324, 0.307))
  // Lower wings are fully clad, so the central shop reads as a single opening.
  for (let [a, b] of [
    [-10.39, -7.896],
    [1.271, 10.339],
  ]) {
    const k = (a + b) / 2,
      n = b - a
    const L = a - 0.236,
      R = b + 0.236
    plankWall(g, k, 1.699, a < 0 ? 1.557 : 0.903, n, 3.344, '885f42', 15)
    thatching(
      kit,
      [
        [L, 4.493, 3.619],
        [R, 4.493, 3.619],
        [R, 3.111, -0.819],
        [L, 3.111, -0.819],
      ],
      a < 0 ? 22 : 47,
      0.934,
    )
    thatching(
      kit,
      [
        [R, 4.493, 3.619],
        [L, 4.493, 3.619],
        [L, 3.298, 6.754],
        [R, 3.298, 6.754],
      ],
      a < 0 ? 39 : 83,
      0.931,
      false,
    )
  }
  windowFrame(kit, -9.084, 1.426, 1.496, 1.269, 1.786, '3c524d')
  windowFrame(kit, 6.133, 1.497, 0.784, 1.866, 1.594, '4d6051')
  door(kit, 8.209, 0.057, 0.784, 1.267, 2.322, '4d685e', false)
  for (let j = 0; j < posts.length; j++) {
    let k = posts[j],
      v = k < -4.54 ? 1.371 : -0.09
    column(kit, k, v, 0.042, 3.038, 0.174, false)
    if (j % 2 === 1 || j === 2 || j === 5) sconce(kit, k, 2.339, v - 0.131, 0.911)
    if (j !== 0 && j !== 8)
      mid.paint(upright, () => mid.rod(teak, [k, 2.281, v], [k, 2.891, -0.709], 0.061, 0.071, 6, false))
  }
  const L = x - 4.951,
    R = x + 4.951
  gabledRoof(kit, gable, 3.684, -0.93, 10.44, 7.783, 2.256, 273)
  litSign(kit, 1, gable, 4.012, signZ, 8.141, 1.627, '294954', 6)
  thatching(
    kit,
    [
      [L, 3.369, -0.711],
      [R, 3.369, -0.711],
      [R, 2.892, -1.723],
      [L, 2.892, -1.723],
    ],
    394,
    0.95,
  )
  roofHit(kit, x, -0.896, 9.928, 1.916, 2.539)
  for (let k of [-8.791, 6.297]) roofHit(kit, k, -0.486, k < 0 ? 3.29 : 7.94, 0.974, 2.816)
  stringLights(kit, [L + 0.368, 2.807, -0.633], [R - 0.342, 2.807, -0.633], 0.286, 19)
  // Counter beneath two hanging iron pendants.
  stalls(kit, -0.509, 0.031, 1.661, 2.359, 31)
  stalls(kit, -5.767, 0.031, 2.009, 2.109, 14)
  plankBox(kit, -0.534, 0.04, 0.418, 2.333, 0.876, 0.879, '85583b', 6)
  g.paint(timber, () => g.box(ash, -0.541, 0.966, 0.388, 2.486, 0.122, 1.02))
  for (let i = 0; i < 7; i++)
    mid.paint(upright, () => mid.box(teak, -1.53 + i * 0.331, 0.466, -0.069, 0.033, 0.782, 0.041))
  bottles(g, -0.264, 1.028, 0.432, 1.492, 7, 43)
  plankBox(kit, -1.231, 1.031, 0.368, 0.574, 0.409, 0.375, teak, 2)
  plankBox(kit, -5.734, 0.042, 1.586, 2.086, 0.583, 0.717, oak, 4)
  bottles(mid, -5.739, 0.629, 1.412, 1.938, 11, 551)
  g.paint(iron, () => g.rod(oxide, [-6.794, 2.398, 1.51], [-3.74, 2.398, 1.51], 0.025, 0.025, 7))
  shirt(kit, -5.093, 2.288, 1.351, 'd6cdb8', 1.398)
  shirt(kit, -6.134, 2.283, 1.427, '394643', 1.107)
  shirt(kit, -4.132, 2.277, 1.534, '774c3b', 1.074)
  plankBox(kit, -3.931, 0.042, 0.386, 1.227, 0.644, 0.739, teak, 4)
  bottles(mid, -3.941, 0.691, 0.323, 1.113, 6, 478)
  door(kit, -2.623, 0, 2.103, 1.446, 2.489, '45554a', false)
  // Standing, waxed boards with a center stringer and a worn rail.
  for (let [k, d, h, c, p, l] of [
    [1.279, -0.352, 2.521, 'c7b994', '853e29', 0.124],
    [1.867, -0.257, 2.788, 'a07459', 'dec693', 0.063],
    [2.484, -0.384, 2.682, '337467', 'cbb383', -0.041],
    [-6.292, -0.321, 2.536, 'c4a56b', '913c2a', 0.087],
    [-6.791, -0.279, 2.364, '28695f', 'c4b789', 0.084],
    [-7.278, -0.216, 2.114, '98523a', 'e9d7af', 0.067],
  ] as const) {
    board(kit, k, 0.059, d, h, c, p, l, h < 2.49)
    fixture(kit, k, d, 0.286, h + 0.062)
  }
  palmPot(kit, -8.054, 0.031, 0.541, 1.394)
  fixture(kit, -8.054, 0.541, 0.498, 1.597)
  sandwichBoard(kit, 3.547, -0.378, 0.172, 12)
  fixture(kit, 3.547, -0.378, 0.409, 1.368)
  palmPot(kit, 9.296, 0.029, -0.38, 1.17)
  fixture(kit, 9.296, -0.38, 0.431, 1.459)
  for (let s of pair)
    local(kit, s * (w * 0.5 - 0.033), 0, 3.874, -s * pi * 0.5, () => {
      plankWall(g, 0, 1.751, -0.043, 5.161, 3.462, '6b4c37', 14)
      for (let j of pair) windowFrame(kit, 1.269 * j, 1.462, -0.119, 1.366, 1.535, '465d53', false, true)
    })
}
