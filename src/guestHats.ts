import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { Figure } from './guestForm'
import { headwear } from './guestFace'
import { clothes } from './guestWardrobe'
import { gravity } from './gameplayMotion'
import { shader, sin, cos, clamp, type Mesh, type ShaderMaterial } from './geo'

type Lost = {
  mesh: Mesh
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  time: number
  spin: number
  size: number
}
// Reuse each visitor's fitted hat geometry. A flag in the skin palette hides
// the worn version in the near mesh, far silhouette, glass and shadow pass.
export class LostHats {
  private hats = new Map<number, Mesh>()
  private flying: Lost[] = []
  private material: ShaderMaterial
  constructor(private g: Game) {
    this.material = shader(g.scene, 'Verlorene Hüte')
  }
  reset() {
    for (const h of this.flying) h.mesh.setEnabled(false)
    this.flying.length = 0
  }
  release(n: Guest, x: number, y: number, z: number, vx: number, vz: number) {
    if (n.skin[129] || this.flying.length >= 14) return
    const gear = clothes(n.id)
    if (gear.hat === 'none' || gear.hat === 'beanie') return
    let mesh = this.hats.get(n.id)
    if (mesh?.isEnabled()) return
    if (!mesh) {
      const hat = new Figure()
      hat.shape = 8.37 * n.id
      headwear(hat, gear)
      for (let i = 1; i < hat.pos.length; i += 3) hat.pos[i] -= 1.077
      mesh = hat.mesh(this.g.scene, 'Strandhut', this.material)
      this.hats.set(n.id, mesh)
    }
    n.skin[129] = 1
    const a = n.mesh.rotation.y + 0.78 * n.sidestep
    mesh.setEnabled(true)
    mesh.rotation.set(0.1, a, 0)
    mesh.position.set(x, y, z)
    mesh.scaling.setAll(n.size)
    this.flying.push({
      mesh,
      x,
      y: Math.max(0.18, y),
      z,
      vx: vx * 0.36 + sin(a),
      vy: 1.55 + n.life.nerve,
      vz: vz * 0.36 + cos(a),
      time: 0,
      spin: n.sidestep * (6.8 + n.life.nerve * 7),
      size: n.size,
    })
  }
  update(dt: number) {
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const h = this.flying[i],
        m = h.mesh
      h.time += dt
      if (h.time > 5.6) {
        m.setEnabled(false)
        this.flying.splice(i, 1)
        continue
      }
      if (h.y > 0.023 || h.vy !== 0) {
        h.vy -= gravity * dt
        h.x += dt * h.vx
        h.z += dt * h.vz
        h.y += dt * h.vy
        this.g.town.resolve(h, 0.046, h.y, h, 0.35)
        m.rotation.x += dt * h.spin
        m.rotation.y += dt * h.spin * 0.51
        m.rotation.z = 0.42 * sin(h.time * 13)
        if (h.y <= 0.023) {
          h.y = 0.023
          h.vy = h.vy < -0.95 ? -h.vy * 0.31 : 0
          h.vx *= 0.53
          h.vz *= 0.53
          h.spin *= 0.48
        }
      }
      if (h.y < 0.083) {
        m.rotation.x += (Math.round(m.rotation.x / 6.283) * 6.283 - m.rotation.x) * clamp(dt * 22)
        m.rotation.z *= Math.exp(-dt * 20)
      }
      const fade = clamp((5.6 - h.time) * 2.8)
      m.position.set(h.x, h.y, h.z)
      m.scaling.setAll(h.size * fade)
      if (h.y < 0.25)
        this.g.fx.quad(
          h.x,
          0.014,
          h.z,
          [0.092, 0, 0],
          [0, 0, 0.079],
          [0.064, 0.045, 0.039],
          0.64 * fade * (1 - h.y * 4),
        )
    }
  }
}
