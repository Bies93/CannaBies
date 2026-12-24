import type { Game } from './game'
import { Geo, shader, rng, sin, cos, tau, type P, Vector4, type Mesh } from './geo'

// A shared set of chipped paving stones. Each active rupture is a single
// mesh in both the colour and the sun pass. No individual physics bodies.
function paving() {
  const geo = new Geo()
  const rnd = rng(3297)
  for (let i = 0; i < 68; i++) {
    geo.bone = i
    const radius = i < 13 ? 0.11 + 0.079 * rnd() : 0.019 + 0.068 * rnd()
    const sides = 4 + Math.floor(rnd() * 3)
    const top: P[] = [],
      foot: P[] = []
    const h = radius * (0.23 + 0.24 * rnd())
    const width = 0.55 + 0.55 * rnd()
    for (let j = 0; j < sides; j++) {
      const a = (-(j + 0.29 * rnd()) * tau) / sides
      const r = radius * (0.72 + 0.35 * rnd())
      const x = cos(a) * r,
        z = sin(a) * r * width
      top.push([x, h, z])
      foot.push([x * (0.58 + 0.57 * rnd()), -h, z * (0.53 + 0.66 * rnd())])
    }
    geo.face(i % 3 ? '887668' : '736561', top)
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides
      geo.face('594945', [top[k], top[j], foot[j]])
      geo.face('483f3f', [foot[j], foot[k], top[k]])
    }
    geo.face('3b3432', foot.reverse())
  }
  return geo
}

export class Ruptures {
  private bursts: { mesh: Mesh; pose: Vector4; tint: Vector4 }[] = []
  private slot = 0
  constructor(g: Game) {
    const geo = paving()
    for (let i = 0; i < 2; i++) {
      const pose = new Vector4(),
        tint = new Vector4()
      const mat = shader(g.scene, 'Aufbrechendes Pflaster', 'RUBBLE')
      mat.setVector4('pose', pose)
      mat.setVector4('complexion', tint)
      const mesh = i ? this.bursts[0].mesh.clone('Pflasterbruch') : geo.mesh(g.scene, 'Pflasterbruch', mat)
      mesh.material = mat
      mesh.metadata = { rupture: pose }
      mesh.alwaysSelectAsActiveMesh = true
      mesh.setEnabled(false)
      this.bursts.push({ mesh, pose, tint })
    }
  }
  emit(x: number, z: number, radius: number, hue: P, force = 1) {
    const b = this.bursts[this.slot++ % this.bursts.length]
    b.pose.set(0, Math.min(radius, 5.6), force, Math.random() * tau)
    b.tint.set(...hue, 1)
    b.mesh.position.set(x, 0, z)
    b.mesh.setEnabled(true)
  }
  update(dt: number) {
    for (const b of this.bursts) {
      if (!b.mesh.isEnabled()) continue
      b.pose.x += dt
      if (b.pose.x > 1.55) b.mesh.setEnabled(false)
    }
  }
  reset() {
    this.slot = 0
    for (const b of this.bursts) b.mesh.setEnabled(false)
  }
}
