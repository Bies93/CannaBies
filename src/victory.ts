import type { Game } from './game'
import { sin, cos, tau, clamp, type P } from './geo'
import { light } from './lighting'

// A presentation-only scene using the same cast and city. The completed
// score, timers and collision state stay untouched while the party is on.
const paper: P[] = [
  [1, 0.29, 0.12],
  [0.2, 1, 0.91],
  [1, 0.74, 0.05],
  [1, 0.18, 0.51],
  [0.64, 1, 0.03],
  [1, 0.93, 0.71],
]
export class Victory {
  private time = 0
  constructor(private g: Game) {}
  begin() {
    this.time = 0
    this.g.reign.art.reset()
  }
  frame(dt: number) {
    const g = this.g,
      h = g.at
    if (!this.time) {
      g.fx.particles = []
      g.hero.forEach((a) => a.mesh.setEnabled(a === h))
      h.mesh.layerMask = g.camera.layerMask
      g.cam.handRig.update(false, 0)
      g.ritual.view(0, g.fx)
      g.tags.draw(true, undefined)
      // Keep the stage free of any balls that rolled there during this run.
      for (const body of g.props.bodies) if (body.mesh.position.z < -6.9) body.mesh.position.y = -4
      for (const n of g.guests) {
        const show = n.mode === 'free' && n.z > -7.25
        n.mesh.setEnabled(show)
        if (show) {
          n.mesh.scaling.setAll(n.size)
          n.mesh.rotation.set(0, Math.PI, 0)
        }
      }
    }
    g.clock += dt
    this.time += dt
    const t = this.time
    for (const mat of g.world.animated) mat.setFloat('clock', g.clock)
    g.cam.view(true, dt)
    const m = g.motionScale
    const intro = clamp(t / 1.26),
      angle = tau * (1 - (1 - intro) ** 3)
    const beat = sin(t * 5.45)
    const lift = 0.12 * Math.max(0, beat) ** 2
    h.mesh.position.set(1.15 + 0.09 * sin(t * 2.7) * m, 0.022 + lift * m, -9.6)
    h.mesh.scaling.setAll(1)
    h.mesh.rotation.set(
      0.053 * beat,
      Math.PI + 0.286 + 0.154 * cos(t * 2.69) + (m > 0.65 ? angle : 0),
      -0.023 + 0.093 * sin(t * 2.72) * m,
    )
    h.pose.set(t * 5.45, 0.19, 0.95, 0)
    h.motion.set(lift * 1.52 * m, 0, 0.19 * sin(t * 2.725) * m, g.clock)
    g.fx.shadow(h.mesh.position.x, -9.6, 1.9, lift * m)
    for (const n of g.guests) {
      if (!n.mesh.isEnabled()) continue
      const hop = 0.157 * Math.max(0, sin(t * 5.45 + n.id * 2.53)) ** 2 * m
      n.mesh.position.set(n.x, hop + 0.018, n.z)
      n.pose.set(t * 5.45 + n.id, 0.21, 1, 0)
      n.motion.set(hop, 0.13, 0, g.clock)
      g.fx.shadow(n.x, n.z, n.size, hop)
    }
    if (m > 0.15) {
      const count = light.z === 1 ? 52 : 125
      for (let i = 0; i < count; i++) {
        const a = 2.39996 * i
        const age = (i * 0.4179 + t * 0.329) % 1,
          r = 0.68 + ((i * 0.773) % 1) * 2.47
        const x = 1.15 + cos(a) * r + 0.19 * sin(a + t * 1.913)
        const z = -9.3 + sin(a) * r * 0.61
        const y = 3.88 - 3.85 * age + 0.074 * sin(t * 6 + a)
        const tilt = a + t * (4.17 + (i % 6) * 0.732)
        const d = 0.0235 + 0.009 * sin(t + i)
        const f = clamp((1 - age) * 8) * clamp(t * 2) * (0.54 + 0.46 * Math.abs(cos(tilt)))
        g.fx.quad(
          x,
          y,
          z,
          [d * cos(tilt), d * sin(tilt), 0],
          [-d * sin(tilt) * 0.62, d * cos(tilt) * 0.62, 0.0071],
          paper[i % paper.length],
          f,
          i % 5 === 0 ? 2 : 9,
        )
      }
    }
    g.fx.render(dt, g.camera.rotation.y)
  }
}
