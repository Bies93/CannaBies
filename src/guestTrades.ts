import type { Outfit } from './guestWardrobe'
import { Figure, material as M, joint as B, sides } from './guestForm'
import type { P } from './geo'

// Keep the characteristic outline in the shadow / distant mesh. Small fittings
// stay on the main rig. No attachments require a separate draw or skeleton.
export function equipment(g: Figure, d: Outfit, far = false) {
  if (d.role === 'guest') return
  const dark = '302a28',
    metal = 'b9b19e'
  g.use(M.pack, B.chest)
  if (d.role === 'dock') {
    const band = d.i % 2 ? 'eb872c' : 'd6bc51'
    for (const s of sides) {
      const x = 0.072 * s * d.width
      const strap: P[] = [
        [x, 0.609, 0.056],
        [x, 0.69, 0.062],
        [x, 0.77, 0.073],
        [x, 0.83, 0.078],
        [x, 0.874, 0.061],
        [x, 0.921, 0.038],
        [x, 0.934, -0.004],
        [x, 0.92, -0.053],
        [x, 0.853, -0.079],
        [x, 0.794, -0.076],
        [x, 0.705, -0.068],
        [x, 0.616, -0.067],
      ]
      g.tape(band, strap, 0.025)
      if (!far) {
        g.use(M.trim).tape(
          'd0cfb6',
          strap.map(([x, y, z]) => [x, y, z + (z > 0 ? 0.004 : -0.004)]),
          0.009,
          [1, 0, 0],
          0.004,
        )
        g.use(M.leather, B.head).ball('282929', s * 0.056, 1.025, -0.007, 0.019, 0.035, 0.027, 7, 5)
        g.use(M.trim).ball(band, s * 0.068, 1.025, -0.007, 0.016, 0.028, 0.022, 7, 5)
        g.use(M.leather).seam(
          '332e29',
          [
            [s * 0.063, 1.027, -0.023],
            [s * 0.058, 1.043, -0.055],
            [s * 0.04, 1.054, -0.074],
            [0, 1.055, -0.084],
          ],
          0.0054,
        )
        g.use(M.pack, B.chest)
      }
    }
    return
  }
  if (d.role === 'rescue') {
    const c = 'd0381e'
    const a: P = [-0.122, 0.64, -0.122],
      b: P = [0.135, 0.878, -0.122]
    g.rod(c, a, b, 0.044, 0.048, far ? 5 : 10)
    if (far) return
    g.ball(c, ...a, 0.046, 0.048, 0.045, 7, 4)
    g.ball(c, ...b, 0.048, 0.05, 0.046, 7, 4)
    g.use(M.trim)
    for (const t of [0.18, 0.72]) {
      const at = (k: number): P => [a[0] + k * 0.257, a[1] + k * 0.238, a[2]]
      g.rod('e5d7b6', at(t), at(t + 0.092), 0.048, 0.049, 10, false)
    }
    g.use(M.pack).tape(
      '453330',
      [
        [-0.098, 0.626, 0.04],
        [-0.057, 0.704, 0.075],
        [0.005, 0.786, 0.094],
        [0.054, 0.867, 0.081],
        [0.087, 0.922, 0.04],
        [0.088, 0.934, -0.023],
        [0.091, 0.883, -0.114],
      ],
      0.011,
    )
    g.rod('523729', [-0.098, 0.626, 0.04], [-0.117, 0.641, -0.112], 0.009, 0.009, 5)
    g.use(M.metal).box(metal, 0.026, 0.824, g.fitted(0.026, 0.824, 0.089, 0.009), 0.021, 0.028, 0.012)
    return
  }
  const z = g.fitted(0, 0.745, 0.08, 0.019)
  g.use(M.leather).box('25242a', 0, 0.745, z, 0.114, 0.066, 0.048)
  g.rod('242326', [0, 0.746, z + 0.019], [0, 0.746, z + 0.067], 0.031, 0.028, far ? 5 : 10)
  if (far) return
  for (const s of sides) {
    const x = s * 0.059
    g.tape(
      dark,
      [
        [x, 0.76, z],
        [x, 0.813, 0.078],
        [x, 0.871, 0.067],
        [x, 0.906, 0.05],
        [x, 0.942, 0.016],
        [x * 0.74, 0.949, -0.042],
        [0, 0.939, -0.057],
      ],
      0.007,
    )
  }
  g.use(M.metal).box(metal, 0, 0.775, z, 0.114, 0.011, 0.05)
  g.box('474341', -0.008, 0.784, z, 0.039, 0.017, 0.041)
  g.box('cca55e', -0.039, 0.783, z + 0.006, 0.014, 0.009, 0.014)
  g.rod(metal, [0, 0.746, z + 0.055], [0, 0.746, z + 0.062], 0.029, 0.03, 10, false)
  g.use(M.lens).rod('2e6670', [0, 0.746, z + 0.066], [0, 0.746, z + 0.068], 0.022, 0.021, 10)
}
