import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { clamp, cos, sin, type P } from './geo'
import { gravity } from './gameplayMotion'
import { bowlAxis, bowlLip } from './cityBong'
import { Impacts } from './impact'

const radius = 0.202
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))
type Body = { x: number; y: number; z: number; vx: number; vy: number; vz: number }
const pathColor: P = [1, 0.8, 0.38]

export class Throws {
  readonly impacts: Impacts
  thrown = 0
  strikes = 0
  splats = 0
  baskets = 0
  locked = false
  private travel = 0
  private held?: Guest
  private age = 0
  private releaseTime = 0

  private trigger = ''
  private follow = 0
  constructor(private g: Game) {
    this.impacts = new Impacts(g)
  }
  get aiming() {
    return !!this.held
  }

  get power() {
    return clamp((this.age - this.releaseTime - 0.18) / 0.86)
  }
  get winding() {
    return this.held ? ease(this.age / 0.2) : 0
  }
  get swing() {
    return ease(this.follow / 0.24)
  }
  reset() {
    this.cancel()
    this.baskets = this.follow = this.thrown = this.strikes = this.splats = 0
    this.impacts.reset()
  }
  cancel() {
    this.held = undefined
    this.trigger = ''
    this.age = this.releaseTime = 0
    this.locked = false
  }
  begin(key: string) {
    const g = this.g
    if (g.finished || g.smoke || this.held || g.havoc.crushing || g.movement.diving) return
    const n = g.carried
    if (!n) {
      g.say('Fang zuerst einen Gast mit E!', 0.83)
      return
    }
    this.held = n
    this.trigger = key
    this.age = this.follow = 0
    g.dash = g.vortex = g.grab = 0
    g.sound.play('latch', 0.53, 1.24)
  }
  release(key: string) {
    if (key === this.trigger) this.trigger = ''
  }
  // Same drag and gravity as the 120 Hz Jolt integration. Solve for a
  // launch velocity only when the player aims at the open side of the bowl.
  // No changes to the skeleton trajectory after release.
  private launch(): Body {
    const g = this.g,
      p = g.player
    const [x, y, z] = g.ragdolls.origin()
    const speed = 9.6 + this.power * 12.7,
      pitch = clamp(0.19 - g.look, -1.47, 1.31)
    const b = {
      x,
      y,
      z,
      vx: p.vx + sin(g.yaw) * speed * cos(pitch),
      vy: p.vy + speed * sin(pitch),
      vz: p.vz + cos(g.yaw) * speed * cos(pitch),
    }
    this.locked = false
    const dx = bowlLip[0] - x,
      dy = bowlLip[1] - y,
      dz = bowlLip[2] - z
    const d = Math.hypot(dx, dz)
    if (d < 1.6 || g.bowl.full || dx * bowlAxis[0] + dz * bowlAxis[2] > 0.14 * d) return b
    const cam = g.camera,
      offset = cam.position
    const ax = bowlLip[0] - offset.x,
      ay = bowlLip[1] - offset.y,
      az = bowlLip[2] - offset.z
    const yaw = cam.rotation.y,
      look = cam.rotation.x
    const alignment = ((ax * sin(yaw) + az * cos(yaw)) * cos(look) - ay * sin(look)) / Math.hypot(ax, ay, az)
    if (alignment < Math.cos(0.119 + Math.min(0.056, 0.2 / d))) return b
    // A flat shot catches the lower rim with the feet. Aim for an arc that
    // enters close to the bowl normal; upright bowls need a steeper lob.
    const delta = 1 / 120,
      q = 1 - 0.07 * delta
    const lob = Math.sqrt((2 * d) / gravity) * (0.99 + 0.36 * bowlAxis[1]) + 0.054
    for (let i = Math.round(lob / delta); i > 15; i--) {
      const time = i * delta
      const travel = (q * delta * (1 - q ** i)) / (1 - q)
      const fall = (gravity * q * delta * (time - travel)) / (1 - q)
      const vx = (dx + 0.036 * bowlAxis[0]) / travel,
        vy = (dy + fall + 0.068) / travel,
        vz = (dz + 0.036 * bowlAxis[2]) / travel
      if (Math.hypot(vx - p.vx, vy - p.vy, vz - p.vz) > speed) continue
      if (vx * bowlAxis[0] + (vy - gravity * time) * bowlAxis[1] + vz * bowlAxis[2] >= -0.05) continue
      this.travel = time
      this.locked = true
      return { x, y, z, vx, vy, vz }
    }
    return b
  }
  private arc() {
    const b = this.launch(),
      g = this.g,
      yaw = g.camera.rotation.y
    const dt = 1 / 120,
      color: P = this.locked ? [0.48, 1, 0.115] : pathColor
    for (let i = 1; i <= 360; i++) {
      b.vy -= gravity * dt
      b.vy *= 1 - 0.07 * dt
      b.vx *= 1 - 0.07 * dt
      b.vz *= 1 - 0.07 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.z += b.vz * dt
      if (this.locked && i * dt >= this.travel) {
        const [u, v, w] = bowlAxis,
          h = Math.hypot(u, w)
        const r = 0.55 + 0.028 * sin(13 * g.clock)
        g.fx.quad(
          bowlLip[0] + u * 0.069,
          bowlLip[1] + v * 0.069,
          bowlLip[2] + w * 0.069,
          [(w / h) * r, 0, (-u / h) * r],
          [((u * v) / h) * r, -h * r, ((w * v) / h) * r],
          color,
          1,
          8,
          1,
        )
        return
      }
      const floor = b.y <= radius
      const inBase = Math.hypot(b.x, b.z - 3) < 1.787 + radius
      if (
        floor ||
        (!inBase && !g.town.clear(b.x, b.z, radius, b.y - radius)) ||
        (!this.locked && inBase && b.y < 4.8 && Math.hypot(b.x, b.z - 3) < (b.y < 2.6 ? 1.39 : 0.69))
      ) {
        this.locked = false
        g.fx.quad(
          b.x,
          floor ? 0.035 : b.y,
          b.z,
          [0.43 * cos(yaw), 0, -0.43 * sin(yaw)],
          floor ? [0.43 * sin(yaw), 0, 0.43 * cos(yaw)] : [0, 0.43, 0],
          [1, 0.17, 0.07],
          0.96,
          8,
          1,
        )
        return
      }
      if (i % 5) continue
      const dist = Math.hypot(g.camera.position.x - b.x, g.camera.position.z - b.z, g.camera.position.y - b.y)
      const r = Math.max(0.025, 0.0066 * dist) * (1 + 0.17 * sin(16 * g.clock - i * 0.25))
      g.fx.quad(b.x, b.y, b.z, [r * cos(yaw), 0, -r * sin(yaw)], [0, r, 0], color, 1, 14)
    }
  }
  update(dt: number) {
    const g = this.g
    this.follow = Math.max(0, this.follow - dt)
    if (this.held) {
      this.age += dt
      if (!this.trigger && this.age >= 0.108) this.releaseTime += dt
      if (this.releaseTime >= 0.09) {
        const guest = this.held
        const shot = this.launch()
        const flight = {
          aimed: this.locked,
          value: g.bongValue,
          bounty: g.bountyCarried,
          distance: Math.hypot(g.player.x - bowlLip[0], g.player.z - bowlLip[2]),
        }
        g.releaseGuest(guest)
        g.ragdolls.release(guest, shot, flight)
        this.thrown++
        g.sound.play('dash', 0.45, 1.23)
        g.sound.play('panic' + (guest.id % 5), 0.65, 1.14)
        this.follow = 0.24
        this.cancel()
      }
    }
    this.impacts.draw(dt)
  }
  pose() {
    const g = this.g,
      t = this.winding || this.swing
    if (!t || g.smoke) return
    const y = g.leaf ? 1.14 : 1.58
    const extend = this.held ? ease(this.releaseTime / 0.09) : 1
    const lift = (0.38 + 0.16 * this.power) * (1 - extend) - 0.18 * extend
    g.grip.weight = t
    g.grip.target.set(
      0.68 - 0.35 * extend,
      y + lift,
      (0.37 - 0.21 * this.power) * (1 - extend) + 0.66 * extend,
      1.78 - 0.69 * extend,
    )
    if (!this.held) return
    if (this.trigger && this.age > 0.16) this.arc()
  }
}
