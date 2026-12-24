import type { Game } from './game'
import { Geo, shader, rng, sin, cos, clamp, type P, type Mesh } from './geo'
import { light } from './lighting'
import { gravity } from './gameplayMotion'
import { GuestDebris } from './guestDebris'

type Chip = {
  mesh: Mesh
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  spin: number
  life: number
  scale: number
}
const dark: P = [0.068, 0.011, 0.025]

// A fixed number of irregular pieces share four geometries and one wet material.
export class Fragments {
  readonly debris: GuestDebris
  private pieces: Chip[] = []
  private cursor = 0
  constructor(private g: Game) {
    const material = shader(g.scene, 'Blut und Splitter', 'FRAGMENT')
    this.debris = new GuestDebris(g, material)
    const rand = rng(1996)
    for (let i = 0; i < 56; i++) {
      let m: Mesh
      if (i < 4) {
        const geo = new Geo()
        if (!i) {
          geo.rod('ceb997', [-0.102, 0, 0], [0.088, 0, 0.01], 0.021, 0.018, 8)
          geo.ball('e4c69f', 0.078, 0.009, 0.006, 0.034, 0.022, 0.035)
          geo.ball('a43725', -0.091, 0.009, 0, 0.041, 0.046, 0.039)
          geo.ball('8b0e1e', -0.054, 0.004, 0, 0.032, 0.029, 0.03)
        } else {
          for (let j = 0; j < 7; j++) {
            const size = 0.032 + 0.038 * rand()
            geo.ball(
              ['81091b', '5b0414', 'bb1927', '8b1026', 'c53a39', '690419', 'ae0a13'][j],
              (rand() - 0.5) * 0.12,
              (rand() - 0.5) * 0.06,
              0.02 * cos(j),
              size * (0.78 + rand()),
              size * (0.6 + 0.5 * rand()),
              size,
              8,
              5,
            )
          }
          for (let j = 0; j < geo.pos.length; j++) geo.pos[j] += 0.006 * sin(geo.pos[j] * 121 + i)
        }
        m = geo.mesh(g.scene, 'Splitter', material)
      } else m = this.pieces[i % 4].mesh.clone('Splitter')
      m.setEnabled(false)
      this.pieces.push({ mesh: m, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, spin: 0, scale: 0 })
    }
  }
  reset() {
    this.debris.reset()
    this.cursor = 0
    for (const c of this.pieces) {
      c.mesh.setEnabled(false)
      c.life = 0
    }
  }
  emit(x: number, y: number, z: number, n: P, energy: number, vx: number, vz: number, magic: boolean) {
    const r = Math.random
    const cap = light.z >= 3 ? 56 : light.z === 2 ? 32 : 16
    const total = magic ? (light.z === 3 ? 4 : 2) : light.z >= 3 ? 13 : 7
    for (let i = 0; i < total; i++) {
      const c = this.pieces[this.cursor++ % cap],
        a = i * 2.4 + r() * 0.63
      const k = (1.34 + r() * 4.62) * energy
      c.x = x + n[0] * 0.15
      c.y = Math.max(0.15, y + n[1] * 0.135)
      c.z = z + n[2] * 0.15
      c.vx = cos(a) * k + n[0] * 3 + vx * 0.133
      c.vz = sin(a) * k + n[2] * 3 + vz * 0.133
      c.vy = (1.2 + r() * 5.4) * energy
      c.spin = (r() - 0.5) * 32
      c.life = 3.7 + 2.6 * r()
      c.scale = (magic ? 0.62 : 1) * (0.64 + 1.12 * r())
      c.mesh.setEnabled(true)
      c.mesh.rotation.set(3 * r(), a, 3 * r())
      c.mesh.position.set(c.x, c.y, c.z)
    }
  }
  draw(dt: number) {
    const g = this.g
    for (const c of this.pieces) {
      if (c.life <= 0) continue
      c.life -= dt
      if (c.life <= 0) {
        c.mesh.setEnabled(false)
        continue
      }
      const mesh = c.mesh,
        size = c.scale * clamp(c.life * 2)
      const floor = size * 0.052
      c.x += dt * c.vx
      c.z += dt * c.vz
      c.y += dt * (c.vy - 0.5 * gravity * dt)
      c.vy -= gravity * dt
      if (Math.abs(c.vx) + Math.abs(c.vz) > 0.03) g.town.resolve(c, 0.046, Math.max(0, c.y - 0.038), c, 0.36)
      if (c.y <= floor) {
        c.y = floor
        c.vy = c.vy < -0.95 ? -c.vy * 0.35 : 0
        c.vx *= 0.68
        c.vz *= 0.68
        c.spin *= 0.48
      }
      mesh.position.set(c.x, c.y, c.z)
      mesh.rotation.x += dt * c.spin
      mesh.rotation.z += dt * c.spin * 0.62
      mesh.scaling.set(size * (1.08 + 0.31 * sin(c.spin)), size * 0.84, size)
      if (c.y < 0.46)
        g.fx.quad(c.x, 0.019, c.z, [0.145 * size, 0, 0], [0, 0, 0.104 * size], dark, 0.64 * (1 - c.y / 0.46))
    }
  }
}
