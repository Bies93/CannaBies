import { rng, sin, cos, tau } from './geo'
import type { Town } from './physics'

// Pigment and patina, composited over the scanned surface in the ground shader.
// All dimensions are metres, shared with the physics layout.
export function paving(c: CanvasRenderingContext2D, urban = false) {
  const rand = rng(125390),
    size = c.canvas.width,
    k = (size * 1.5) / 64
  c.translate(size / 2, size / 2)
  c.scale(k, k)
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
  rect(-22, -22, 44, 44, urban ? '#90857f' : '#998b83')
  for (const s of [-1, 1])
    at(s * 9.745, 0, 0, () => {
      c.scale(s, 1)
      rect(0, -20, 3.37, 33.02, '#726867')
      for (const x of [0, 3.32]) {
        rect(x - 0.094, -20, 0.19, 32.72, '#594e4b')
        rect(x - 0.061, -20, 0.128, 32.72, '#bbaca0')
        for (let z = -20; z < 12.72; z += 0.835) rect(x - 0.088, z, 0.185, 0.022, '#625251')
      }
      for (let i = -1; i < 4; i++) {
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
  rect(-22, 12.722, 44, 10, '#927459')
  for (let z = 12.74; z < 20.5; z += 2.72) {
    rect(-22, z, 44, 0.078, '#524133')
    rect(-22, z - 0.014, 44, 0.028, '#c99764')
    for (let x = -20; x < 20; x += 0.537) {
      disk(x, z + 0.132, 0.024, '#39302c')
      disk(x, z - 0.064, 0.022, '#46392f')
    }
  }
  // The edge of the mosaic coincides with the delivery radius.
  // Concrete rings, faded lane paint and enamel tiles around the old fountain.
  if (urban) {
    for (const s of [-1, 1]) {
      for (const x of [9.708, 13.13])
        for (let i = 0; i < 38; i++) {
          const z = 12.72 - (i + 1) * 0.84
          rect(x * s - 0.082, z, 0.187, 0.812, i % 5 === 1 ? '#8f534b' : '#9e4941')
          rect(x * s - 0.075, z, 0.028, 0.821, '#d5847166')
        }
      for (let i = 0; i < 8; i++) {
        const z = -18 + i * 4.32
        line(s * 11.467, z, s * 11.467, z + 1.67, 0.054, '#c6b59b4f')
      }
      // Tyre arcs darken one side of the road in long, imperfect streaks.
      for (let i = 0; i < 26; i++) {
        const x = s * (10.214 + rand() * 2.49),
          z = -16 + rand() * 25.2
        const w = rand() * 0.138 + 0.06
        for (let j = 0; j < 4; j++)
          line(x + j * w * 0.32, z, x + 0.034 + j * w * 0.32, z + 0.713 + rand() * 1.516, 0.03, '#29232127')
      }
    }
    at(0, 3, 0, () => {
      for (const [r, color] of [
        [3.956, '#48433f'],
        [3.897, '#b3a896'],
        [3.73, '#697c79'],
        [3.608, '#526e72'],
        [3.234, '#6f827e'],
        [3.136, '#a39682'],
        [2.894, '#695e55'],
        [2.732, '#7cafa9'],
        [2.399, '#426c71'],
        [2.094, '#9cc4bc'],
        [1.88, '#405955'],
      ] as const)
        disk(0, 0, r, color)
      for (let j = 1.967; j < 3.92; j += 0.277) stroke(0, 0, j, 0.018, '#2a231c78')
      for (let i = 0; i < 84; i++) {
        const a = (tau * i) / 84
        line(sin(a) * 1.723, cos(a) * 1.723, sin(a) * 3.94, cos(a) * 3.94, 0.014, '#28201d87')
        if (i % 3 === 0)
          at(0, 0, a, () => {
            const color = i % 9 === 0 ? '#abccbc' : '#9cbcb4'
            shape(color, -0.118, 2.4, -0.067, 2.27, 0.063, 2.29, 0.21, 2.51, 0.005, 2.41, -0.119, 2.493)
            disk(0, 2.375, 0.031, '#63544c')
          })
      }
    })
    const tag = (x: number, z: number, r: number, a: number) =>
      at(x, z, a, () => {
        c.lineCap = 'round'
        c.scale(r, r)
        for (let j = 0; j < 3; j++) {
          const ink = j === 0 ? '#cebfb475' : '#efdfd635'
          c.rotate(0.044 * rand())
          line(-0.491, -0.476, -0.014, 0.546, 0.082, ink)
          line(-0.014, 0.529, 0.446, -0.461, 0.074, ink)
          line(-0.507, -0.157, 0.634, -0.073, 0.068, ink)
          c.strokeStyle = ink
          c.lineWidth = 0.058
          c.beginPath()
          c.arc(0, 0, 0.434, 0.24, tau - 0.034)
          c.stroke()
        }
        for (let k = 0; k < 316; k++)
          disk(rand() * 1.29 - 0.62, rand() * 1.08 - 0.54, 0.012 + 0.017 * rand(), '#81756b55')
      })
    tag(3.616, -5.95, 0.822, -0.299)
    tag(-8.723, 3.682, 0.85, 1.832)
    tag(7.21, 9.034, 1.267, -1.08)
    // Low-frequency repairs break up the regular spacing of the stone scan.
    for (let i = 0; i < 221; i++) {
      const x = rand() * 35 - 17.5,
        z = rand() * 30 - 17
      const size = 0.133 + 0.637 * rand()
      const fade = c.createRadialGradient(x, z, 0, x, z, size)
      fade.addColorStop(0, i % 3 === 0 ? '#56443f52' : '#c3aea449')
      fade.addColorStop(1, '#61524a00')
      c.fillStyle = fade
      c.fillRect(x - size, z - size, 2 * size, 2 * size)
    }
    for (let i = 0; i < 35; i++) {
      const x = rand() * 32 - 16,
        z = rand() * 29 - 17
      for (let j = 0; j < 20; j++)
        disk(x + 0.094 * (rand() - 0.5), z + 0.061 * (rand() - 0.5), rand() * 0.046, '#4e494523')
    }
  } else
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
  for (let i = 0; i < 21783; i++) {
    const x = rand() * 40 - 20,
      z = rand() * 38 - 18
    if (rand() < 0.46) rect(x, z, 0.018 + 0.048 * rand(), 0.014, '#3f2a214a')
    else disk(x, z, 0.007 + rand() ** 3 * 0.021, '#dec8ac46')
  }
  for (let i = 0; i < (urban ? 227 : 84); i++) {
    let x = rand() * 38 - 19,
      z = rand() * 31 - 18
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
  const k = c.canvas.width / 64
  c.save()
  c.translate(c.canvas.width / 2, c.canvas.height / 2)
  c.scale(k, k)
  c.fillStyle = '#fff'
  c.fillRect(-32, -32, 64, 64)
  for (const o of town.objects) {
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
