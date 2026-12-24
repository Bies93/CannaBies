import type { Game } from './game'
import { clamp, sin, cos, pi } from './geo'

export const gravity = 16.45
export const bodyRadius = 0.383
export const maxCatch = 2.76
export const comboWindow = 4

export class Movement {
  coyote = 0.105
  buffered = 0
  grounded = true
  diving = false
  stickX = 0
  stickZ = 0
  get canDive() {
    return !this.grounded && !this.diving && !this.g.throws.aiming && this.g.player.y - this.lastGround > 0.13
  }
  jumpPose = 0
  sprint = 0
  private stride = 0
  private recent = 0
  private jumpLock = 0
  private earlyDive = false
  private lastGround = 0
  private height = 0
  constructor(private g: Game) {}
  reset() {
    this.coyote = 0.105
    this.grounded = true
    this.diving = this.earlyDive = false
    this.stickX = this.stickZ = 0
    this.height = 0
    this.buffered =
      this.jumpPose =
      this.sprint =
      this.stride =
      this.recent =
      this.jumpLock =
      this.lastGround =
        0
  }
  jump() {
    if (this.g.finished || this.g.smoke || this.diving) return
    // Buffer a very fast second tap until the take-off reads on screen.
    // A normal jump, or a held jump key, never arms the dive.
    if (!this.grounded && this.g.player.vy > 0 && this.jumpLock > 0.02 && !this.g.throws.aiming) {
      this.earlyDive = true
      return
    }
    if (this.canDive) {
      this.earlyDive = false
      this.diving = true
      this.buffered = 0
      this.g.player.vy = -9.8
      this.g.sound.play('dash', 0.52, 0.81)
      return
    }
    this.buffered = 0.142
    if (this.coyote > 0 && this.jumpLock <= 0) this.takeOff()
  }
  private takeOff() {
    const g = this.g,
      p = g.player
    if (g.town.ceiling(p, bodyRadius - 0.0001) - p.y < (g.leaf ? 2.708 : 2.569) + 0.05) {
      this.buffered = 0
      return
    }
    this.grounded = false
    this.buffered = this.coyote = 0
    p.vy = 6.85
    this.jumpLock = 0.17
    this.lastGround = p.y
    g.sound.play('jump', 0.369, 1.08 + g.rng() * 0.08)
  }
  private slide(dt: number, desiredX: number, desiredZ: number) {
    const g = this.g,
      p = g.player,
      t = g.town
    const acceleration = this.grounded ? 17.43 : 7.6
    const alpha = 1 - Math.exp(-dt * acceleration)
    p.vx += (desiredX - p.vx) * alpha
    p.vz += (desiredZ - p.vz) * alpha
    if (this.earlyDive) {
      if (this.grounded || p.vy <= 0 || g.throws.aiming || g.havoc.crushing || g.smoke) this.earlyDive = false
      else if (this.canDive && this.jumpLock <= 0.02) this.jump()
    }
    const a = p.x,
      b = p.z
    p.x += p.vx * dt
    p.z += p.vz * dt
    if (p.y < 0.34 && p.vx * p.vx + p.vz * p.vz > 46)
      g.demolition.hit(
        p,
        bodyRadius + 0.051,
        0.91 + 0.19 * g.reign.tier,
        undefined,
        Math.atan2(p.vx, p.vz),
        1.25,
        true,
      )
    t.resolve(p, bodyRadius, p.y, p, 0, true, this.height)
    const cap = Math.max(0, t.ceiling(p, bodyRadius - 0.0001) - this.height)
    const floor = t.support(p, bodyRadius, p.y)
    this.coyote = Math.max(0, this.coyote - dt)
    this.jumpLock = Math.max(0, this.jumpLock - dt)
    this.buffered = Math.max(0, this.buffered - dt)
    p.vy -= gravity * dt
    p.y = Math.max(floor, p.y + p.vy * dt)
    if (p.y > cap) {
      p.y = cap
      p.vy = Math.min(p.vy, 0)
    }
    if (p.y <= floor + 0.0001 && p.vy <= 0) {
      if (!this.grounded && p.vy < -2.37) {
        g.landing = clamp(-p.vy * 0.14)
        g.sound.play(p.z > 12.84 ? 'wood1' : 'step1', 0.47 + g.landing * 0.22, 0.73)
        if (p.vy < -5.3) g.cam.shake = 0.172
      }
      if (this.diving) {
        this.diving = false
        g.throws.impacts.stomp(-p.vy)
      }
      this.grounded = true
      this.lastGround = p.y
      this.coyote = 0.098
      p.vy = 0
      if (this.buffered > 0 && this.jumpLock <= 0) this.takeOff()
    } else this.grounded = false
    this.stride += Math.hypot(p.x - a, p.z - b)
  }
  move(dt: number) {
    const g = this.g,
      p = g.player,
      k = (code: string) => Number(g.keys.has(code))
    // Changing to the taller leaf while below an awning must not eject the
    // player sideways through a shop facade. Apply the new headroom first.
    const height = g.leaf ? 2.708 : 2.569
    if (height > this.height) {
      const cap = Math.max(0, g.town.ceiling(p, bodyRadius - 0.0001) - height)
      if (p.y > cap) {
        p.y = cap
        p.vy = Math.min(0, p.vy)
      }
    }
    this.height = height
    g.yaw += (k('ArrowRight') - k('ArrowLeft')) * dt * 2.67
    g.look = clamp(g.look + (k('ArrowDown') - k('ArrowUp')) * dt * 1.72, -1.082, 1.135)
    const x = k('KeyD') - k('KeyA') + this.stickX,
      z = k('KeyW') - k('KeyS') + this.stickZ
    const quick = k('ShiftLeft') || k('ShiftRight') || Math.hypot(this.stickX, this.stickZ) > 0.9
    const speed = (quick ? 8.41 : 5.48) * (z < 0 ? 0.85 : 1) * g.reign.speed
    const len = Math.max(1, Math.hypot(x, z)),
      dir = sin(g.yaw),
      orth = cos(g.yaw)
    const targetX = ((x * orth + z * dir) * speed) / len,
      targetZ = ((z * orth - x * dir) * speed) / len
    const count = Math.max(1, Math.ceil(dt * 82))
    this.stride = 0
    this.recent -= dt
    for (let i = 0; i < count; i++) this.slide(dt / count, targetX, targetZ)
    const traveled = this.stride / Math.max(0.0001, dt)
    const damp = 1 - Math.exp(-dt * 16)
    const old = Math.floor(g.step / pi + 0.5)
    g.run += (clamp(traveled / 5.5) - g.run) * damp
    this.sprint += (clamp((traveled - 5.3) / 2.95) - this.sprint) * damp
    g.lateral += (clamp((orth * p.vx - dir * p.vz) / 6.7, -1, 1) - g.lateral) * damp
    const inAir = this.grounded
      ? 0
      : clamp(0.19 + Math.abs(p.y - this.lastGround) * 0.68 + Math.abs(p.vy) * 0.055)
    this.jumpPose += (inAir - this.jumpPose) * (1 - Math.exp(-dt * 18))
    g.landing *= Math.exp(-dt * 10)
    // Footfalls are driven by ground distance, not time spent pushing a wall.
    const delta = dt * (1.94 + Math.min(traveled, 10.6) * 1.828)
    g.step += delta * (p.vz * orth + p.vx * dir < -0.28 ? -1 : 1)
    if (
      this.grounded &&
      g.landing < 0.19 &&
      g.run > 0.43 &&
      old !== Math.floor(g.step / pi + 0.5) &&
      this.recent <= 0
    ) {
      this.recent = 0.101
      g.throws.impacts.step(Math.abs(old) % 2 ? 1 : -1)
      g.sound.play(
        (p.z > 12.84 ? 'wood' : 'step') + Math.abs(old % 3),
        0.207 + 0.078 * this.sprint,
        0.887 + g.rng() * 0.165,
        ((Math.abs(old) % 2) - 0.5) * 0.371,
      )
    }
  }
}
