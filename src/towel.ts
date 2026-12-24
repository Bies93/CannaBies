import { HeroModel, joint as B, curve, lerp } from './heroModel'
import { armJoints, facePivot, lipReach } from './heroSkeleton'
import { sin, cos, pi, tau, type P } from './geo'

// The two broad faces share a continuous folded crown. Individual edge
// strips close the hems, so the towel has thickness from every camera angle.
const white = 'fbf5eb',
  blue = '9299ed'
function cloth(g: HeroModel) {
  const front = (u: number, v: number, offset = 0): P => {
    const a = 2 * u - 1
    const t = 1 - v
    const w = 0.557 + 0.046 * cos(v * 5.7) - 0.033 * Math.sin(pi * v)
    const fold = 0.038 * sin(11 * u + v * 1.4) + 0.011 * cos(24 * u + v)
    const x = a * w + 0.038 * sin(v * 6.28) - 0.028 * t
    const y = 0.42 + 1.93 * v + 0.063 * a * a * t - 0.017 * cos(9 * u) * t + 0.019 * sin(5 * u) * v
    const z = 0.209 + fold * (0.52 + 0.48 * a * a) - 0.087 * a * a + 0.023 * cos(v * 11) + offset
    return [x, y, z]
  }
  const flap = (u: number, v: number, offset = 0): P => {
    const p = front(u, 1, offset)
    const b = Math.min(1, v / 0.62),
      theta = b * pi
    const tail = Math.max(0, v - 0.62) / 0.38
    const a = 2 * u - 1
    return [
      p[0] + (0.043 * a - 0.083) * v,
      p[1] + (0.153 + offset) * sin(theta) - tail * (0.217 + 0.04 * cos(9 * u)),
      p[2] - (0.161 + offset) * (1 - cos(theta)) - 0.061 * tail * tail + 0.044 * v * sin(u * 11),
    ]
  }
  g.bone = B.spine
  g.surface(32, () => {
    for (const inner of [false, true]) {
      const inset = inner ? -0.045 : 0
      g.grid(42, 38, (u, v) => front(u, v, inset), inner ? '747fcd' : blue, inner ? -1 : 1)
      g.grid(
        42,
        19,
        (u, v) => flap(u, v, inset),
        inner ? '6570bd' : '848ddb',
        inner ? -1 : 1,
        false,
        (u, v) => [u, 1 + v * 0.34],
      )
    }
    for (const side of [0, 1]) {
      const sign = side ? 1 : -1
      for (const path of [front, flap]) {
        g.grid(
          4,
          26,
          (u, v) => {
            const p = path(side, v, -0.045 * (1 - u))
            p[0] += sign * 0.013 * sin(pi * u)
            return p
          },
          '848bd7',
          -sign,
          false,
          (_, v) => [side, path === front ? v : 1 + v * 0.34],
        )
      }
      g.stitches('afb9f9', (t) => front(side ? 0.988 : 0.012, t, 0.002), 94, 0.0023)
    }
    g.grid(
      42,
      3,
      (u, v) => front(u, 0, -0.045 * v),
      '7c84c9',
      -1,
      false,
      (u) => [u, 0],
    )
    g.grid(
      42,
      3,
      (u, v) => flap(u, 1, -0.045 * v),
      '7d89db',
      1,
      false,
      (u) => [u, 1.34],
    )
    for (const h of [0.014, 0.028, 0.132, 0.231, 0.804, 0.884])
      g.line('a7afff', (t) => front(t, h, 0.001), 0.003, 34)
  })
  // The inside of the hanging towel falls behind the legs. It has its own
  // wind displacement and the same woven border as the front.
  g.surface(32, () => {
    const back = (u: number, v: number): P => {
      const top = flap(u, 0.62, -0.003)
      return [
        top[0] + 0.034 * sin(v * 6.28),
        top[1] - (1 - v) * (1.875 + 0.04 * sin(8 * u)),
        top[2] - 0.054 * (1 - v) + 0.048 * sin(10 * u + v) * (1 - v),
      ]
    }
    g.grid(34, 26, back, '818de3', -1)
    g.line('8c95df', (u) => back(u, 0), 0.012, 31)
    for (const s of [0, 1]) g.line('7e88d4', (v) => back(s, v), 0.012, 24)
  })
}

function expression(g: HeroModel) {
  // Ellipsoids form the eyeballs. Eyelids, veins and the wandering pupils
  // are shaded in bind space and stay attached as the cloth sways.
  for (const s of [-1, 1]) {
    g.surface(33, () => g.ball('ffe0cd', s * 0.115, 1.777, 0.238, 0.122, 0.184, 0.078, 32, 20))
    g.surface(34, () => {
      g.line('262138', (u) => [s * (0.057 + 0.174 * u), 2.032 - 0.062 * u, 0.24 - 0.009 * u], 0.012, 9, 7)
      g.line(
        '413452',
        (u) => [s * (0.063 + 0.131 * u), 1.575 - 0.019 * sin(pi * u), 0.239],
        (t) => 0.002 + 0.004 * sin(pi * t),
        15,
      )
    })
  }
  g.surface(36, () => {
    g.ball('261b31', 0, 1.399, 0.263, 0.067, 0.041, 0.019, 26, 13)
    for (const side of [-1, 1]) g.tab('fff5de', side * 0.014, 1.418, 0.282, 0.024, 0.016, 0.005, 0.5, 9)
    g.ball('c26975', 0.006, 1.378, 0.276, 0.034, 0.01, 0.004, 12, 6)
  })
  // Lip pivots to the same contact ring as the glass during the ritual.
  g.bone = 8.5
  g.surface(36, () =>
    g.grid(
      36,
      8,
      (u, v) => {
        const a = u * tau,
          r = 0.067 + 0.034 * v
        return [r * cos(a), 1.399 + r * sin(a), facePivot - 0.054 + v * (lipReach + 0.054)]
      },
      '3d2943',
      1,
      true,
    ),
  )
  g.bone = B.spine
}

// Same hand geometry in the first-person rig and on the world model.
export function towelHand(g: HeroModel, digit: HeroModel, s: number) {
  g.bone = s * B.hand
  g.surface(37, () => {
    g.ball(white, 0, -0.083, 0, 0.088, 0.123, 0.056, 16, 10)
    g.bone = s * B.thumb
    g.line(
      white,
      (t) =>
        curve(
          [-s * 0.05, -0.067, 0],
          [-s * 0.16, -0.062, 0.003],
          [-s * 0.173, -0.111, 0.05],
          [-s * 0.168, -0.156, 0.062],
          t,
        ),
      (t) => 0.039 - 0.021 * t,
      9,
      9,
    )
    g.ball(white, -s * 0.168, -0.156, 0.062, 0.017, 0.019, 0.018)
  })
  g.bone = s * B.hand
  digit.surface(37, () => {
    for (let i = 0; i < 4; i++) {
      digit.bone = s * (B.index + i)
      const x = s * (i - 1.5) * 0.043
      const end: P = [1.54 * x, -0.331 + 0.022 * Math.abs(i - 1.3), 0.038]
      digit.line(
        white,
        (t) => curve([x, -0.137, 0], [x * 1.19, -0.19, -0.023], [1.45 * x, -0.294, -0.017], end, t),
        (t) => 0.027 - 0.01 * t,
        9,
        8,
      )
      digit.ball(white, ...end, 0.017, 0.019, 0.017)
    }
  })
}
export function towelBody(g: HeroModel) {
  cloth(g)
  expression(g)
  for (const s of [-1, 1]) {
    const { wrist, shoulder, elbow } = armJoints(false, s, true)
    g.surface(37, () => {
      g.bone = s * B.arm
      g.rod(white, shoulder, elbow, 0.053, 0.041, 20)
      g.ball(white, ...shoulder, 0.06, 0.062, 0.061, 12, 7)
      g.bone = s * B.fore
      g.ball(white, ...elbow, 0.041, 0.041, 0.041, 12, 7)
      g.rod(white, elbow, wrist, 0.041, 0.049, 20)
      g.bone = s * B.shin
      g.grid(
        16,
        14,
        (u, v) => {
          const a = tau * u,
            r = 0.044 + 0.017 * v + 0.009 * cos(7 * v)
          return [s * 0.206 + sin(a) * r, 0.094 + 0.749 * v, cos(a) * r]
        },
        white,
        1,
        true,
      )
    })
    g.bone = s * B.fore
    const at = (u: number) => lerp(elbow, wrist, u)
    g.surface(32, () => g.rod(blue, at(0.628), at(0.956), 0.056, 0.058, 20))
    g.surface(37, () => {
      for (const u of [0.688, 0.786]) g.rod(white, at(u), at(u + 0.045), 0.058, 0.058, 20)
    })
    g.at(...wrist, s * 0.071, () => towelHand(g, g, s))
    g.bone = s * B.boot
    g.surface(35, () => {
      g.ball('ffc326', 0.21 * s, 0.089, 0.021, 0.089, 0.088, 0.121, 20, 10)
      g.ball('ffbe15', 0.255 * s, 0.062, 0.089, 0.159, 0.059, 0.139, 22, 10)
    })
  }
  // A small holiday bow leaves the top fold and the eyes visible.
  g.bone = B.spine
  g.surface(28, () => {
    for (const s of [-1, 1]) g.ball('bf2434', 0.421 + 0.064 * s, 2.273, 0.202, 0.078, 0.064, 0.043, 15, 8)
  })
  g.surface(30, () => g.ball('f6c461', 0.421, 2.273, 0.248, 0.041, 0.041, 0.039, 12, 8))
}
