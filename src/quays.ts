import { type P, cos, sin, pi, tone, rng } from './geo'
import { type Kit, local, pair, timber, glow, enamel, reflect, fabric, stucco } from './cityModel'
import {
  brick,
  iron,
  painted,
  teak,
  upright,
  ash,
  brass,
  roughStone,
  door,
  windowFrame,
  plankWall,
  sconce,
  stringLights,
  beam,
  tar,
  oxide,
  ebony,
} from './cityCraft'
import { bounds } from './layout'
import { type QuaySigns } from './quaySigns'
import { tribunal, pumpingStation, lighthouse, cargo } from './quayLandmarks'

// Reverse fronts face the new pedestrian routes, on both architectural sets.
// Use the actual wall depth rather than the old out-of-bounds hit boxes.
export function waterfront(kit: Kit, s: number, labels: QuaySigns) {
  const { g, mid, hi, town, shade } = kit
  const west = s < 0
  const H = west ? 6.14 : 3.34
  const wall = 22.51
  const hue = west ? '536559' : '88553b',
    trim = west ? '49362e' : '323c3a'
  town.rect(s * 22.236, 7.36, 1.103, 20.78, H, 'building')
  shade.base(s * 22.32, 7.36, 0.887, 20.78, H)
  local(kit, s * wall, 0, 7.36, (-s * pi) / 2, () => {
    plankWall(g, 0, H * 0.5, -0.05, 20.71, H, hue, west ? 29 : 19, painted)
    g.paint(roughStone, () => g.box('837468', 0, 0.212, 0.118, 20.84, 0.424, 0.631))
    g.paint(timber, () => {
      g.box(teak, 0, 3.073, -0.147, 20.79, 0.179, 0.35)
      g.box(ash, 0, 3.125, -0.312, 20.83, 0.061, 0.084)
      for (let j = 0; j <= 6; j++) g.box(ebony, (j - 3) * 3.427, H * 0.5, -0.122, 0.132, H, 0.214)
    })
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 3.427
      if (i === 1 || i === 4) {
        door(kit, x, 0.029, -0.104, 1.216, 2.184, west ? '335056' : '665243', false)
        sconce(kit, x + 0.965, 1.937, -0.201, 0.713)
      } else {
        windowFrame(kit, x, 1.429, -0.092, 2.16, 1.29, trim, i % 3 === 2, true)
        for (let j = -4; j <= 4; j++) mid.box(ebony, x + j * 0.214, 1.426, -0.258, 0.023, 1.334, 0.03)
        g.box(teak, x, 0.663, -0.204, 2.493, 0.114, 0.263)
      }
      if (west) {
        windowFrame(kit, x, 4.522, -0.129, 1.486, 1.443, trim, i % 3 === 1, true)
        for (const a of pair) {
          mid.paint(painted, () => mid.box('533d32', x + a * 1.123, 4.512, -0.153, 0.516, 1.522, 0.1))
          for (let j = -5; j <= 5; j++)
            hi.box('604b39', x + a * 1.122, 4.512 + j * 0.123, -0.216, 0.45, 0.054, 0.032)
        }
        g.box(ebony, x, 5.63, -0.23, 2.04, 0.116, 0.531)
      }
      if (!(i % 2)) {
        const edge = x - 1.602
        mid.paint(iron, () => mid.cyl(oxide, edge, H * 0.47, -0.283, 0.062, H * 0.95, 0.062, 9))
        for (let j = 0; j < 4; j++) hi.cyl(brass, edge, 0.49 + j * 0.91, -0.291, 0.078, 0.051, 0.081, 8)
      }
    }
    const signX = west ? -3.26 : 3.47
    labels.sign(kit, west ? 3 : 4, signX, 2.662, -0.357, 3.878, 0.814)
    for (const a of [-1, 1]) {
      const cx = a * 6.86
      stringLights(kit, [cx - 3.49, 3.21, -0.429], [cx + 3.49, 3.21, -0.429], 0.234, 15)
    }
    if (!west) {
      // Rescue rings, blades, and a shaded dry rack.
      for (const x of [-7.17, 6.99]) {
        g.paint(enamel, () => g.hoop('bf4432', x, 1.87, -0.36, 0.402, 0.094, 22, true))
        for (let j = 0; j < 4; j++)
          mid.box(
            'e9cd9b',
            x + 0.409 * cos((j * pi) / 2),
            1.87 + 0.409 * sin((j * pi) / 2),
            -0.362,
            0.166,
            0.182,
            0.199,
          )
      }
    }
  })
}
function warehouse(kit: Kit, x: number, z: number, style: number, labels: QuaySigns) {
  const { g, mid, hi } = kit
  const w = 7.968,
    h = style === 1 ? 4.16 : style === 3 ? 4.55 : 3.468
  const paint = ['405657', '7e5442', '665449', '63534f'][style]
  // The rear sheds sit beyond the invisible harbour boundary. Give their fronts
  // a real impact surface at the edge, including for thrown guests.
  kit.town.rect(x, z - 2.45, w, 6.16, h, 'building')
  local(kit, x, 0, z, pi, () => {
    g.paint(brick, () => g.box(paint, 0, h * 0.5, 3.1, w, h, 6.2))
    g.paint(roughStone, () => g.box('534e4b', 0, 0.274, 0.006, w, 0.548, 0.469))
    for (const a of pair) {
      const gable: P[] = [
        [0, h + 1.273, -0.023],
        [(a * w) / 2, h, -0.023],
        [0, h - 0.04, -0.023],
      ]
      g.face(tone(paint, 0.82), gable, [0, 0, -1])
      g.paint(iron, () => {
        g.face(
          a === 1 ? '484443' : '644939',
          [
            [0, h + 1.319, -0.533],
            [a * 4.06, h - 0.008, -0.533],
            [a * 4.06, h - 0.008, 6.26],
            [0, h + 1.319, 6.26],
          ],
          [a * 0.31, 0.95, 0],
        )
        beam(g, oxide, [0, h + 1.348, -0.553], [a * 4.076, h - 0.041, -0.553], 0.167, 0.197, iron)
        for (let i = 0; i < 18; i++)
          mid.rod(
            '60534b',
            [a * i * 0.217, h + 1.351 - i * 0.071, -0.533],
            [a * i * 0.217, h + 1.351 - i * 0.071, 6.201],
            0.029,
            0.026,
            5,
            false,
          )
      })
      g.box(ebony, a * 3.93, h * 0.51, -0.092, 0.194, h * 1.04, 0.182)
      mid.box('957b52', a * 3.898, h * 0.51, -0.198, 0.038, h, 0.029)
      g.box(oxide, a * 2.176, 1.57, -0.141, 0.163, 3.144, 0.277)
      windowFrame(kit, a * 3.079, 2.109, -0.081, 1.12, 1.419, teak, style === 0 || style === 3, true)
    }
    const shutter = style % 2 ? '566460' : '604b37'
    g.paint(iron, () => g.box(ebony, 0, 1.51, -0.125, 4.331, 3.05, 0.268))
    for (let j = 0; j < 19; j++) {
      g.paint(iron, () =>
        g.box(tone(shutter, 0.86 + 0.13 * cos(3 * j)), 0, 0.091 + j * 0.15, -0.266, 4.087, 0.139, 0.068),
      )
      mid.box('89735e', 0, 0.157 + j * 0.15, -0.302, 4.08, 0.02, 0.036)
    }
    g.box(teak, 0, 3.096, -0.219, 5.411, 0.147, 0.566)
    g.lit('ffc577', 0, 2.953, -0.378, 1.997, 0.059)
    if (style !== 1) labels.sign(kit, style === 0 ? 5 : style === 2 ? 6 : 7, 0, h + 0.153, -0.164, 3.617, 0.876)
    else {
      g.plumb('362e2b', 0, h, -0.16, 0.517, 0.342, 0.51, 20)
      for (let i = 0; i < 6; i++) mid.box(ash, 0, h - 0.29 + i * 0.113, -0.352, 0.648, 0.034, 0.04)
      for (const a of pair) {
        g.cyl('474043', a * 1.96, h + 1.67, 1.8, 0.304, 3.16, 0.254, 12)
        mid.cyl(brass, a * 1.96, h + 3.13, 1.8, 0.324, 0.178, 0.334, 12)
        hi.cyl(ebony, a * 1.96, h + 3.234, 1.8, 0.231, 0.043, 0.225, 12)
      }
    }
  })
}
// Freestanding marine crane with crossed braces, counterweight and hook.
// The jib runs inside the skyline, the legs stay behind the rail.
function crane(kit: Kit, x: number, z: number, yaw: number) {
  const { g, mid } = kit
  local(kit, x, 0, z, yaw, () => {
    g.paint(iron, () => {
      g.cyl('403a39', 0, 1.313, 0, 1.642, 2.641, 1.127, 9)
      g.box('4a3b34', 0, 2.829, 0, 3.47, 0.537, 3)
      g.box('9d6330', -1.134, 3.96, 0, 2.083, 1.93, 2.347)
      g.box(ebony, -1.097, 4.877, 0, 2.421, 0.14, 2.554)
      g.paint(reflect, () => g.box('292f36', -1.22, 4.158, 0, 1.931, 0.724, 2.396))
      g.box('744936', -2.97, 4.228, 0, 1.913, 1.324, 2.327)
      for (const s of pair) {
        for (const y of [0, 0.82])
          beam(g, 'ac6834', [0, 3.3 + y, s * 0.87], [7.9, 10.48 + y, s * 0.39], 0.155, 0.164, iron)
        for (let i = 0; i < 14; i++) {
          const a = i / 14,
            b = (i + 1) / 14
          const p = (u: number, h: number): P => [7.9 * u, 3.3 + 7.18 * u + h, s * (0.87 - 0.48 * u)]
          g.rod('a36230', p(a, (i % 2) * 0.82), p(b, (1 - (i % 2)) * 0.82), 0.061, 0.043, 5, false)
        }
        beam(g, '976235', [-1.081, 4.39, s * 0.69], [0.669, 8.74, s * 0.45], 0.161, 0.214, iron)
        g.rod(tar, [0.669, 8.74, 0.45 * s], [7.9, 11.31, s * 0.39], 0.033, 0.033, 6)
        g.rod(tar, [0.669, 8.74, 0.45 * s], [-3.545, 4.784, s * 0.76], 0.036, 0.036, 6)
        mid.rod(tar, [7.85, 10.69, 0.327 * s], [7.92, 5.063, 0.09 * s], 0.021, 0.021, 5)
      }
      g.box(oxide, 7.89, 10.93, 0, 0.389, 0.94, 1.002)
      g.box('a06b2c', 7.93, 5.17, 0, 0.502, 0.394, 0.43)
      mid.hoop(oxide, 7.918, 4.75, 0, 0.21, 0.062, 14, true)
    })
    g.paint(glow, () => g.ball('fc5334', 7.924, 11.485, 0, 0.098, 0.126, 0.101))
  })
}
function container(kit: Kit, x: number, z: number, shade: string, stacks: number, inPlay: boolean) {
  const { g, mid, town } = kit
  if (inPlay) {
    town.rect(x, z, 2.29, 5.73, 2.42 * stacks, 'building')
    kit.shade.base(x, z, 2.29, 5.73, 2.42 * stacks)
  }
  for (let n = 0; n < stacks; n++)
    local(kit, x, n * 2.42, z, 0, () => {
      const c = n === 0 ? shade : '635d50'
      g.paint(iron, () => {
        g.box(c, 0, 1.21, 0, 2.238, 2.413, 5.69)
        for (const s of pair) {
          g.box(tone(c, 0.56), 0, 1.21, s * 2.856, 2.16, 2.3, 0.063)
          for (const t of pair) {
            g.box(c, t * 0.528, 1.212, s * 2.887, 1.018, 2.217, 0.026)
            mid.cyl(brass, t * 0.658, 1.209, s * 2.913, 0.027, 2.151, 0.027, 5)
            for (const y of [0.196, 2.24]) mid.box(ebony, t * 0.667, y, s * 2.924, 0.171, 0.085, 0.075)
          }
          for (const y of [0.067, 2.346]) g.box(oxide, s * 1.081, y, 0, 0.139, 0.137, 5.71)
          for (let j = 0; j < 26; j++)
            mid.box(tone(c, 0.82), s * 1.128, 1.21, (-0.5 + j / 25) * 5.477, 0.051, 2.271, 0.071)
          g.paint(enamel, () => g.box('cca55b', s * 1.153, 1.822, 2.266, 0.019, 0.359, 0.414))
        }
      })
    })
}
function dockLight(kit: Kit, x: number, z: number) {
  const { g, mid, town } = kit
  town.circle(x, z, 0.244, 4.536, 'lamp')
  kit.shade.pole([x, 0, z], [x, 4.42, z], 0.086)
  g.paint(iron, () => {
    g.cyl(oxide, x, 2.01, z, 0.094, 4.026, 0.061, 9)
    g.cyl(brass, x, 0.276, z, 0.226, 0.59, 0.133, 10)
    g.cyl(brass, x, 3.922, z, 0.19, 0.16, 0.216, 10)
    g.cyl(ebony, x, 4.473, z, 0.397, 0.148, 0.182, 10)
    g.cyl(ebony, x, 4.571, z, 0.182, 0.108, 0.103, 9)
    for (let i = 0; i < 4; i++)
      mid.cyl(oxide, x + 0.17 * sin((i * pi) / 2), 4.193, z + 0.17 * cos((i * pi) / 2), 0.019, 0.473, 0.015, 5)
  })
  g.paint(glow, () => g.cyl('ffba65', x, 4.18, z, 0.157, 0.429, 0.173, 10))
}
function awnings(kit: Kit, s: number) {
  const { g, mid, town, shade } = kit
  const x = s * 22.52,
    z = -26.97
  for (const a of pair)
    for (const b of pair) {
      const start: P = [x + a * 3.67, 0, z + b * 2.43],
        end: P = [start[0], 4.22, start[2]]
      town.circle(start[0], start[2], 0.172, 4.37)
      shade.pole(start, end, 0.092)
      g.paint(upright, () => g.rod(teak, start, end, 0.104, 0.083, 8))
      mid.cyl(brass, start[0], 3.996, start[2], 0.134, 0.124, 0.139, 9)
    }
  town.roof(x, z, 7.34, 4.91, 3.406)
  const color = s < 0 ? 'a45839' : '306464'
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 8; j++) {
      const pt = (u: number, v: number): P => [
        x + (u - 0.5) * 7.37,
        4.056 - 0.42 * sin(u * pi) - 0.212 * sin(v * pi) + 0.052 * sin(u * 16 * pi),
        z + (v - 0.5) * 4.874,
      ]
      const a = i / 16,
        b = (i + 1) / 16,
        q = j / 8,
        r = (j + 1) / 8
      const poly = [pt(a, q), pt(b, q), pt(b, r), pt(a, r)]
      g.paint(fabric, () =>
        g.face((i >> 1) % 2 ? color : 'd8c694', poly, undefined, [a, 0, b, 0.3, b, 0.3, a, 0]),
      )
      if (j % 2 === 0) shade.polygon([pt(a, q), pt(b, q), pt(b, r + 0.125), pt(a, r + 0.125)], '#717171')
    }
  for (const a of pair)
    stringLights(kit, [x - 3.65, 4.05, z + a * 2.42], [x + 3.65, 4.05, z + a * 2.42], 0.913, 16)
}
// The repeating strip is built beyond the playable dock to ground the
// skyline in a real breakwater instead of letting towers float in the sea.
function breakwater(kit: Kit, s: number) {
  const { g, mid } = kit
  const rand = rng(365 + s)
  g.paint(roughStone, () => {
    g.box('62554b', s * 53.56, -0.52, -16.3, 18.3, 2.31, 73.43)
    g.box('534942', s * 23, -0.52, -56, 46, 2.14, 27)
    for (let j = 0; j < 70; j++) {
      const u = j / 70,
        h = 0.85 + rand() * 1.7
      g.rod(
        j % 2 ? '524c42' : '403d40',
        [s * (43 + rand() * 2), -0.6, 19 - u * 63],
        [s * (44 + rand() * 2), h, 20 - u * 63],
        1.45,
        0.31 + rand() * 0.63,
        6,
      )
    }
  })
  g.paint(stucco, () => {
    for (let i = 0; i < 11; i++) {
      const h = 1.94 + rand() * 3.63,
        z = 18 - i * 5.87
      g.box(i % 2 ? '765c51' : '695d4e', s * 48.34, h * 0.5, z, 5.78, h, 5.87)
      g.box(ebony, s * 48.61, h, z, 6.84, 0.27, 5.94)
      for (let j = 0; j < 5; j++)
        mid.box(j % 3 ? '373536' : 'ae8660', s * 45.44, h - 0.991, z - 1.9 + j * 0.88, 0.06, 0.661, 0.52)
    }
  })
}

type Add = (name: string, draw: (kit: Kit) => void) => void
export function quays(signs: QuaySigns, add: Add, make: import('./fracture').Break) {
  add('Aschenring', (k) => tribunal(k, signs))
  add('Leuchtfeuer', (k) => lighthouse(k, signs))
  add('Pumpwerk', (k) => pumpingStation(k, signs))
  for (const s of pair) {
    const name = s < 0 ? 'Westkai' : 'Osthafen'
    make('house', (kit) => warehouse(kit, s * 19.98, bounds.z0 - 0.52, s < 0 ? 0 : 2, signs))
    make('house', (kit) => warehouse(kit, s * 28, bounds.z0 - 0.52, s < 0 ? 1 : 3, signs))
    add(name + ' • Speicher', (kit) => {
      awnings(kit, s)
      make('lamp', (k) => dockLight(k, s * 14.37, -29.68))
      make('lamp', (k) => dockLight(k, s * 14.37, -19.674))
      make('lamp', (k) => dockLight(k, s * 24.74, -6.32))
      make('lamp', (k) => dockLight(k, s * 30.83, 11.77))
      make('lamp', (k) => dockLight(k, s * 24.84, 18.4))
    })
    make('crate', (k) => cargo(k, s * 23.92, 3.35, 1))
    make('crate', (k) => cargo(k, s * 24.172, -12.58, 2))
    make('crate', (k) => cargo(k, s * 22.649, -12.49, 1))
    make('crate', (k) => cargo(k, s * 29.31, -22.87, 1))
    make('crate', (k) => cargo(k, s * 17.67, -32.84, 2))
    make('crate', (k) => cargo(k, s * 19.21, -32.83, 1))
    make('crate', (k) => cargo(k, s * 14.62, -20.88, 1))
    make('freight', (k) => container(k, s * 29.81, -29.42, s < 0 ? '335c59' : '814131', 1, true))
    make('freight', (k) => container(k, s * 16.93, -10.471, s < 0 ? '7b5036' : '3a585d', 1, true))
    add(name + ' • Werft', (kit) => {
      breakwater(kit, s)
      crane(kit, s * 38.39, -22.11, s < 0 ? 0.36 : pi - 0.44)
      crane(kit, s * 37.51, 6.67, s < 0 ? -1.07 : pi + 1.21)
      kit.g.paint(roughStone, () => kit.g.box('4f473d', s * 38.52, -0.729, -10.31, 6.12, 1.86, 47.3))
      for (let i = 0; i < 6; i++)
        container(kit, s * 37.46, 9.52 - i * 6.53, i % 2 ? '704737' : '365457', i % 3 === 1 ? 2 : 1, false)
    })
  }
  signs.finish()
}
