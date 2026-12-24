import { santa } from './winterClothes'
import { equipment } from './guestTrades'
import { type P, tone } from './geo'
import { Figure, type Slice, joint as B, material as M, sides } from './guestForm'
import { clothes } from './guestWardrobe'

// A shadow texel at tier 3 covers about 2.3 cm of the world. The silhouettes
// keep joint centres, hem lengths and headgear, without animating every stitch
// twice. The exact same rig and uniforms also drive this model in the distance.
export function silhouette(id: number) {
  const g = new Figure(),
    d = clothes(id)
  const { top, bottom, skin, locks, shoulders, width, deep } = d
  const waist = 0.106 * width
  const hem = d.cut === 'tank' && d.female ? 0.657 : d.sleeve ? 0.578 : 0.593
  g.use(d.linen, B.chest).skin(
    bottom,
    [
      [0.543, waist * 0.73, 0.047, -0.007],
      [0.578, waist, 0.073, -0.006],
      [hem + 0.011, waist * 0.954, 0.064, -0.004],
    ],
    8,
    0.85,
  )
  g.use(d.fabric).skin(
    top,
    [
      [hem, waist * 1.087, 0.077],
      [0.698, waist * (d.sleeve ? 1.13 : 0.986), 0.073 * deep],
      [0.823, 0.13 * width, 0.083 * deep, 0.007],
      [0.902, shoulders, 0.069 * deep, -0.006],
      [0.949, 0.05, 0.043, -0.004],
    ],
    9,
    0.879,
  )
  g.use(M.skin, B.neck).skin(
    skin,
    [
      [0.922, 0.048, 0.048],
      [0.994, 0.037, 0.039, 0.006],
    ],
    7,
  )
  for (const s of sides) {
    const x = 0.056 * s
    const color = d.short ? skin : bottom
    const thick = d.short ? 0.977 : d.loose ? 1.33 : 1.074
    const knee: Slice = [0.317, 0.036 * thick, 0.041 * thick, 0.003, x]
    const hemY = d.short ? (d.lower === 'running' ? 0.424 : 0.348) : 0.316
    const leg: Slice[] = [
      [0.059, 0.024 * thick, 0.029 * thick, -0.002, x],
      [0.168, 0.032 * thick, 0.034 * thick, -0.007, x],
      [0.241, 0.037 * thick, 0.041 * thick, -0.008, x],
      knee,
    ]
    if (d.short) leg.push([hemY + 0.009, 0.043, 0.049, 0.004, x])
    g.use(d.short ? M.skin : d.linen, s * B.leg).skin(color, leg, 7)
    if (d.short)
      g.use(M.knit).skin(
        d.socks,
        [
          [0.043, 0.028, 0.028, 0, x],
          [0.111, 0.03, 0.033, -0.005, x],
        ],
        6,
      )
    g.use(d.linen).skin(
      bottom,
      [
        [hemY - 0.006, d.short ? 0.052 : 0.041 * thick, d.short ? 0.056 : 0.043 * thick, 0, x],
        [0.482, 0.055 * width, 0.061, -0.003, x],
        [0.562, 0.058 * width, 0.066, -0.006, x * 0.91],
        [0.59, 0.046, 0.054, -0.01, x * 0.906],
      ],
      7,
      0.87,
    )
    g.use(M.sole, s * B.shoe).skin(
      d.loose ? '574c40' : 'c2b9ae',
      [
        [0.001, 0.034, 0.079, 0.034, x],
        [0.019, 0.034, 0.079, 0.034, x],
      ],
      7,
      0.76,
    )
    g.use(M.leather).skin(
      d.shoe,
      [
        [0.018, 0.034, 0.081, 0.034, x],
        [0.043, 0.033, 0.072, 0.022, x],
        [0.077, 0.026, 0.037, -0.004, x],
      ],
      7,
      0.741,
    )
    const elbow = (shoulders + 0.016) * s
    const sleeve = d.tank ? 0.937 : d.sleeve ? 0.56 : 0.795
    const arm: Slice[] = [
      [0.546, 0.023, 0.024, 0.021, elbow * 1.107],
      [0.635, 0.028, 0.034, 0.002, elbow * 1.026],
      [0.712, 0.03, 0.029, -0.009, elbow],
      [0.793, 0.036, 0.038, -0.012, elbow],
      [0.892, 0.038, 0.042, -0.005, s * shoulders],
      [0.923, 0.023, 0.027, -0.004, s * shoulders],
    ]
    const clothed = arm.filter((a) => a[0] > sleeve)
    const bare = arm.filter((a) => a[0] <= sleeve)
    g.use(M.skin, s * B.arm)
    if (!d.tank) {
      bare.push([sleeve + 0.008, 0.03, 0.032, -0.004, elbow])
      g.use(d.fabric).skin(
        top,
        [
          [sleeve, 0.038, 0.039, -0.005, elbow],
          ...clothed.map<Slice>(([y, w, r, z, x]) => [y, w + 0.006, r + 0.008, z, x]),
        ],
        6,
      )
    }
    g.use(M.skin).skin(skin, bare, 6)
    g.ball(skin, elbow * 1.104, 0.51, 0.025, 0.026, 0.048, 0.035, 6, 4)
  }
  if (d.bag) {
    g.use(M.pack, B.pack).skin(
      d.bag,
      [
        [0.659, 0.074, 0.04, -0.109],
        [0.717, 0.101, 0.063, -0.112],
        [0.854, 0.097, 0.057, -0.104],
        [0.901, 0.079, 0.046, -0.093],
      ],
      8,
      0.61,
    )
    for (const s of sides) {
      const from: P = [0.081 * s, 0.901, -0.113],
        to: P = [0.083 * s, 0.922, 0.031]
      g.rod(d.bag, from, to, 0.017, 0.017, 5)
      g.rod(d.bag, to, [0.093 * s, 0.746, 0.055], 0.014, 0.009, 5)
    }
  }
  equipment(g, d, true)
  g.use(M.skin, B.head).skin(
    skin,
    [
      [0.965, 0.035, 0.038, 0.027],
      [1.005, 0.045, 0.06, 0.006],
      [1.068, 0.051, 0.062, 0.001],
      [1.114, 0.044, 0.055],
    ],
    8,
  )
  g.use(M.hair).skin(
    locks,
    [
      [1.024, 0.048, 0.04, -0.028],
      [1.079, 0.054, 0.065, -0.009],
      [1.116, 0.046, 0.047, -0.004],
      [1.135, 0.02, 0.026],
    ],
    8,
  )
  if (d.hat !== 'none') {
    const straw = d.hat === 'straw'
    g.use(straw ? M.straw : M.knit, B.hat).skin(
      d.cloth,
      [
        [1.078, 0.058, 0.074],
        [1.111, 0.056, 0.068],
        [1.133, 0.042, 0.045],
        [1.142, 0.02, 0.03],
      ],
      8,
    )
    if (d.hat !== 'beanie')
      g.skin(
        d.cloth,
        [
          [1.072, straw ? 0.099 : 0.058, straw ? 0.108 : 0.037, straw ? 0 : 0.068],
          [1.084, straw ? 0.098 : 0.055, straw ? 0.106 : 0.036, straw ? 0 : 0.069],
        ],
        9,
      )
  }
  if (d.hat === 'none' ? d.haircut === 0 : d.braid)
    g.use(M.hair, B.hair).rod(locks, [0, 1.083, -0.052], [0.012, 0.945, -0.16], 0.025, 0.013, 6)
  if (d.shades) g.use(M.lens, B.head).box('2a282a', 0, 1.045, 0.06, 0.086, 0.022, 0.02)
  else
    for (const s of sides)
      g.use(M.ink, B.head).box(tone(skin, 0.41), s * 0.021, 1.045, 0.064, 0.017, 0.009, 0.006)
  santa(g, d, true)
  return g
}
