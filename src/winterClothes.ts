import type { Outfit } from './guestWardrobe'
import { Figure, joint } from './guestForm'
import { HeroModel, joint as B } from './heroModel'
import { sin, cos, tau, type P } from './geo'

// The head joint drives the wool cap in both the facial rig and the ragdoll.
// Reserve UV rows 28–31 for the seasonal mesh strips and their materials.
export function santa(g: Figure, d: Outfit, far = false) {
  if (!(d.hat === 'beanie' || (d.hat === 'none' && d.haircut !== 4))) return
  const n = far ? 7 : 13,
    s = d.i % 2 ? 1 : -1,
    wool = d.i % 5 ? (d.i % 3 ? 'ad2032' : '871f31') : '195944'
  g.use(28, joint.hat).skin(
    wool,
    [
      [1.059, 0.063, 0.078, -0.009, 0, 0.61],
      [1.088, 0.064, 0.078, -0.009, 0, 0.8],
      [1.11, 0.062, 0.07, -0.009],
      [1.158, 0.048, 0.045, -0.012, s * 0.017, 0.92],
      [1.194, 0.024, 0.021, -0.014, s * 0.048],
      [1.198, 0.011, 0.012, -0.015, s * 0.061],
    ],
    n,
    1,
    0.021,
  )
  g.rod(wool, [s * 0.048, 1.173, -0.012], [s * 0.101, 1.122, -0.031], 0.029, 0.009, n)
  g.use(29).ball('fff4d8', s * 0.101, 1.117, -0.032, 0.023, 0.025, 0.023, n, far ? 4 : 6)
  g.skin(
    'fff5dc',
    [
      [1.043, 0.056, 0.073, -0.006, 0, 0.62],
      [1.053, 0.066, 0.081, -0.006],
      [1.076, 0.067, 0.081, -0.007],
      [1.087, 0.06, 0.076, -0.008, 0, 0.86],
    ],
    n,
    0.96,
    0.027,
    // Lift the front edge clear of the eyelids and keep the sides snug.
    (p, a) => (p[1] += 0.017 * Math.max(0, cos(a)) + s * 0.004 * sin(a)),
  )
}

export function wrapped(g: HeroModel) {
  const y = g.leaf ? 1.116 : 1.886,
    r = g.leaf ? 0.236 : 0.369
  g.bone = B.spine
  const w = 0.193
  g.surface(28, () =>
    g.grid(
      64,
      14,
      (u, v) => {
        const a = u * tau,
          b = v * tau
        const radius = r + cos(b) * 0.042 + 0.009 * sin(3 * b + sin(5 * a))
        return [sin(a) * radius, y + w * 0.5 * sin(b) + 0.03 * sin(a + 0.45), cos(a) * radius]
      },
      'aa2130',
      1,
      true,
      (u, v) => [u, v],
    ),
  )
  // Two hanging scarf ends and fringe. Leave the stamp on the paper visible.
  for (const s of [-1, 1]) {
    const len = (s < 0 ? 0.524 : 0.377) * (g.leaf ? 0.85 : 1)
    const pos = (u: number, t: number): P => [
      -r * 0.87 - 0.08 * sin(t * 2.39) + (0.5 - u) * 0.13 + 0.042 * s,
      y - t * len + 0.046 * u - 0.023,
      -0.178 - 0.099 * t + 0.024 * cos(5.3 * t) + 0.039 * s + 0.04 * u,
    ]
    g.surface(28, () =>
      g.grid(
        9,
        24,
        pos,
        (u, v) => (v > 0.79 && v < 0.87 ? 'ffefca' : u < 0.1 || u > 0.9 ? '801627' : 'a92030'),
        1,
        false,
        (u, v) => [u, v],
      ),
    )
    for (let j = 0; j < 9; j++) {
      g.surface(29, () =>
        g.rod('f2e0bd', pos(j / 8, 1), pos(j / 8, 1.1 + 0.024 * cos(j * 2.43)), 0.006, 0.004, 4),
      )
    }
  }
  g.surface(28, () => g.ball('ac1329', -r * 0.822, y - 0.012, -r * 0.64, 0.112, 0.112, 0.089, 12, 8))
  g.surface(30, () => {
    g.ball('dc9227', -r * 0.903, y - 0.101, -r * 0.82, 0.053, 0.063, 0.054, 12, 8)
    g.cyl('ffc049', -r * 0.903, y - 0.133, -r * 0.82, 0.057, 0.017, 0.056, 14)
  })
  if (!g.leaf) return
  // A string of miniature lights follows the fronds as they flex.
  for (const s of [-1, 1]) {
    g.bone = s * B.blade
    const point = (t: number): P => [
      s * t * 0.756,
      2.088 - 0.273 * t - 0.233 * sin(t * 3.1),
      -0.236 + 0.079 * t,
    ]
    g.surface(28, () => g.line('243a28', point, 0.006, 19, 4))
    for (let j = 1; j <= 7; j++) {
      const [x, h, z] = point(j / 7)
      g.surface(31, () =>
        g.ball(['ffbd44', 'ff392a', 'ffca65', '50dbab'][j % 4], x, h - 0.019, z, 0.022, 0.032, 0.022, 8, 4),
      )
    }
  }
  g.bone = B.spine
}
