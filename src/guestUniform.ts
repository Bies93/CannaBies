import { clamp, tone, type P } from './geo'
import { Figure, type Slice, joint as B, material as M, sides, ash, rubber, brass } from './guestForm'
import type { Outfit } from './guestWardrobe'

export function sneakers(g: Figure, d: Outfit, s: number) {
  const x = s * 0.056,
    c = d.shoe,
    leather = d.lower === 'utility' || d.lower === 'hike'
  const sole = leather ? '514942' : rubber,
    stitch = tone(sole, 1.14)
  g.use(M.sole, s * B.shoe)
  g.skin(
    '221f1c',
    [
      [0.001, 0.03, 0.067, 0.029, x, 0.73],
      [0.003, 0.033, 0.076, 0.032, x],
      [0.009, 0.034, 0.079, 0.034, x],
    ],
    12,
    0.64,
  )
  g.skin(
    sole,
    [
      [0.007, 0.034, 0.078, 0.034, x, 0.81],
      [0.012, 0.035, 0.081, 0.035, x],
      [0.021, 0.034, 0.079, 0.035, x],
    ],
    12,
    0.64,
    0,
    (p) => {
      p[1] += 0.008 * Math.max(0, (p[2] - 0.083) / 0.035)
    },
  )
  g.use(M.leather).skin(
    c,
    [
      [0.017, 0.034, 0.077, 0.034, x, 0.8],
      [0.026, 0.034, 0.077, 0.034, x],
      [0.036, 0.033, 0.075, 0.033, x],
      [0.042, 0.032, 0.066, 0.029, x],
      [0.051, 0.031, 0.047, 0.01, x],
      [0.069, 0.029, 0.037, -0.004, x],
      [leather ? 0.091 : 0.074, 0.028, 0.034, -0.004, x, 0.8],
      [leather ? 0.095 : 0.079, 0.023, 0.028, -0.004, x, 0.66],
    ],
    12,
    0.75,
  )
  const out = x + 0.033 * s
  g.use(M.trim).tape(
    leather ? tone(c, 1.37) : stitch,
    [
      [out, 0.034, -0.026],
      [out, 0.027, 0.008],
      [out, 0.038, 0.06],
    ],
    0.0033,
    [0, 1, 0],
  )
  for (let i = 0; i < 3; i++) {
    const y = 0.051 + i * 0.006,
      z = 0.064 - i * 0.011
    g.seam(
      tone(rubber, 0.75),
      [
        [x - 0.021, y - 0.004, z],
        [x, y + 0.002, z + 0.002],
        [x + 0.021, y - 0.004, z],
      ],
      0.0018,
    )
  }
  g.use(M.knit).box(tone(c, 1.54), x, 0.049, -0.041, 0.014, 0.026, 0.004)
}

function hemline(d: Outfit) {
  return d.cut === 'tank' && d.female ? 0.657 : d.sleeve ? 0.578 : 0.593
}

export function pants(g: Figure, d: Outfit) {
  const bottom = d.bottom,
    w = 0.105 * d.width,
    c = tone(bottom, 0.74)
  // The waistband tucks under a loose shirt. Taper hidden panels toward
  // the centreline before the femurs swing away from the torso.
  const hem = hemline(d)
  const tuck = (p: P) => {
    const k = hem > 0.64 ? 0 : clamp((p[1] - hem + 0.034) / 0.048)
    p[0] *= 1 - 0.235 * k
    p[2] *= 1 - 0.27 * k
  }
  // Match each upper leg to its own waistband cross section. A narrow
  // waist with an exposed belt otherwise left a flat cap on the thigh.
  const fitThigh = (p: P) => {
    const t = clamp((p[1] - 0.513) / 0.076)
    const r = Math.hypot(p[0] / (0.936 * w), (p[2] + 0.005) / 0.069)
    const scale = 1 - t * t * (3 - 2 * t) * (1 - 1 / Math.max(1, r))
    p[0] *= scale
    p[2] = (p[2] + 0.005) * scale - 0.005
    tuck(p)
  }
  g.use(d.linen, B.chest).skin(
    bottom,
    [
      [0.543, w * 0.68, 0.039, -0.005, 0, 0.865],
      [0.562, w * 0.98, 0.067, -0.007, 0, 0.924],
      [0.592, w * 1.005, 0.074, -0.005],
      [0.621, w * 0.982, 0.067, -0.006],
      [0.638, w * 0.94, 0.065, -0.005],
      [0.665, w * 0.91, 0.067, -0.004, 0, 0.72],
    ],
    15,
    0.82,
    0.026,
    tuck,
  )
  if (d.cut === 'tank' && d.female) {
    g.use(M.leather).skin(
      '4b3b2e',
      [
        [0.627, w * 0.996, 0.073, -0.005],
        [0.648, w * 0.99, 0.071, -0.004],
      ],
      14,
      0.789,
    )
    g.use(M.metal).box(brass, 0.002, 0.637, 0.067, 0.036, 0.021, 0.005)
    for (const s of sides) g.use(d.linen).box(c, s * w * 0.61, 0.636, 0.056, 0.012, 0.034, 0.008)
  }
  for (const s of sides) {
    const x = s * 0.056,
      h = d.lower === 'running' ? 0.441 : d.lower === 'denim' ? 0.409 : 0.353
    g.use(M.skin, s * B.leg)
    if (d.short) {
      const visible: Slice[] = [
        [0.048, 0.019, 0.023, -0.004, x],
        [0.081, 0.018, 0.021, -0.004, x, 0.88],
        [0.121, 0.02, 0.025, -0.006, x],
        [0.172, 0.028, 0.032, -0.009, x],
        [0.218, 0.034, 0.041, -0.013, x],
        [0.247, 0.034, 0.038, -0.012, x],
        [0.29, 0.026, 0.032, -0.006, x, 0.9],
        [0.302, 0.028, 0.032, 0, x],
        [0.314, 0.03, 0.034, 0.002, x],
        [0.322, 0.031, 0.035, 0.004, x],
        [0.335, 0.032, 0.034, 0.003, x],
        [0.349, 0.034, 0.035, 0.002, x],
        [0.396, 0.039, 0.041, 0.004, x],
        [0.452, 0.045, 0.055, 0.003, x, 0.71],
      ]
      const bare = visible.filter((row) => row[0] < h)
      bare.push([h + 0.011, 0.04, 0.044, 0.003, x, 0.77])
      g.skin(d.skin, bare, 14, 0.981, 0.005)
      const tip = d.i % 4 === 0 ? 0.178 : d.loose ? 0.142 : 0.103
      g.use(M.knit).skin(
        d.socks,
        [
          [0.051, 0.02, 0.026, -0.003, x],
          [0.088, 0.02, 0.025, -0.005, x, 0.88],
          [tip - 0.011, 0.021 + (tip - 0.1) * 0.123, 0.026 + (tip - 0.1) * 0.144, -0.006, x],
          [tip, 0.022 + (tip - 0.1) * 0.123, 0.026 + (tip - 0.1) * 0.144, -0.006, x],
        ],
        10,
        0.95,
        0.011,
      )
      g.use(d.linen).skin(
        bottom,
        [
          [h, 0.049, 0.056, 0.003, x, 0.67],
          [h + 0.008, 0.051, 0.056, 0.004, x],
          [h + 0.019, 0.049, 0.054, 0.003, x, 0.88],
          [h + 0.046, 0.05, 0.058, 0.004, x],
          [0.521, 0.054, 0.066, 0.002, x],
          [0.542, 0.056, 0.068, -0.002, x, 0.93],
          [0.574, 0.056, 0.069, -0.007, x],
          [0.608, 0.052, 0.059, -0.006, x],
        ],
        11,
        0.872,
        0.027,
        fitThigh,
      )
      if (!d.loose)
        g.use(M.trim).tape(
          tone(bottom, 1.34),
          [
            [x + s * 0.051, h + 0.002, 0.005],
            [x + s * 0.05, 0.48, 0.008],
            [x + s * 0.055, 0.536, 0.007],
          ],
          0.003,
          [0, 0, 1],
        )
    } else {
      const k = d.lower === 'tights' ? 0.819 : d.loose ? 1.13 : 1
      const leg: Slice[] = [
        [0.067, 0.032, 0.039, -0.002, x, 0.65],
        [0.087, 0.035, 0.042, -0.004, x],
        [0.103, 0.031, 0.038, -0.005, x, 0.75],
        [0.113, 0.036, 0.04, -0.003, x],
        [0.129, 0.032, 0.039, -0.004, x, 0.91],
        [0.17, 0.034, 0.041, -0.009, x],
        [0.235, 0.039, 0.046, -0.012, x],
        [0.263, 0.038, 0.044, -0.009, x],
        [0.289, 0.035, 0.045, 0.002, x, 0.75],
        [0.305, 0.039, 0.047, 0.002, x],
        [0.324, 0.039, 0.046, 0.006, x],
        [0.343, 0.037, 0.044, 0.002, x, 0.85],
        [0.36, 0.041, 0.046, 0.004, x],
        [0.389, 0.041, 0.047, 0.004, x],
        [0.451, 0.047, 0.056, 0.004, x],
        [0.513, 0.053, 0.065, 0.003, x, 0.98],
        [0.548, 0.056, 0.067, -0.003, x],
        [0.582, 0.054, 0.069, -0.007, x],
        [0.615, 0.054, 0.061, -0.009, x, 0.87],
      ]
      for (const row of leg)
        if (row[0] < 0.41) {
          row[1] *= k
          row[2] *= k
        }
      g.use(d.linen).skin(bottom, leg, 11, 0.872, d.lower === 'tights' ? 0.006 : 0.041, fitThigh)
      g.seam(
        c,
        [
          [x + s * 0.052, 0.534, 0.004],
          [x + s * 0.048, 0.452, 0.005],
          [x + s * 0.039 * k, 0.323, 0.012],
          [x + s * 0.035 * k, 0.294, 0.009],
          [x + s * 0.04 * k, 0.231, -0.007],
          [x + s * 0.034 * k, 0.172, -0.006],
          [x + s * 0.035 * k, 0.089, -0.002],
        ],
        0.0012,
      )
    }
    if (d.loose) {
      const ext = s * (0.103 + (d.short ? 0.003 : 0.001))
      g.use(M.canvas).skin(
        tone(bottom, 0.92),
        [
          [0.399, 0.005, 0.033, 0, ext, 0.65],
          [0.408, 0.009, 0.038, 0.002, ext],
          [0.47, 0.009, 0.038, 0.002, ext],
          [0.478, 0.006, 0.034, 0.002, ext, 0.78],
        ],
        8,
        0.44,
        0.03,
      )
      g.skin(
        tone(bottom, 1.12),
        [
          [0.455, 0.005, 0.038, 0.002, ext + s * 0.006],
          [0.481, 0.006, 0.038, 0.002, ext + s * 0.006],
        ],
        8,
        0.43,
      )
      g.use(M.metal).ball('544b3e', ext + s * 0.013, 0.463, 0.005, 0.0019, 0.0038, 0.0038, 6, 3)
    }
  }
}

function palm(g: Figure, d: Outfit, s: number, x: number) {
  // Bind the knuckles in a relaxed pose. In motion the same individual
  // digits fold against the thenar pad, and open when startled or lifted.
  g.use(M.skin).skin(
    d.skin,
    [
      [0.484, 0.008, 0.019, 0.01, x, 0.856],
      [0.49, 0.012, 0.024, 0.01, x],
      [0.505, 0.0145, 0.024, 0.009, x],
      [0.519, 0.012, 0.019, 0.007, x],
      [0.534, 0.012, 0.017, 0.004, x],
    ],
    10,
    0.906,
  )
  g.use(M.skin, s * B.digits)
  for (let j = 0; j < 4; j++) {
    const z = -0.0074 + j * 0.0112,
      w = [0.0051, 0.0058, 0.0061, 0.00572][j],
      length = [0.033, 0.043, 0.047, 0.042][j],
      fan = (j - 1.6) * 0.0029,
      left = x + s * 0.002
    g.skin(
      d.skin,
      [
        [0.49 - length, 0.42 * w, 0.43 * w, z + fan, left - s * 0.007, 0.82],
        [0.494 - length, 0.82 * w, 0.87 * w, z + fan, left - s * 0.006],
        [0.49 - 0.74 * length, 0.87 * w, 0.86 * w, z + fan * 0.82, left - s * 0.003, 0.91],
        [0.49 - 0.54 * length, 0.98 * w, 0.97 * w, z + fan * 0.55, left],
        [0.49 - 0.42 * length, 0.98 * w, 0.97 * w, z + fan * 0.42, left, 0.97],
        [0.489, 1.08 * w, 1.03 * w, z, left, 1.023],
        [0.497, 1.02 * w, w, z, left, 0.96],
      ],
      6,
      0.902,
    )
  }
  g.use(M.skin, s * B.arm)
  g.skin(
    d.light,
    [
      [0.479, 0.004, 0.004, 0.028, x - s * 0.021, 0.901],
      [0.483, 0.006, 0.006, 0.031, x - s * 0.02],
      [0.495, 0.007, 0.007, 0.033, x - s * 0.016, 0.879],
      [0.505, 0.008, 0.008, 0.028, x - s * 0.012],
      [0.517, 0.007, 0.007, 0.021, x - s * 0.007],
    ],
    7,
  )
  if (s < 0 && (d.stud || !!d.bag)) {
    g.use(M.leather).skin(
      '342e29',
      [
        [0.536, 0.019, 0.022, 0.005, x],
        [0.551, 0.019, 0.022, 0.005, x],
      ],
      9,
    )
    g.use(M.metal).rod('72706b', [x + s * 0.015, 0.544, 0.005], [x + s * 0.022, 0.544, 0.005], 0.012, 0.012, 9)
    g.use(M.lens).rod('282827', [x + s * 0.022, 0.544, 0.005], [x + s * 0.023, 0.544, 0.005], 0.01, 0.01, 8)
  }
}

export function arms(g: Figure, d: Outfit) {
  for (const s of sides) {
    const y = d.shoulders * s,
      x = y + s * 0.016,
      w = y + s * 0.019
    const arm: Slice[] = [
      [0.51, 0.012, 0.017, 0.005, w],
      [0.541, 0.015, 0.019, 0.004, w],
      [0.573, 0.017, 0.019, 0.002, w],
      [0.621, 0.022, 0.024, -0.002, x],
      [0.657, 0.026, 0.028, -0.005, x],
      [0.683, 0.026, 0.029, -0.007, x],
      [0.703, 0.023, 0.025, -0.009, x, 0.85],
      [0.716, 0.023, 0.026, -0.01, x],
      [0.728, 0.024, 0.027, -0.01, x],
      [0.742, 0.026, 0.027, -0.008, x],
      [0.778, 0.031, 0.032, -0.001, x - s * 0.005],
      [0.819, 0.033, 0.036, 0.001, x - s * 0.011],
      [0.848, 0.032, 0.036, -0.002, y, 0.89],
      [0.865, 0.039, 0.041, -0.003, y - s * 0.005],
      [0.887, 0.044, 0.044, -0.003, y - s * 0.006],
      [0.898, 0.045, 0.046, -0.004, y - s * 0.007],
      [0.908, 0.043, 0.042, -0.004, y - s * 0.009],
      [0.917, 0.039, 0.039, -0.005, y - s * 0.011],
      [0.926, 0.035, 0.034, -0.005, y - s * 0.017],
      [0.931, 0.028, 0.028, -0.005, y - s * 0.022],
      [0.935, 0.015, 0.023, -0.005, y - s * 0.031],
      [0.937, 0.006, 0.011, -0.005, y - s * 0.038],
    ]
    if (d.female)
      for (const row of arm) {
        row[1] *= 0.921
        row[2] *= 0.926
      }
    g.use(M.skin, s * B.arm).skin(
      d.skin,
      d.tank ? arm : arm.slice(0, d.sleeve ? 3 : 12),
      14,
      0.98,
      0.004,
      (p, a) => {
        if (p[1] > 0.842) {
          const t = clamp((p[1] - 0.842) / 0.09)
          const outside = clamp((s * p[0] - d.shoulders + 0.039) / 0.079)
          p[1] -= 0.014 * t * t * outside
          p[0] -= 0.004 * t * s * outside
        }
        const flex = Math.exp(-((p[1] - 0.797) ** 2) / 0.00155)
        p[2] += 0.0048 * flex * Math.max(0, Math.cos(a)) ** 2
      },
    )
    palm(g, d, s, w)
    if (s < 0 && (d.i % 3 === 0 || d.cut === 'tech' || d.rare)) {
      // Wristband and crystal. All parts move with the same forearm.
      g.use(M.leather, s * B.arm).rod('262327', [w, 0.536, 0.004], [w, 0.556, 0.003], 0.021, 0.022, 10)
      g.use(M.metal).ball(d.rare ? brass : '77716a', w - 0.019, 0.546, 0.004, 0.004, 0.014, 0.013, 9, 5)
      g.use(M.lens).ball('263940', w - 0.023, 0.546, 0.004, 0.002, 0.011, 0.01, 8, 4)
    } else if (s > 0 && d.i % 4 === 1) {
      for (const row of [0, 1, 2]) {
        const y = 0.527 + row * 0.009
        g.use(M.knit, s * B.arm).rod(
          [d.cloth, 'ddd1ac', d.top][row],
          [w, y, 0.004],
          [w, y + 0.006, 0.004],
          0.021,
          0.021,
          10,
        )
      }
    }
    if (d.tank) {
      if (!d.female && (d.i % 8 === 0 || d.i === 22 || d.i === 35)) {
        g.use(M.ink)
        g.skin(
          '53473b',
          [
            [0.789, 0.034, 0.034, -0.001, x - s * 0.006],
            [0.804, 0.035, 0.037, 0.001, x - s * 0.009],
          ],
          11,
        )
        g.skin(
          '584938',
          [
            [0.81, 0.035, 0.037, 0.001, x - s * 0.01],
            [0.815, 0.035, 0.038, 0.001, x - s * 0.011],
          ],
          11,
        )
      }
      continue
    }
    const sleeve: Slice[] = d.sleeve
      ? [
          [0.559, 0.023, 0.026, 0.001, w, 0.71],
          [0.574, 0.024, 0.027, 0.001, w],
          [0.587, 0.023, 0.024, 0.001, w, 0.8],
          [0.598, 0.028, 0.031, -0.001, x],
          [0.617, 0.026, 0.029, 0.001, x, 0.83],
          [0.663, 0.033, 0.036, -0.004, x],
          [0.695, 0.033, 0.035, -0.007, x, 0.76],
          [0.71, 0.031, 0.033, -0.006, x],
          [0.725, 0.035, 0.04, -0.009, x],
          [0.742, 0.031, 0.036, -0.009, x, 0.78],
          [0.782, 0.036, 0.039, -0.004, x - s * 0.004],
        ]
      : [
          [0.797, 0.04, 0.043, 0.001, x - s * 0.007, 0.76],
          [0.803, 0.042, 0.044, 0.002, x - s * 0.007],
          [0.812, 0.04, 0.042, 0.002, x - s * 0.008, 0.89],
        ]
    sleeve.push(
      [0.836, 0.04, 0.044, -0.001, y + s * 0.003],
      [0.863, 0.047, 0.05, -0.002, y - s * 0.004],
      [0.886, 0.05, 0.053, -0.003, y - s * 0.006],
      [0.902, 0.048, 0.051, -0.004, y - s * 0.008],
      [0.914, 0.045, 0.047, -0.004, y - s * 0.01],
      [0.923, 0.042, 0.043, -0.005, y - s * 0.014],
      [0.93, 0.032, 0.034, -0.005, y - s * 0.019],
      [0.935, 0.025, 0.026, -0.005, y - s * 0.027],
      [0.939, 0.009, 0.017, -0.005, y - s * 0.038],
    )
    // Taper the shoulder instead of ending in a spherical arm piece.
    // The top panels slope out from the collar, the cuff retains its cut.
    g.use(d.fabric).skin(d.top, sleeve, 16, 0.974, 0.02, (p, a) => {
      const t = clamp((p[1] - 0.812) / 0.087)
      const outer = clamp((Math.abs(p[0]) - d.shoulders + 0.041) / 0.084)
      const high = clamp((p[1] - 0.832) / 0.09)
      p[0] -= s * outer * t * 0.007
      p[1] -= outer * high * high * 0.018
      p[2] = (p[2] + 0.004) * (1 - 0.105 * t) - 0.004
      const fold = Math.sin(a * 2.7 + 136 * p[1] + d.i) + 0.42 * Math.cos(208 * p[1] - a * 3)
      const z = (0.00156 + (d.sleeve ? 0.0011 : 0)) * fold * (1 - high)
      p[2] += Math.cos(a) * z
      p[0] += Math.sin(a) * z
    })
  }
}

export function shirt(g: Figure, d: Outfit) {
  const w = d.width,
    m = d.deep,
    k = d.female ? 0.084 : 0.102
  const collar = d.cut === 'camp' || d.cut === 'flannel'
  const trim = tone(d.top, 0.72)
  const hem = hemline(d)
  const loose = d.sleeve ? 0.009 : d.tank ? -0.003 : 0.004
  const vest: Slice[] = [
    [hem, 0.113 + loose, 0.081 + loose, -0.003, 0, 0.78],
    [hem + 0.009, 0.115 + loose, 0.083 + loose, -0.003],
    [hem + 0.019, 0.11 + loose, 0.079 + loose, -0.003, 0, 0.872],
    [hem + 0.039, k + 0.007 + loose, 0.076 + loose, 0.002],
    [0.71, k + loose, 0.071 + loose, 0.002],
    [0.745, k + 0.004 + loose, 0.073 + loose, 0.003],
    [0.789, k + 0.012 + loose, 0.074 + loose, 0.001, 0, 0.9],
    [0.832, 0.12 + loose, 0.082 + loose, 0.002],
    [0.864, 0.123 + loose, 0.082 + loose, 0],
    [0.886, 0.126 + loose, 0.076 + loose, -0.003],
    [0.912, 0.134 + loose, 0.069 + loose, -0.004],
    [0.931, 0.128 + loose, 0.059 + loose, -0.006],
    [0.941, 0.108, 0.052, -0.008],
    [0.952, 0.064, 0.043, -0.006],
    [0.955, 0.038, 0.039, -0.006, 0, 0.84],
  ]
  for (const row of vest) {
    row[1] *= w
    row[2] *= m
  }
  const first = g.idx.length
  const draped: Slice[] = []
  for (let i = 0; i < vest.length; i++) {
    const [y, a, b, z] = vest[i],
      prev = vest[i - 1]
    if (i > 0 && y - prev[0] > 0.028) {
      for (const f of [0.333, 0.667])
        draped.push([
          prev[0] + (y - prev[0]) * f,
          prev[1] + (a - prev[1]) * f,
          prev[2] + (b - prev[2]) * f,
          (z || 0) * f + (prev[3] || 0) * (1 - f),
        ])
    }
    draped.push(vest[i])
  }
  g.use(d.fabric, B.chest).skin(d.top, draped, 24, 0.934, d.tank ? 0.009 : 0.021, (p, a, j) => {
    const y = p[1],
      front = Math.max(0, Math.cos(a))
    const fold = Math.sin(93 * y + 1.79 * Math.cos(3 * a + d.i)) + 0.42 * Math.cos(156 * y - 5 * a + d.i)
    const compression = Math.exp(-((y - 0.681) ** 2) / 0.006)
    p[2] += Math.cos(a) * fold * compression * 0.0037
    p[0] += Math.sin(a) * fold * compression * 0.0029
    if (d.female && p[2] > 0) p[2] += 0.01 * Math.exp(-((y - 0.833) ** 2) / 0.00155)
    const bulk = Math.max(0, d.width - 0.982) * 7
    const belly = bulk * Math.exp(-((y - 0.712) ** 2) / 0.0053)
    const shoulderFold = Math.exp(-((y - 0.851) ** 2) / 0.004)
    p[2] +=
      front * belly * 0.018 +
      Math.cos(a) * shoulderFold * 0.0021 * Math.sin(y * 105 + 7 * Math.cos(a * 2) + d.i)
    p[0] += Math.sin(a) * belly * 0.009
    if (j < 5) p[1] += 0.005 * Math.cos(a * 4 + d.i)
    if (y > 0.817) {
      const blend = Math.min(1, (y - 0.817) / 0.12)
      if (d.tank) p[0] *= 1 - 0.087 * blend
      p[1] -= 0.024 * blend * (Math.abs(p[0]) / 0.135) ** 2
      p[1] -= blend ** 3 * (collar ? 0.064 : 0.031) * front ** 5
    }
  })
  g.fitToShirt(first)
  g.use(M.knit).skin(
    trim,
    [
      [0.94, 0.047, 0.048, -0.006, 0, 0.788],
      [0.952, 0.047, 0.048, -0.006],
      [0.959, 0.039, 0.04, -0.006],
    ],
    18,
    0.952,
    0,
    (p, a) => (p[1] -= (collar ? 0.066 : 0.032) * Math.max(0, Math.cos(a)) ** 4),
  )
  if (collar || d.cut === 'jacket') {
    const center = draped.filter((v) => v[0] <= 0.886).map(([h, , z, f]): P => [0, h, z + (f || 0) + 0.0023])
    center.push([0, collar ? 0.89 : 0.917, 0.059])
    g.use(M.trim).tape(trim, center, 0.005)
    for (const s of sides) {
      g.use(d.fabric)
      const panel: P[] = [
        [s * 0.044, 0.951, 0.015],
        [s * 0.075, 0.929, 0.049],
        [s * 0.052, 0.89, 0.075],
        [s * 0.025, 0.916, 0.057],
      ]
      for (const pt of panel) pt[2] = g.fitted(pt[0], pt[1], pt[2], 0.0042)
      g.face(tone(d.top, 1.17), panel, [s * 0.22, 0.44, 0.9])
      g.seam(trim, [panel[1], panel[2], panel[3]], 0.0016)
    }
    for (const y of [0.691, 0.763, 0.825, 0.881]) {
      g.use(M.metal).ball(brass, 0, y, g.fitted(0, y, 0.077, 0.006), 0.0031, 0.0031, 0.002, 6, 3)
    }
  }
  if (!collar && !d.bag && (d.tank || d.i % 5 === 1)) {
    const chain: P[] = []
    for (let i = 0; i < 19; i++) {
      const a = i / 9 - 1
      const x = a * 0.047,
        y = 0.854 + 0.095 * Math.abs(a) ** 1.44
      chain.push([x, y, g.fitted(x, y, 0.043, 0.005)])
    }
    const finish = d.rare ? brass : '9c9487'
    g.use(M.metal, B.chest).seam(finish, chain, 0.0016)
    g.box(finish, 0, 0.845, g.fitted(0, 0.845, 0.084, 0.006), 0.013, 0.023, 0.003)
  }
  if (d.tank) {
    // Woven banding at the armholes.
    for (const s of sides)
      g.use(M.knit).seam(
        trim,
        [
          [s * 0.101 * w, 0.824, g.fitted(s * 0.101 * w, 0.824, 0.014)],
          [s * 0.097 * w, 0.887, g.fitted(s * 0.097 * w, 0.887, 0.031)],
          [s * 0.095 * w, 0.925, -0.006],
          [s * 0.09 * w, 0.886, -0.039],
        ],
        0.0036,
      )
  } else if (!d.bag) {
    g.use(M.trim).tape(
      tone(d.top, 0.74),
      [
        [-0.057, 0.86, 0.077],
        [-0.057, 0.874, 0.074],
      ],
      0.017,
    )
  }
}

export function backpack(g: Figure, d: Outfit) {
  const c = d.bag
  if (!c) return
  const dark = tone(c, 0.56),
    light = tone(c, 1.21),
    seat = '37342e'
  const chest = (d.sleeve ? 0.098 : 0.091) * d.deep + (d.female ? 0.011 : 0)
  for (const s of sides) {
    g.use(M.pack, B.chest)
    const band: P[] = [
      [s * 0.085, 0.713, 0.038],
      [s * 0.082, 0.734, 0.051],
      [s * 0.08, 0.751, 0.053],
      [s * 0.075, 0.772, chest - 0.028],
      [s * 0.073, 0.794, 0.069],
      [s * 0.072, 0.811, 0.075],
      [s * 0.071, 0.824, chest - 0.008],
      [s * 0.075, 0.843, 0.069],
      [s * 0.078, 0.867, chest - 0.014],
      [s * 0.081, 0.889, 0.063],
      [s * 0.082, 0.903, 0.056],
      [s * 0.082, 0.914, 0.046],
      [s * 0.082, 0.924, 0.031],
      [s * 0.081, 0.93, 0.025],
      [s * 0.081, 0.938, 0.013],
      [s * 0.081, 0.941, -0.011],
      [s * 0.077, 0.921, -0.061],
      [s * 0.067, 0.892, -0.092],
    ]
    g.tape(c, band, 0.0138)
    g.seam(
      dark,
      [
        [s * 0.085, 0.713, g.fitted(s * 0.085, 0.713, 0.037)],
        [s * (d.female ? 0.101 : 0.119) * d.width, 0.714, 0.017],
        [s * (d.female ? 0.102 : 0.119) * d.width, 0.719, -0.019],
        [s * (d.female ? 0.097 : 0.11) * d.width, 0.729, -0.052],
        [s * 0.082, 0.739, -0.093],
      ],
      0.006,
    )
    const tab = g.fitted(s * 0.073, 0.779, chest - 0.025, 0.007)
    g.use(M.trim).box(ash, s * 0.073, 0.779, tab, 0.024, 0.015, 0.007)
    g.use(M.metal).box('78756b', s * 0.073, 0.779, tab + 0.004, 0.016, 0.003, 0.004)
  }
  g.use(M.pack, B.pack).skin(
    c,
    [
      [0.658, 0.062, 0.032, -0.112, 0, 0.57],
      [0.667, 0.085, 0.044, -0.115, 0, 0.8],
      [0.69, 0.092, 0.057, -0.119],
      [0.77, 0.099, 0.063, -0.122],
      [0.827, 0.096, 0.06, -0.121],
      [0.882, 0.089, 0.056, -0.112],
      [0.914, 0.073, 0.043, -0.102],
      [0.923, 0.047, 0.033, -0.092],
    ],
    14,
    0.658,
    0.03,
  )
  g.use(M.leather).skin(
    seat,
    [
      [0.662, 0.074, 0.042, -0.113],
      [0.687, 0.092, 0.058, -0.118],
      [0.7, 0.094, 0.06, -0.119],
    ],
    14,
    0.657,
  )
  g.use(M.pack).skin(
    light,
    [
      [0.719, 0.067, 0.018, -0.177, 0, 0.67],
      [0.733, 0.072, 0.022, -0.179],
      [0.787, 0.069, 0.021, -0.18],
      [0.8, 0.06, 0.015, -0.176],
    ],
    12,
    0.58,
    0.013,
  )
  g.seam(
    dark,
    [
      [-0.064, 0.789, -0.197],
      [0, 0.791, -0.202],
      [0.064, 0.789, -0.197],
    ],
    0.0024,
  )
  g.use(M.metal).box(brass, -0.046, 0.783, -0.203, 0.006, 0.021, 0.004)
  g.use(M.leather).box(tone(c, 1.4), 0, 0.856, -0.18, 0.043, 0.026, 0.006)
  g.use(M.trim).box(dark, 0, 0.856, -0.184, 0.032, 0.017, 0.003)
  g.use(M.leather).seam(
    dark,
    [
      [-0.025, 0.91, -0.098],
      [-0.021, 0.941, -0.099],
      [0.022, 0.941, -0.099],
      [0.025, 0.91, -0.098],
    ],
    0.0048,
  )
  for (const s of sides) {
    g.use(M.trim).seam(
      dark,
      [
        [s * 0.088, 0.704, -0.152],
        [s * 0.09, 0.792, -0.164],
        [s * 0.08, 0.861, -0.157],
        [s * 0.061, 0.9, -0.146],
        [0, 0.913, -0.139],
      ],
      0.0038,
    )
    g.box(dark, s * 0.097, 0.78, -0.125, 0.009, 0.026, 0.059)
  }
  if (d.i % 3 === 1 || d.i === 2) {
    // Compression straps and buckles hold the extra climbing pocket in place.
    for (const s of sides) {
      const x = s * 0.05
      g.use(M.leather).tape(
        dark,
        [
          [x, 0.707, -0.184],
          [x, 0.721, -0.2],
          [x, 0.761, -0.204],
          [x, 0.799, -0.199],
          [x, 0.82, -0.184],
          [x, 0.868, -0.175],
          [x, 0.894, -0.151],
        ],
        0.006,
      )
      g.use(M.trim).box('252629', x, 0.772, -0.208, 0.018, 0.024, 0.004)
      g.use(M.metal).box('787268', x, 0.779, -0.211, 0.014, 0.003, 0.003)
    }
    g.use(M.pack).skin(
      light,
      [
        [0.851, 0.075, 0.028, -0.149, 0, 0.76],
        [0.858, 0.08, 0.031, -0.148],
        [0.876, 0.085, 0.033, -0.141],
        [0.902, 0.064, 0.03, -0.131],
      ],
      11,
      0.61,
      0.018,
    )
    g.use(M.leather).box(tone(c, 1.45), 0, 0.87, -0.177, 0.033, 0.014, 0.003)
  }
  if (d.i % 3 === 0 || d.i === 2) {
    g.use(M.metal).cyl('888781', 0.101, 0.757, -0.102, 0.017, 0.116, 0.017, 9)
    g.use(M.trim).cyl(ash, 0.101, 0.824, -0.102, 0.014, 0.017, 0.014, 8)
    g.use(M.pack).box(dark, 0.111, 0.739, -0.104, 0.021, 0.053, 0.048)
  }
}
