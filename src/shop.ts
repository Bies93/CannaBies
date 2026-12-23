import { pi, sin, cos } from './geo'
import { type Kit, local, timber, pair, fixture, roofHit, stucco } from './cityModel'
import {
  iron,
  deck,
  painted,
  roughStone,
  teak,
  oak,
  ash,
  oxide,
  ebony,
  shell,
  ocean,
  plankWall,
  windowFrame,
  door,
  sconce,
  signboard,
  stringLights,
  brick,
} from './cityCraft'
import { cargo, reveal } from './cityMarket'
import { palmPot, board, plankBox, beachTowel, shirt } from './cityDisplay'
import { gabledRoof, thatching, tinRoof } from './cityRoofs'
import { motel, highTide } from './cityStore'
import { urbanHotel, urbanTide } from './cityUrban'

// The inland street uses the same building footprints as the two large lodges.
// Fish sheds, a market hall and old rental rooms face the end of the promenade.
const stores: Record<number, [number, number, string, string, string, number]> = {
  0: [9, 5.813, 'a1937b', '3c4849', '65433b', stucco],
  1: [3, 3.713, 'ad7454', '674332', '743622', stucco],
  4: [2, 6.167, '806451', '635442', '35585c', painted],
  5: [10, 4.264, '63503c', '3a5152', '2e514d', timber],
  9: [7, 6.677, '99664e', '4b4339', '453632', brick],
  10: [6, 5.491, 'aaa080', '736c52', '415953', stucco],
  12: [4, 4.14, '7b5844', '72543b', '3b4a4b', timber],
  13: [8, 6.127, 'bfad95', '5b6b57', '554739', stucco],
}

function supplies(kit: Kit, id: number, x: number, w: number, s: number) {
  const { g, mid, hi, sign } = kit
  if (id === 0 || id === 9) {
    if (id === 0) {
      windowFrame(kit, x, 1.483, 0.327, w - 0.213, 1.642, '483c38', false, true)
      if (s < 0) sign(g, 13, x, 1.576, 0.139, w - 0.401, 1.136)
      else sign(g, 14, x, 1.477, 0.148, 1.07, 0.396)
    } else {
      for (let j = 0; j < 3; j++) {
        let y = 0.579 + j * 0.593
        g.paint(timber, () => g.box(oak, x, y, 0.596, w, 0.079, 0.488))
        for (let i = 0; i < 4; i++) {
          const a = x + (i - 1.5) * w * 0.217
          mid.box(
            ['7a8266', '9d674c', 'a99270', '665846', '834337'][(i + j + s + 2) % 5],
            a,
            y + 0.257,
            0.431,
            0.409,
            0.433,
            0.049,
          )
          mid.plumb('29251e', a, y + 0.269, 0.381, 0.167, 0.043, 0.168, 11)
          hi.plumb('a78354', a, y + 0.269, 0.351, 0.051, 0.041, 0.051, 9)
        }
      }
    }
    return
  }
  if (id === 5) {
    if (s < 0) {
      for (let j = -1; j < 2; j++)
        board(
          kit,
          x + j * 0.612,
          0.148,
          0.409,
          2.214 + j * 0.151,
          ['577d6a', 'ac6c36', 'd4be89'][j + 1],
          '753626',
          j * 0.085,
          true,
        )
    } else {
      g.paint(iron, () => g.rod(oxide, [x - 0.926, 2.36, 0.637], [x + 0.936, 2.36, 0.637], 0.028, 0.028, 8))
      for (let j = -1; j < 2; j++)
        shirt(kit, x + 0.625 * j, 2.27, 0.693 - 0.088 * j, ['5f6358', 'b19576', '553f32'][j + 1], 0.951)
      plankBox(kit, x, 0.086, 0.519, w - 0.347, 0.51, 0.483, oak, 3)
    }
    return
  }
  plankBox(kit, x, 0.075, 0.366, w - 0.091, 0.879, 0.811, id === 13 ? '664a35' : oak, 5)
  g.paint(timber, () => g.box(ash, x, 0.976, 0.357, w + 0.012, 0.122, 0.939))
  cargo(kit, id, x, w, s)
}

function upper(kit: Kit, id: number, w: number, d: number, h: number, c: string, trim: string) {
  const { g, mid, hi } = kit
  const tall = h > 5.76
  if (tall) {
    const deckY = 3.958
    for (let j = -1; j < 2; j++) {
      const x = j * w * 0.302
      if (j === 0 && id === 4) door(kit, x, deckY, -0.021, 0.952, 1.954, trim, false)
      else windowFrame(kit, x, deckY + 0.881, -0.033, 1.201, 1.429, trim, j === -1 && id !== 9)
    }
    if (id === 4 || id === 13 || id === 0) {
      g.paint(deck, () => g.box(teak, 0, deckY - 0.06, -0.559, w - 0.291, 0.146, 1.231))
      g.paint(iron, () => {
        const k = 31
        for (let j = 0; j <= k; j++) {
          const x = (j / k - 0.5) * (w - 0.449)
          mid.cyl(oxide, x, deckY + 0.467, -1.104, j % 6 ? 0.018 : 0.034, 0.934, j % 6 ? 0.018 : 0.034, 5)
        }
        g.box(oxide, 0, deckY + 0.918, -1.106, w - 0.384, 0.054, 0.096)
        for (let s of pair) g.box(oxide, s * (w * 0.5 - 0.211), deckY + 0.918, -0.551, 0.048, 0.054, 1.116)
      })
      for (let x of [-1.122, 1.861])
        beachTowel(kit, x, deckY + 0.953, -1.094, 0.446, 0.719, x < 0 ? '894738' : '5a747b')
    }
  }
  // Faded eaves, box fan units and exterior plumbing.
  const top = tall ? h : 4.052
  if (id === 10) {
    g.paint(stucco, () => g.box(c, 0, h - 0.151, 0.408, 2.521, 2.373, 1.604))
    g.paint(deck, () => g.box(trim, 0, h + 1.068, 0.446, 2.718, 0.183, 1.766))
    g.plumb(ocean, 0, h - 0.153, -0.471, 0.91, 0.263, 0.908, 34)
    g.plumb(shell, 0, h - 0.153, -0.619, 0.812, 0.062, 0.812, 34)
    for (let j = 0; j < 12; j++) {
      const a = (pi * j) / 6
      mid.rod(
        ebony,
        [0.656 * sin(a), h - 0.153 + 0.656 * cos(a), -0.673],
        [0.741 * sin(a), h - 0.153 + 0.741 * cos(a), -0.673],
        0.018,
        0.02,
        5,
      )
    }
    g.rod(ebony, [0, h - 0.153, -0.679], [0.553, h - 0.473, -0.679], 0.024, 0.019, 7)
    g.rod(ebony, [0, h - 0.153, -0.686], [0.325, h - 0.425, -0.686], 0.039, 0.028, 7)
    for (let s of pair) windowFrame(kit, s * 2.636, h - 0.781, -0.104, 1.198, 1.039, trim, false, true)
  } else if (id === 12 || id === 5) {
    gabledRoof(kit, 0, h, -0.153, w + 0.298, d + 0.579, 1.476, id * 71)
  } else {
    tinRoof(kit, 0, h + 0.053, -0.197, w + 0.082, d + 0.422, 0.684, id === 1 ? '92513a' : '726557')
  }
  if (tall)
    for (let s of pair) {
      const x = s * (w * 0.5 - 0.141)
      mid.paint(iron, () => mid.cyl('5f5346', x, h * 0.5, -0.106, 0.054, h, 0.051, 8))
      for (let y = 0.44; y < h; y += 1.46) hi.cyl(oxide, x, y, -0.106, 0.068, 0.062, 0.069, 8)
    }
  const x = (id % 2 ? 1 : -1) * w * 0.243
  mid.paint(iron, () => {
    mid.box('8b8873', x, top + 0.377, d - 0.99, 1.226, 0.801, 1.12)
    mid.box('554f46', x, top + 0.633, d - 1.581, 0.908, 0.361, 0.141)
    for (let j = 0; j < 5; j++) hi.box('928c7b', x, top + 0.497 + j * 0.06, d - 1.673, 0.929, 0.031, 0.072)
    if (tall) {
      mid.cyl(oxide, x, top + 1.291, d - 1.483, 0.027, 2.931, 0.024, 6)
      for (let j = 0; j < 5; j++)
        mid.box('71614e', x, top + 1.814 + j * 0.166, d - 1.483, 1.34 - j * 0.113, 0.036, 0.038)
    }
  })
}

function inland(kit: Kit, id: number, w: number, d: number) {
  const { g, mid } = kit
  const [cell, h, c, trim, bg, mat] = stores[id]
  g.paint(mat, () => {
    g.box(c, 0, h * 0.5, d * 0.5 + 0.596, w, h, d - 1.192)
    g.box(c, 0, (h + 2.67) * 0.5, 0.536, w, h - 2.67, 1.227)
  })
  if (mat === painted || mat === timber)
    plankWall(g, 0, (h + 2.709) * 0.5, -0.098, w, h - 2.709, c, Math.round((h - 2.709) / 0.247), mat)
  g.paint(roughStone, () => g.box('75634d', 0, 0.058, 0.621, w, 0.116, 1.364))
  g.box('322b23', 0, 1.387, 1.183, w, 2.618, 0.081)
  const bayW = (w - 2.04) * 0.5
  for (let s of pair) {
    g.paint(mat, () => {
      g.box(c, s * (w * 0.5 - 0.147), 1.396, 0.591, 0.294, 2.779, 1.342)
      g.box(c, s * 0.772, 1.406, 0.576, 0.227, 2.781, 1.243)
    })
    const x = s * (0.87 + bayW * 0.5)
    reveal(kit, id, x, bayW)
    supplies(kit, id, x, bayW, s)
    sconce(kit, s * 0.779, 2.223, -0.136, 0.712)
  }
  door(kit, 0, 0.117, 0.11, 1.124, 2.366, trim, id === 1 || id === 13)
  if (id === 0) signboard(kit, cell, 0, 3.318, -0.378, w - 0.881, 0.913, bg, 4)
  else signboard(kit, cell, 0, 3.328, -0.421, w - 1.394, 1.013, bg, 4)
  if (id === 4 || id === 12) {
    thatching(
      kit,
      [
        [-w * 0.5, 2.879, -0.206],
        [w * 0.5, 2.879, -0.206],
        [w * 0.5, 2.626, -1.164],
        [-w * 0.5, 2.626, -1.164],
      ],
      id * 23,
      0.911,
      false,
    )
  } else tinRoof(kit, 0, 2.641, -1.143, w - 0.118, 1.17, 0.264, id === 1 ? '8f4c38' : '70634f')
  roofHit(kit, 0, -0.565, w, 1.194, 2.412)
  for (let s of pair)
    mid.paint(iron, () =>
      mid.rod(
        oxide,
        [s * (w * 0.5 - 0.153), 2.019, -0.086],
        [s * (w * 0.5 - 0.153), 2.606, -1.027],
        0.028,
        0.029,
        6,
        false,
      ),
    )
  if ([1, 4, 13].includes(id))
    stringLights(kit, [-w * 0.48, 2.624, -0.944], [w * 0.48, 2.624, -0.944], 0.269, 15)
  upper(kit, id, w, d, h, c, trim)
  const p = (w * 0.5 - (id === 0 ? 1.64 : 0.53)) * (id % 2 ? 1 : -1)
  if (id === 1 || id === 4 || id === 9) {
    plankBox(kit, p, 0.003, -0.482, 0.711, 0.646, 0.693)
    fixture(kit, p, -0.482, 0.461, 0.657, 'crate')
  } else if (id === 5) {
    for (let j = 0; j < 2; j++) {
      const x = p - j * 0.718
      board(kit, x, 0.024, -0.473, 2.361, j ? '356a68' : 'a6573f', 'c4b794', j ? 0.106 : 0.029)
      fixture(kit, x, -0.473, 0.342, 2.441)
    }
  } else {
    palmPot(kit, p, 0, -0.483, 1.011)
    fixture(kit, p, -0.483, 0.417, 1.336)
  }
}

export function storefront(kit: Kit, x: number, z: number, angle: number, w: number, d: number, id: number) {
  const side = Math.abs(sin(angle)) > 0.5
  const h = id === 2 || id === 3 || id === 8 ? 6.18 : id === 6 || id === 7 || id === 11 ? 4.787 : stores[id][1]
  kit.town.rect(x, z, side ? d : w, side ? w : d, h, 'building')
  kit.shade.base(x, z, side ? d : w, side ? w : d, h)
  // Three seafront lots form one continuous building on each side.
  if (id === 2) local(kit, -16, 0, 7.36, angle, () => motel(kit))
  else if (id === 6) local(kit, 16, 0, 7.36, angle, () => highTide(kit))
  else if (stores[id])
    local(kit, x, 0, z, angle, () => local(kit, 0, 0, -d * 0.5, 0, () => inland(kit, id, w, d)))
}

export function urbanFront(kit: Kit, s: number) {
  local(kit, 16 * s, 0, 7.36, (s * pi) / 2, () => (s < 0 ? urbanHotel(kit) : urbanTide(kit)))
}
