import { skyline } from './skyline'
import { Geo, Scene, shader, type P, rng, tau, sin, cos, tone } from './geo'
const cream = 'bbb4a5',
  teal = '416066',
  red = '8c4946',
  blue = '325263',
  navy = '373b41',
  gold = 'bf8a44'
const pair = [-1, 1]
export function horizon(scene: Scene) {
  const g = new Geo(),
    rand = rng(8813)
  const mode = (type: number, fn: () => void) => {
    const old = g.bone
    g.bone = type
    fn()
    g.bone = old
  }
  skyline(g)
  // The funfair pier at the eastern end of the bay.
  g.at(19.361, 1.961, 56, -0.18, () => {
    g.box('403b37', 10, 0.128, 0, 38, 0.636, 6.41)
    g.box('71604f', 10, 0.46, 0, 38.2, 0.23, 6.56)
    mode(2, () => g.box('ffd870', 10, 0.42, -3.312, 38.2, 0.096, 0.095))
    for (let i = -8; i < 29; i += 2.66) {
      for (const z of [-2.9, 1.6]) {
        g.cyl('4b413a', i, -1.686, z, 0.196, 4.343, 0.214, 9)
        g.cyl('4f493e', i + 0.662, -1.715, z + 0.137, 0.133, 4.271, 0.164, 7)
        g.rod('534536', [i + 0.036, -1.983, z], [i + 1.896, -0.163, z], 0.081, 0.072, 5, false)
        g.cyl('736350', i, -0.221, z, 0.273, 0.176, 0.273, 9)
        g.rod('54463c', [i, 0.06, z], [i + 1.77, -1.66, z], 0.085, 0.085, 6, false)
      }
      g.cyl('653c54', i, 0.914, -3.15, 0.048, 0.8, 0.048, 5)
      mode(3, () => g.ball('ffbe6e', i, 1.37, -3.15, 0.132, 0.132, 0.132, 6, 4))
    }
    g.box('974155', 10, 1.17, -3.15, 38, 0.081, 0.09)
    for (let i = 0; i < 6; i++)
      g.at(8.43 + i * 3.54, 0, -0.8, 0, () => {
        g.box(i % 2 ? teal : red, 0, 1.33, 0, 3.41, 1.91, 2.85)
        for (let j = 0; j < 8; j++) {
          const x0 = -1.786 + j * 0.4465,
            x1 = x0 + 0.472
          g.face(j % 2 ? cream : i % 3 === 0 ? gold : red, [
            [x0, 2.27, -1.67],
            [x1, 2.27, -1.67],
            [x1, 3.51, 0],
            [x0, 3.51, 0],
          ])
        }
        g.rod(navy, [0, 3, 0], [0, 4.56, 0], 0.033, 0.033, 5)
        g.face(i % 2 ? gold : red, [
          [0, 4.55, 0],
          [1.062, 4.34, 0],
          [0, 4.11, 0],
        ])
      })
    // Distant eave, ticket booths, lattice braces and a rail of individual
    // festoon lamps. They remain part of the one waterfront draw call.
    g.box('544c47', 10, -0.228, -3, 38.04, 0.214, 0.247)
    for (let j = 0; j < 57; j++) {
      const x = -8.846 + 0.672 * j
      g.cyl('4f473d', x, 0.977, -3.209, 0.027, 0.825, 0.027, 4)
      if (j % 3 === 0) g.rod('756655', [x, 0.579, -3.19], [x + 1.989, 1.173, -3.19], 0.029, 0.031, 4, false)
    }
    for (let j = 0; j < 5; j++) {
      const x = -8.638 + j * 3.764
      g.cyl('494846', x, 1.614, -2.635, 0.054, 2.14, 0.043, 5)
      mode(2, () => g.ball('ffe1a3', x, 2.708, -2.635, 0.159, 0.178, 0.159, 7, 5))
      let p: P = [x, 2.582, -2.635]
      for (let k = 1; k <= 8; k++) {
        const q: P = [x + (3.764 * k) / 8, 2.582 - 0.34 * sin((k * tau) / 16), -2.635]
        g.rod('494546', p, q, 0.023, 0.023, 4, false)
        mode(3, () => g.ball(k % 3 ? 'ffe68f' : 'ff9765', q[0], q[1] - 0.041, q[2], 0.062, 0.076, 0.062, 5, 3))
        p = q
      }
    }
    // Visitors on the far pier read as gestures and colour at this distance.
    for (let i = 0; i < 28; i++) {
      const x = -8.419 + ((i * 4.371) % 34.27)
      const z = -2.759 + 0.248 * sin(i * 3.71)
      const h = 0.595 + 0.196 * (0.5 + 0.5 * cos(i * 83.37))
      const c = [navy, red, blue, cream, teal, '766469'][i % 6]
      const face = ['74513e', 'ac7b59', 'ba886d'][i % 3]
      g.cyl(c, x, 0.57 + h * 0.573, z, 0.104, h * 0.479, 0.126, 5)
      g.ball(face, x, 0.57 + h * 0.896, z, 0.077, 0.089, 0.073, 5, 3)
      for (const s of pair) {
        g.rod(
          navy,
          [x + s * 0.059, 0.57 + h * 0.427, z],
          [x + s * 0.092, 0.565, z + 0.107 * sin(i) * s],
          0.053,
          0.035,
          4,
          false,
        )
        g.rod(
          face,
          [x + s * 0.102, 0.57 + h * 0.694, z],
          [x + s * 0.147, 0.57 + h * (s > 0 && i % 7 === 0 ? 1.09 : 0.374), z + 0.066 * s],
          0.034,
          0.022,
          4,
          false,
        )
      }
    }
    for (let j = 0; j < 6; j++) {
      const x = 8.43 + j * 3.54
      g.box('463d39', x, 1.562, -2.357, 2.631, 0.932, 0.081)
      mode(2, () =>
        g.box(
          ['b76c3e', '827b50', 'a84b37', 'be703c', '77836d', 'af5441'][j],
          x,
          1.611,
          -2.404,
          2.539,
          0.967,
          0.093,
        ),
      )
      g.box('5c463c', x, 1.143, -2.567, 2.889, 0.115, 0.469)
      for (let k = 0; k < 4; k++) g.box(cream, x - 1.228 + 0.81 * k, 1.679, -2.468, 0.05, 1.126, 0.057)
      for (let k = 0; k < 8; k++)
        g.box(
          k % 2 === 0 ? cream : j % 2 === 0 ? teal : red,
          x - 1.572 + 0.45 * k,
          2.216,
          -2.505,
          0.449,
          0.25,
          0.072,
        )
    }
    // Leave space between the deck and the floor of a swinging cabin.
    const axleHeight = 10.045
    const startWheel = g.pos.length / 3
    for (let s of pair)
      for (let x of [-4.33, 4.33]) {
        g.rod('793a34', [x, 0.462, s * 1.82], [0, axleHeight, s * 1.03], 0.26, 0.224)
        g.rod(cream, [x * 0.8, 0.462, s * 1.85], [0, axleHeight, s * 1.06], 0.074, 0.095, 6)
      }
    const p = (a: number, r: number, z = 0): P => [sin(a) * r, axleHeight + cos(a) * r, z]
    for (let j = 0; j < 48; j++) {
      const a = (tau * j) / 48,
        b = a + tau / 48
      mode(10, () => {
        for (let s of pair) {
          g.rod(cream, p(a, 8, s * 0.84), p(b, 8, s * 0.84), 0.094, 0.094, 6, false)
          g.rod('88483b', p(a, 7.37, s * 0.84), p(b, 7.37, s * 0.84), 0.096, 0.096, 6, false)
          g.rod(
            cream,
            p(a, j % 2 ? 8 : 7.37, s * 0.84),
            p(b, j % 2 ? 7.37 : 8, s * 0.84),
            0.041,
            0.041,
            4,
            false,
          )
        }
        if (j % 3 === 0) {
          for (let s of pair) {
            g.rod(
              j % 4 === 0 ? cream : '713e34',
              [0, axleHeight, s * 0.849],
              p(a, 7.42, s * 0.84),
              0.063,
              0.061,
              5,
              false,
            )
            g.rod('575150', p(a, 0.438, s * 0.867), p(b, 7.42, s * 0.839), 0.027, 0.023, 4, false)
          }
        }
        if (j % 3 === 0) g.rod('884960', p(a, 8, -0.871), p(a, 8, 0.871), 0.078, 0.078, 6)
      })
      mode(9, () => {
        const c = [gold, 'f95685', '64fff3', 'fff7b2'][Math.floor(j / 3) % 4]
        g.rod(c, p(a, 7.969, -0.91), p(b, 7.969, -0.91), 0.082, 0.082, 6, false)
        const v = p(a, 7.364, -0.949)
        g.ball('ffe48b', v[0], v[1], v[2], 0.109, 0.109, 0.104, 6, 4)
        if (j % 3 === 0) g.rod(c, p(a, 1.362, -0.13), p(a, 7.347, -0.13), 0.089, 0.066, 6, false)
      })
      // Each suspension sits on a crossbar. The cup, canopy, seat and
      // windshield share its pivot, but do not spin with the rim.
      if (j % 3 === 0)
        mode(11 + j / 4, () => {
          const x = sin(a) * 8,
            h = axleHeight + cos(a) * 8
          const paint = ['ce4931', '2c84a1', 'dc9137', 'a44234', '1d717b', 'cc5736', '4376ab', 'dd8933'][
            (j / 3) % 8
          ]
          g.cyl('3c3a36', x, h - 1.228, 0, 0.506, 0.089, 0.549, 10)
          g.cyl(paint, x, h - 0.987, 0, 0.537, 0.46, 0.771, 12)
          g.cyl('ebceb0', x, h - 0.759, 0, 0.767, 0.061, 0.783, 12)
          g.cyl(tone(paint, 0.66), x, h - 0.714, 0, 0.789, 0.058, 0.789, 12)
          g.cyl('253435', x, h - 0.469, 0, 0.613, 0.451, 0.532, 10)
          g.cyl('6d5039', x, h - 0.219, 0, 0.77, 0.057, 0.77, 12)
          g.cyl(paint, x, h - 0.124, 0, 0.789, 0.175, 0.391, 12)
          g.cyl('c6a579', x, h - 0.027, 0, 0.381, 0.043, 0.382, 10)
          for (const s of pair) {
            g.rod(
              'd5c9b3',
              [x + 0.518 * s, h - 0.715, -0.438],
              [x + 0.463 * s, h - 0.172, -0.441],
              0.042,
              0.042,
              4,
              false,
            )
            g.rod('777068', [x, h, -0.759 * s], [x, h - 0.715, -0.772 * s], 0.047, 0.044, 5, false)
            g.box('a8bfbb', x + s * 0.248, h - 0.486, -0.559, 0.306, 0.351, 0.044)
            g.ball('413931', x + s * 0.233, h - 0.547, -0.588, 0.106, 0.133, 0.079, 6, 4)
            g.ball('4c4941', x + s * 0.24, h - 0.699, -0.594, 0.149, 0.124, 0.103, 6, 4)
          }
        })
    }
    g.rod('9d5750', [0, axleHeight, -1.14], [0, axleHeight, 1.03], 1.22)
    mode(2, () => g.rod('ffcf4a', [0, axleHeight, -1.27], [0, axleHeight, -1.13], 1.082, 1.082, 24))
    g.rod('b44364', [0, axleHeight, -1.32], [0, axleHeight, -1.25], 0.89, 0.89, 24)
    for (let j = 0; j < 5; j++)
      mode(3, () =>
        g.face(
          cream,
          [
            p((tau * (j - 1)) / 5, 0.317, -1.37),
            p((tau * j) / 5, 0.85, -1.37),
            p((tau * (j + 1)) / 5, 0.317, -1.37),
          ],
          [0, 0, -1],
        ),
      )
    mode(2, () => g.rod(gold, p(0, 0, -1.393), p(0, 0, -1.345), 0.34, 0.34, 12))
    // Encode the vertex relative to either the axle or a suspension pin.
    // The alpha slot holds 11 + 12 * (angle / tau) for each cabin.
    const scale = 0.789
    const hub = g.point([0, axleHeight, 0]),
      axis = g.dir([1, 0, 0])
    for (let j = startWheel; j < g.pos.length / 3; j++) {
      const x = j * 3,
        y = x + 1,
        z = x + 2
      const u = g.pos[x] - hub[0],
        v = g.pos[y] - hub[1],
        w = g.pos[z] - hub[2]
      g.pos[x] = hub[0] + u * scale
      g.pos[y] = hub[1] + v * scale - (axleHeight - 0.469) * (1 - scale)
      g.pos[z] = hub[2] + w * scale
      const type = g.col[j * 4 + 3]
      if (type < 8.5) continue
      const a = ((type - 11) * tau) / 12
      const radius = type > 10.5 ? 8 : 0
      g.uv[j * 2] = (u * axis[0] + w * axis[2] - sin(a) * radius) * scale
      g.uv[j * 2 + 1] = (v - cos(a) * radius) * scale
    }
  })

  // Yachts have split, bowed sails, open cockpits, rigging and painted hulls.
  // Pass the mooring through the spare UV pair so each boat can rock as a unit.
  ;[
    [-34, 33, 1.08],
    [-23, 42, 0.81],
    [-12.7, 66, 0.77],
    [-7.6, 91, 0.93],
    [2.5, 73, 0.74],
    [12, 69, 0.58],
    [-41, 58, 0.92],
  ].forEach(([x, z, k], i) => {
    const start = g.pos.length / 3,
      paint = [red, teal, 'e5584e', 'ec9455', '1db6c1', 'e44d71', gold][i]
    mode(41 + i, () =>
      g.at(x, 0, z, rand() * 0.65 - 0.36, () => {
        const v = (x: number, y: number, d = 0): P => [x * k, y * k, d * k]
        const faces = (points: P[], color: string, n?: P) => g.face(color, points, n)
        for (let s of pair) {
          const row = (t: number, u: number, b: number, q: number): P[] => [
            v(-1.97 * t, u, b * s),
            v(0.7 * t, u, q * s),
            v(1.63 * t, u, q * s * 0.72),
            v(2.27 * t, u, 0),
          ]
          const hull = [
            row(0.81, -0.38, 0.2, 0.26),
            row(0.98, 0.035, 0.43, 0.59),
            row(1, 0.15, 0.44, 0.61),
            row(1.036, 0.357, 0.45, 0.64),
          ]
          for (let n = 0; n < 3; n++)
            for (let j = 0; j < 3; j++)
              faces(
                [hull[n][j], hull[n][j + 1], hull[n + 1][j + 1], hull[n + 1][j]],
                n === 0 ? paint : n === 1 ? navy : cream,
                [0, 0.09, s],
              )
          for (let j = 0; j < 3; j++) g.rod('ffc27e', hull[3][j], hull[3][j + 1], 0.033, 0.033, 5)
          for (let j = 0; j < 3; j++)
            g.box(blue, (-0.63 + 0.42 * j) * k, 0.249 * k, 0.56 * k * s, 0.268 * k, 0.101 * k, 0.05 * k)
        }
        g.box('a86450', -0.215 * k, 0.353 * k, 0, 3.54 * k, 0.046 * k, 0.855 * k)
        g.rod(navy, v(0, 0.35), v(0, 4.96), 0.029 * k, 0.018 * k, 6)
        g.rod(navy, v(0, 0.61), v(-1.79, 0.53), 0.046, 0.026, 6)
        g.rod('e1c4a4', v(-1.96, 0.355), v(0, 4.75), 0.013, 0.013, 4)
        g.rod('e1c4a4', v(2.1, 0.355), v(0, 4.23), 0.013, 0.013, 4)
        g.face(paint, [v(0, 4.91), v(-0.887, 4.77), v(0, 4.58)])
        for (let s of pair) {
          const sail = (u: number, t: number) =>
            v(
              s * (0.055 + u * (s < 0 ? 1.596 : 1.9) * (1 - t)),
              (s < 0 ? 4.38 : 3.74) * t + (0.651 + 0.078 * u) * (1 - t),
              -0.319 * sin(u * piValue) * (1 - t),
            )
          const piValue = tau * 0.5
          for (let j = 0; j < 5; j++)
            for (let h = 0; h < 9; h++) {
              const a = j / 5,
                b = (j + 1) / 5,
                c = h / 9,
                d = (h + 1) / 9
              const color = s < 0 ? (h === 2 || h === 4 ? cream : paint) : h === 0 ? paint : cream
              const pts = [sail(a, c), sail(b, c), sail(b, d), sail(a, d)]
              const m = (a + b - 1) * 0.52 * s
              faces(pts, tone(color, 1 - 0.16 * a), [m, 0.073, -1])
            }
        }
      }),
    )
    for (let n = start; n < g.pos.length / 3; n++) {
      g.uv[n * 2] = x
      g.uv[n * 2 + 1] = z
    }
  })
  for (let j = 0; j < 9; j++)
    mode(25 + j, () => {
      for (const s of pair) {
        g.face(
          'fcf6e2',
          [
            [0, 0, 0],
            [s * 0.38, 0.123, 0.01],
            [s * 0.589, 0.043, -0.161],
            [s * 0.21, -0.019, -0.154],
          ],
          [0, 0.5, -1],
        )
        g.face(
          '473856',
          [
            [s * 0.38, 0.123, 0.01],
            [s * 0.781, -0.053, -0.183],
            [s * 0.589, 0.043, -0.161],
          ],
          [0, 0.5, -1],
        )
        g.face(
          'ece3cf',
          [
            [0, 0, -0.099],
            [0, 0, -0.363],
            [s * 0.167, 0.028, -0.333],
          ],
          [0, 0.5, -1],
        )
      }
      g.ball('eee2d6', 0, -0.01, 0, 0.062, 0.058, 0.203, 7, 5)
      g.ball('f9ecd4', 0, 0.034, 0.132, 0.066, 0.059, 0.091, 6, 4)
      g.rod(gold, [0, 0.027, 0.207], [0, 0.023, 0.32], 0.034, 0.006, 5)
    })
  const horizonMat = shader(scene, 'Ferne', 'COAST')
  g.mesh(scene, 'Küste', horizonMat).freezeWorldMatrix()
  return horizonMat
}
