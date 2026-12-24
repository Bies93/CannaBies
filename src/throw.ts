import type { Game } from './game'
import type { LooseBody } from './gameplayProps'
import type { Guest } from './gameplayCrowd'
import { clamp, cos, sin, type P } from './geo'
import { gravity } from './gameplayMotion'
import { bowlAxis, bowlLip } from './cityBong'
import { course, intercept, frost, marker } from './santaFlight'
import { bounds, pierEdge } from './layout'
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
  santaLocked = false
  private travel = 0
  private arrival = 0
  private held?: Guest | LooseBody
  private age = 0
  private releaseTime = 0
  private charge = 0

  private trigger = ''
  private follow = 0
  private releasePower = 0
  constructor(private g: Game) {
    this.impacts = new Impacts(g)
  }
  get aiming() {
    return !!this.held
  }

  get showPath() {
    return !!this.trigger && this.age > 0.16 && !this.g.grip.inTransit
  }
  get power() {
    return this.charge
  }
  get winding() {
    return this.held ? ease(this.age / 0.2) : 0
  }
  get extension() {
    return this.held ? ease(this.releaseTime / 0.09) : 0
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
    this.age = this.charge = this.releaseTime = 0
    this.locked = this.santaLocked = false
  }
  begin(key: string) {
    const g = this.g
    if (g.finished || g.smoke || this.held || g.havoc.crushing || g.movement.diving) return
    const n = g.carried ?? g.props.held
    if (!n) {
      g.say('Greif zuerst etwas mit E!', 0.83)
      return
    }
    this.held = n
    this.trigger = key
    this.age = this.follow = 0
    this.charge = g.grip.airCatch ? 1 : 0
    g.grab = 0
    g.sound.play('latch', 0.53, 1.24)
  }
  release(key: string) {
    if (key === this.trigger) this.trigger = ''
  }
  // The prediction and the released guest share the same 120 Hz Jolt model.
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
    // A confirmed lock belongs to this pass and survives the 90 ms
    // release pose. Recompute from the actual hand, never from a stale ray.
    if (!this.trigger && this.santaLocked) {
      return course(x, y, z, this.arrival, this.arrival - g.clock)
    }
    const tracking = this.santaLocked
    this.locked = this.santaLocked = false
    const dx = bowlLip[0] - x,
      dy = bowlLip[1] - y,
      dz = bowlLip[2] - z
    const d = Math.hypot(dx, dz)
    const bowlPossible = d >= 1.6 && !g.bowl.full && dx * bowlAxis[0] + dz * bowlAxis[2] <= 0.14 * d
    const cam = g.camera,
      offset = cam.position
    const ax = bowlLip[0] - offset.x,
      ay = bowlLip[1] - offset.y,
      az = bowlLip[2] - offset.z
    const yaw = cam.rotation.y,
      look = cam.rotation.x
    const bowlRange = Math.hypot(ax, ay, az)
    const alignment = ((ax * sin(yaw) + az * cos(yaw)) * cos(look) - ay * sin(look)) / bowlRange
    if (g.world.christmas.enabled && this.trigger) {
      const lock = intercept(g, this.power, x, y, z, tracking)
      // A closer alignment with the bowl still takes priority.
      if (lock && (!bowlPossible || lock.dot > alignment || (tracking && alignment < 0.9985))) {
        this.santaLocked = true
        this.travel = lock.time
        this.arrival = g.clock + lock.time
        return lock.shot
      }
    }
    if (!bowlPossible || alignment < Math.cos(0.119 + Math.min(0.056, 0.2 / d))) return b
    // A flat shot catches the lower rim with the feet. Aim for an arc that
    // enters close to the normal of the inclined bowl.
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
    const tracking = this.santaLocked
    const b = this.launch(),
      g = this.g,
      yaw = g.camera.rotation.y
    const dt = 1 / 120,
      color: P = this.santaLocked ? frost : this.locked ? [0.48, 1, 0.115] : pathColor
    for (let i = 1; i <= 360; i++) {
      b.vy -= gravity * dt
      b.vy *= 1 - 0.07 * dt
      b.vx *= 1 - 0.07 * dt
      b.vz *= 1 - 0.07 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.z += b.vz * dt
      if (this.santaLocked && i * dt >= this.travel) {
        if (!tracking) g.sound.play('latch', 0.51, 1.66)
        return marker(g, b.x, b.y, b.z)
      }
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
      const overSea = g.world.christmas.enabled && b.z > bounds.z1 - radius && Math.abs(b.x) < bounds.x - radius
      const floor = b.y <= (overSea && b.z > bounds.z1 + 1 ? -0.13 : radius)
      const blocked = overSea
        ? Math.abs(b.z - pierEdge) < radius + 0.055 && b.y < 0.9 + radius
        : !g.town.clear(b.x, b.z, radius, b.y - radius)
      const inBase = Math.hypot(b.x, b.z - 3) < 1.787 + radius
      if (
        floor ||
        (!inBase && blocked) ||
        (!this.locked && inBase && b.y < 4.8 && Math.hypot(b.x, b.z - 3) < (b.y < 2.6 ? 1.39 : 0.69))
      ) {
        this.locked = this.santaLocked = false
        g.fx.quad(
          b.x,
          floor ? (overSea ? -0.15 : 0.035) : b.y,
          b.z,
          [0.43 * cos(yaw), 0, -0.43 * sin(yaw)],
          floor ? [0.43 * sin(yaw), 0, 0.43 * cos(yaw)] : [0, 0.43, 0],
          overSea && floor ? frost : [1, 0.17, 0.07],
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
      if (this.trigger && this.charge < 1) {
        this.charge = clamp((this.age - 0.18) / 0.86)
        if (this.charge >= 1) g.sound.play('latch', 0.67, 1.43)
      }
      if (!this.trigger && this.age >= 0.108 && !g.grip.inTransit) this.releaseTime += dt
      if (this.releaseTime >= 0.09) {
        if ('mode' in this.held) {
          const guest = this.held
          const shot = this.launch()
          const flight = {
            aimed: this.locked || this.santaLocked,
            arrival: this.santaLocked ? this.arrival : undefined,
            charge: this.charge,
            value: g.bongValue,
            bounty: g.bountyCarried,
            distance: Math.hypot(g.player.x - bowlLip[0], g.player.z - bowlLip[2]),
          }
          g.releaseGuest(guest)
          g.ragdolls.release(guest, shot, flight)
          this.thrown++
          g.sound.play('dash', 0.45, 1.23)
          g.crowd.sound.call(guest, 'throw')
        } else g.props.release(this.charge)
        this.releasePower = this.charge
        this.follow = 0.24
        this.cancel()
      }
    }
    this.impacts.draw(dt)
  }
  pose() {
    const g = this.g,
      t = this.winding || this.swing
    if (!t || g.smoke || (!this.held && g.holding)) return
    const y = g.leaf ? 1.14 : 1.58
    // Keep the launch point consistent with the arc. Follow through
    // after release instead of moving the guest down through the preview.
    const extend = this.held
      ? 0.09 * ease(this.releaseTime / 0.09)
      : 0.09 + 0.91 * ease((0.24 - this.follow) / 0.095)
    const power = this.held ? this.power : this.releasePower
    const lift = (0.38 + 0.16 * power) * (1 - extend) - 0.18 * extend
    const target = g.grip.target
    const weight = this.held ? t : 1
    const x = g.towel ? 0.93 - 0.11 * extend : g.leaf ? 1.02 - 0.13 * extend : 0.728 - 0.11 * extend
    const z = (0.37 - 0.21 * power) * (1 - extend) + (g.leaf ? 0.757 : 0.666) * extend
    g.grip.weight = Math.max(g.grip.weight, t)
    target.set(
      target.x + (x - target.x) * weight,
      target.y + (y + lift - target.y) * weight,
      target.z + (z - target.z) * weight,
      1.96 - 0.91 * extend,
    )
    if (!this.held || g.props.held) return
    if (this.power > 0.25) {
      const [x, y, z] = g.ragdolls.origin()
      const a = g.clock * 9
      const color: P = g.towel ? [0.14, 0.91, 1] : g.leaf ? [0.39, 1, 0.43] : [1, 0.49, 0.09]
      for (let j = 0; j < 3; j++) {
        const theta = a + 2.094 * j,
          c = cos(theta),
          s = sin(theta)
        g.fx.quad(
          x + 0.32 * c,
          y + 0.21 * sin(a + theta),
          z + 0.29 * s,
          [0.13 * cos(g.yaw), 0, -0.13 * sin(g.yaw)],
          [0, 0.17, 0],
          color,
          this.power * 0.82,
          5,
        )
      }
    }
    if (this.showPath) this.arc()
  }
}
