import { atlasSpan, atlasZ, arena, bounds, beacon, pump } from './layout'
import { rng, sin, cos, tau } from './geo'
import type { Town } from './physics'

// Pigment and patina, composited over the scanned surface in the ground shader.
// All dimensions are metres, shared with the physics layout.
export function paving(c: CanvasRenderingContext2D) {
  const rand = rng(125390),
    size = c.canvas.width,
    k = size / atlasSpan
  c.translate(size / 2, size / 2)
  c.scale(k, k)
  c.translate(0, -atlasZ)
  const rect = (x: number, z: number, w: number, h: number, col: string) => {
    c.fillStyle = col
    c.fillRect(x, z, w, h)
  }
  const disk = (x: number, z: number, r: number, col: string) => {
    c.fillStyle = col
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.fill()
  }
  const stroke = (x: number, z: number, r: number, t: number, col: string) => {
    c.strokeStyle = col
    c.lineWidth = t
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.stroke()
  }
  const line = (x: number, z: number, u: number, v: number, t: number, col: string) => {
    c.strokeStyle = col
    c.lineWidth = t
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(u, v)
    c.stroke()
  }
  const shape = (col: string, ...points: number[]) => {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.closePath()
    c.fillStyle = col
    c.fill()
  }
  const at = (x: number, z: number, yaw: number, draw: () => void) => {
    c.save()
    c.translate(x, z)
    c.rotate(yaw)
    draw()
    c.restore()
  }
  rect(-atlasSpan / 2, atlasZ - atlasSpan / 2, atlasSpan, atlasSpan, '#998b83')
  for (const s of [-1, 1])
    at(s * 9.745, 0, 0, () => {
      c.scale(s, 1)
      rect(0, bounds.z0 - 1, 3.37, 13.72 - bounds.z0, '#726867')
      for (const x of [0, 3.32]) {
        rect(x - 0.094, bounds.z0 - 1, 0.19, 13.72 - bounds.z0, '#594e4b')
        rect(x - 0.061, bounds.z0 - 1, 0.128, 13.72 - bounds.z0, '#bbaca0')
        for (let z = bounds.z0 - 1; z < 12.72; z += 0.835) rect(x - 0.088, z, 0.185, 0.022, '#625251')
      }
      for (let i = -1; i < 8; i++) {
        const z = 8.91 - i * 5.61
        rect(0.15, z, 0.55, 0.336, '#483f39')
        rect(0.18, z + 0.021, 0.493, 0.276, '#897461')
        for (let j = 0; j < 9; j++) rect(0.193 + j * 0.054, z + 0.043, 0.029, 0.244, '#2d2925')
        stroke(2.56, z - 0.332, 0.301, 0.073, '#615653')
        disk(2.56, z - 0.332, 0.264, '#554c45')
        at(2.56, z - 0.332, 0.449, () => {
          for (let j = -4; j <= 4; j++) {
            const h = Math.sqrt(0.26 ** 2 - (j * 0.052) ** 2)
            line(j * 0.052, -h, j * 0.052, h, 0.021, '#756965')
          }
        })
      }
    })
  // Faint repair marks, expansion joints and mottled edges of the promenade.
  for (let z of [-16.24, -10.65, -4.99, 0.64, 6.11, 12.72]) {
    line(-9.72, z, 9.72, z, 0.034, '#483e3680')
    line(-9.72, z - 0.03, 9.72, z - 0.03, 0.021, '#c7ab9477')
  }
  rect(-34, 12.722, 68, 11, '#927459')
  for (let z = 12.74; z < bounds.z1 + 1; z += 2.72) {
    rect(-34, z, 68, 0.078, '#524133')
    rect(-34, z - 0.014, 68, 0.028, '#c99764')
    for (let x = -33; x < 33; x += 0.537) {
      disk(x, z + 0.132, 0.024, '#39302c')
      disk(x, z - 0.064, 0.022, '#46392f')
    }
  }
  // The edge of the mosaic coincides with the delivery radius.
  // The bronze plinth sits inside a hand-set floral mosaic.
  at(0, 3, 0, () => {
    disk(0, 0, 3.942, '#55483f')
    disk(0, 0, 3.894, '#95846e')
    disk(0, 0, 3.746, '#345355')
    disk(0, 0, 3.558, '#5d8886')
    disk(0, 0, 3.409, '#426765')
    disk(0, 0, 3.329, '#b49d7c')
    disk(0, 0, 3.282, '#345959')
    for (let i = 0; i < 64; i++) {
      const a = (tau * i) / 64
      at(0, 0, a, () => {
        const s = i % 2 ? 3.14 : 2.79
        shape(i % 2 ? '#8f7955' : '#c3a46f', -0.107, 1.79, 0, s, 0, 1.73)
        shape(i % 2 ? '#ad966c' : '#d6bd91', 0.112, 1.79, 0, s, 0, 1.73)
        line(0, 3.344, 0, 3.923, 0.012, '#3637348c')
        if (i % 4 === 0) {
          shape('#bea06d', -0.096, 3.559, 0, 3.693, 0.096, 3.559, 0, 3.43)
          disk(0, 3.558, 0.043, '#514c39')
        } else disk(0, 3.559, 0.023, '#4e6460')
      })
    }
    stroke(0, 0, 2.035, 0.053, '#765d43')
    stroke(0, 0, 1.954, 0.077, '#dcbd83')
    for (let j = 1.927; j < 3.745; j += 0.102) {
      stroke(0, 0, j, 0.012, '#24190d56')
      for (let i = 0; i < 186; i++) {
        const a = (i / 186) * tau
        line(sin(a) * j, cos(a) * j, sin(a) * (j + 0.098), cos(a) * (j + 0.098), 0.009, '#362f2251')
      }
    }
    stroke(0, 0, 1.79, 0.139, '#554135')
  })
  // Brass inlay on a broad, unobstructed fighting floor. Geometry, decals
  // and the live emissive pass share the same centre and radius.
  for (const side of [-1, 1]) {
    at(0, 0, 0, () => {
      c.scale(side, 1)
      for (let z = -35.6; z < 12.5; z += 3.8) {
        line(13.13, z, 32, z, 0.024, '#473f3ab0')
        line(13.13, z + 0.03, 32, z + 0.03, 0.019, '#f1ccb158')
      }
      for (let x = 14.32; x < 33; x += 4.71) {
        line(x, bounds.z0, x, 12.722, 0.065, '#493f39aa')
        line(x + 0.052, bounds.z0, x + 0.052, 12.722, 0.031, '#d7c3a26a')
      }
      rect(14.5, -15.4, 17.5, 1.26, '#59493b77')
      for (let k = 0; k < 23; k++) {
        rect(14.57 + k * 0.76, -15.32, 0.71, 1.08, k % 2 ? '#9e7b5b' : '#776e68')
        rect(14.63 + k * 0.76, -15.23, 0.59, 0.9, '#806d5d')
      }
      for (let j = 0; j < 82; j++) {
        const z = 12.4 - j * 0.57
        line(13.86, z, 13.86, z + 0.29, 0.064, '#ecd09596')
      }
    })
  }
  for (const tower of [beacon, pump]) {
    at(tower.x, tower.z, 0, () => {
      disk(0, 0, 2.39, '#534942')
      for (let i = 0; i < 32; i++)
        at(0, 0, (i * tau) / 32, () => {
          rect(-0.195, 1.84, 0.388, 0.47, i % 4 ? '#a58056' : '#ddd0ae')
          rect(-0.166, 1.91, 0.336, 0.36, i % 2 ? '#453e42' : '#364e50')
        })
      stroke(0, 0, 2.57, 0.026, '#63402d')
    })
  }
  at(arena.x, arena.z, 0, () => {
    const radius = arena.radius
    disk(0, 0, radius + 0.43, '#463635')
    disk(0, 0, radius + 0.32, '#967554')
    disk(0, 0, radius + 0.225, '#574643')
    disk(0, 0, radius, '#49363a')
    disk(0, 0, 6.85, '#ad8353')
    disk(0, 0, 6.64, '#3f333d')
    disk(0, 0, 5.75, '#765852')
    disk(0, 0, 5.53, '#56454c')
    for (let k = 0; k < 128; k++)
      at(0, 0, (k * tau) / 128, () => {
        line(0, 5.73, 0, 7.86, 0.027, '#231d24d5')
        rect(-0.164, 7.11, 0.324, 0.204, k % 4 ? '#816044' : '#d6ae6b')
        if (!(k % 2)) {
          shape('#ca9b64', 0, 5.87, -0.176, 6.21, 0, 6.49, 0.175, 6.21)
          shape('#453038', 0, 5.99, -0.091, 6.21, 0, 6.39, 0.088, 6.21)
        }
      })
    for (let k = 0; k < 16; k++)
      at(0, 0, (k * tau) / 16, () => {
        const h = k % 2 ? 4.13 : 5.54
        shape('#b48752', -0.69, 1.4, 0, h, 0.69, 1.4, 0, 1.21)
        shape('#63453a', 0, 1.51, 0, h, 0.69, 1.4)
        shape('#281f2b', -0.36, 1.81, 0, h - 0.68, 0.36, 1.81, 0, 1.41)
        line(0, 2.35, 0, h - 0.31, 0.036, '#e2af6b')
        stroke(0, 3.55, 0.09, 0.04, '#af7643')
        if (!(k % 2)) {
          const vx = cos(0.125 * tau) * 5.47
          line(0, 5.47, vx, vx, 0.069, '#e0ad656e')
        }
      })
    for (const r of [1.32, 1.48, 2.25, 4.24, 5.33, 5.77, 6.63, 6.78, 7.44]) stroke(0, 0, r, 0.051, '#c4a06a')
    disk(0, 0, 1.26, '#2f222e')
    for (let k = -3; k <= 3; k++)
      at(0, -0.52, k * 0.44, () => {
        const length = 1.61 - 0.197 * Math.abs(k)
        shape('#cd9655', 0, 0, -0.133, 0.51 * length, 0, length, 0.133, 0.51 * length)
        line(0, 0, 0, 0.81 * length, 0.027, '#50363c')
      })
  })
  for (let i = 0; i < 32672; i++) {
    const x = rand() * bounds.x * 2 - bounds.x,
      z = rand() * (bounds.z1 - bounds.z0) + bounds.z0
    if (rand() < 0.46) rect(x, z, 0.018 + 0.048 * rand(), 0.014, '#3f2a214a')
    else disk(x, z, 0.007 + rand() ** 3 * 0.021, '#dec8ac46')
  }
  for (let i = 0; i < 118; i++) {
    let x = rand() * bounds.x * 2 - bounds.x,
      z = rand() * (12 - bounds.z0) + bounds.z0
    const direction = rand() * tau
    for (let j = 0; j < 18; j++) {
      const angle = direction + rand() * 1.91 - 0.95,
        step = 0.015 + rand() * 0.082
      const u = x + sin(angle) * step,
        v = z + cos(angle) * step
      line(x, z, u, v, 0.013, '#41383268')
      line(x + 0.016, z + 0.016, u + 0.016, v + 0.016, 0.008, '#fff2dc4f')
      x = u
      z = v
    }
  }
}

// Ambient contact is independent of sun direction. The green channel is kept
// separate from the projected, low-detail sunlight map in the red channel.
export function contact(c: CanvasRenderingContext2D, town: Town) {
  const k = c.canvas.width / atlasSpan
  c.save()
  c.translate(c.canvas.width / 2, c.canvas.height / 2)
  c.scale(k, k)
  c.translate(0, -atlasZ)
  c.fillStyle = '#fff'
  c.fillRect(-atlasSpan / 2, atlasZ - atlasSpan / 2, atlasSpan, atlasSpan)
  for (const o of town.objects) {
    if (o.fragile) continue
    // The full underbody cuts out skylight. Keep tight, dark contact
    // patches where each tyre meets the road even on the lowest setting.
    if (o.kind === 'van') {
      c.save()
      c.translate(o.x, o.z)
      const patch = (x: number, z: number, r: number, d: number, strength: number) => {
        c.save()
        c.translate(x, z)
        c.scale(r, d)
        const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
        shade.addColorStop(0, 'rgba(9,8,7,' + strength + ')')
        shade.addColorStop(0.46, 'rgba(9,8,7,' + strength * 0.839 + ')')
        shade.addColorStop(1, 'rgba(9,8,7,0)')
        c.fillStyle = shade
        c.fillRect(-1, -1, 2, 2)
        c.restore()
      }
      patch(0, 0, 1.623, 2.973, 0.762)
      for (const side of [-1, 1])
        for (const end of [-1, 1]) {
          patch(0.968 * side, 1.32 * end, 0.492, 0.718, 0.682)
          patch(1.002 * side, 1.32 * end, 0.267, 0.296, 0.966)
        }
      c.restore()
    }
    for (let i = 0; i < 17; i++) {
      const t = i / 16,
        w = t * (o.kind === 'bong' ? 0.79 : 0.545)
      c.fillStyle = 'rgba(20,14,9,' + (0.008 + 0.105 * (1 - t) ** 2) + ')'
      if (o.r) {
        c.beginPath()
        c.arc(o.x, o.z, o.r + w, 0, tau)
        c.fill()
      } else {
        c.beginPath()
        c.roundRect(o.x - o.w - w, o.z - o.d - w, 2 * (o.w + w), 2 * (o.d + w), w)
        c.fill()
      }
    }
  }
  c.restore()
}
