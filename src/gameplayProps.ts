import { shader, V, type Mesh, type P, cos, sin, pi, clamp } from './geo'
import { Quaternion, Vector4 } from '@babylonjs/core/Maths/math.vector'
import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { bounds } from './layout'
import { dist } from './physics'
import { chip } from './fx'
import { propGrip } from './propGrip'
import { propSets, type PropKind } from './propModels'
import { fly, preview, shot, launchSpin, extent } from './propFlight'

export type LooseBody = {
  mesh: Mesh
  kind: PropKind
  spec: (typeof propSets)[PropKind]
  round: boolean
  r: number
  homeX: number
  homeZ: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  lean: number
  tilt: number
  spin: number
  angle: number
  kicked: number
  hit: number
  quiet: number
  idle: number
  waveSeen: number
  respawn: number
  handoff?: number
  inbound?: boolean
  gift?: boolean
  thrown: boolean
}
export class LooseObjects {
  bodies: LooseBody[] = []
  held?: LooseBody
  focused?: LooseBody
  private axis = new V()
  private rotation = new Quaternion()
  private pickup = new Vector4()
  constructor(private g: Game) {
    const material = shader(g.scene, 'Strandgut', 'PROP')
    const focus = new Vector4()
    material.setVector4('pose', focus)
    material.setVector4('pickup', this.pickup)
    g.scene.onBeforeRenderObservable.add(() => {
      const p = g.player
      focus.set(p.x, p.y + 1.21, p.z, g.at.mesh.layerMask && !g.smoke ? 1 : 0)
      const b = this.held ?? this.focused
      if (b)
        this.pickup.set(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, this.held ? -1 : 1 + g.clock)
      else this.pickup.w = 0
    })
    for (const kind of Object.keys(propSets) as PropKind[]) {
      const spec = propSets[kind]
      const copies: Mesh[] = []
      spec.sites.forEach(([x, z], i) => {
        const variant = i % spec.variants
        const base = copies[variant]
        const mesh = base ? base.clone(spec.name) : spec.model(variant).mesh(g.scene, spec.name, material)
        if (!base) copies[variant] = mesh
        mesh.rotationQuaternion = Quaternion.Identity()
        const home = { x, z }
        g.town.resolve(home, spec.r + 0.06)
        this.bodies.push({
          mesh,
          kind,
          spec,
          round: kind === 'ball' || kind === 'coconut',
          r: spec.r,
          homeX: home.x,
          homeZ: home.z,
          x: home.x,
          z: home.z,
          y: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          lean: 0,
          tilt: 0,
          spin: 0,
          angle: 0,
          kicked: 0,
          hit: 0,
          quiet: 0,
          idle: 0,
          waveSeen: 0,
          respawn: 0,
          thrown: false,
        })
      })
    }
  }
  reset() {
    this.held = this.focused = undefined
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i]
      if (b.gift) {
        b.mesh.dispose()
        this.bodies.splice(i, 1)
      } else this.place(b, i)
    }
  }
  // Share the ordinary parcels' geometry and material. Keep at most two
  // showers in play and never take a present out of the player's hand.
  shower(x: number, y: number, z: number, dir: number) {
    const parcels = this.bodies.filter((b) => b.kind === 'parcel' && !b.gift)
    if (!parcels.length) return
    const gifts = this.bodies.filter((b) => b.gift)
    const reuse = gifts.filter(
      (b) => b !== this.held && !b.thrown && (b.respawn > 0 || (dist(b, this.g.player) > 4 && b.y < 0.8)),
    )
    for (let i = 0; i < 3; i++) {
      let b = reuse.shift()
      if (!b) {
        if (gifts.length >= 6) break
        const base = parcels[i % parcels.length]
        b = { ...base, gift: true, mesh: base.mesh.clone('Schlittenpost') }
        this.bodies.push(b)
        gifts.push(b)
      }
      this.place(b, i)
      b.x = x + (i - 1) * 0.83
      b.y = y + 0.51 + i * 0.21
      b.z = z - 0.68
      b.vx = (i - 1) * 3.95 + dir * 1.14
      // The flight lane is offshore. Lob each parcel independently back
      // over the railing before handing control to street collisions.
      b.inbound = true
      b.vy = 5.91 + (i % 2) * 1.51
      b.vz = -12.56 - 1.56 * i
      b.lean = (i - 1) * 1.45
      b.spin = dir * (6 + i)
      b.mesh.position.set(b.x, b.y, b.z)
    }
  }
  private place(b: LooseBody, i: number) {
    b.mesh.renderingGroupId = 0
    b.mesh.scaling.setAll(1)
    b.handoff = 0
    b.inbound = false
    b.x = b.homeX
    b.z = b.homeZ
    b.y = b.spec.h
    b.vx = b.vy = b.vz = b.kicked = b.hit = b.quiet = b.idle = b.lean = b.tilt = b.spin = b.respawn = 0
    b.waveSeen = this.g.count
    b.thrown = false
    b.angle = i * 0.581
    Quaternion.RotationYawPitchRollToRef(b.angle, b.round ? i * 0.649 : 0, 0, b.mesh.rotationQuaternion!)
    b.mesh.position.set(b.x, b.y, b.z)
    b.mesh.setEnabled(b.kind !== 'parcel' || this.g.world.christmas.enabled)
  }
  loose(b: LooseBody) {
    return b !== this.held && !b.respawn && b.mesh.isEnabled()
  }
  // Score in the same units as Game.pick so a guest and a prop never both
  // advertise a grab. Prefer the actual reticle for deliberate low picks.
  pick(best: number, reach: number) {
    const g = this.g,
      p = g.player,
      cam = g.camera,
      s = sin(g.yaw),
      c = cos(g.yaw)
    let target: LooseBody | undefined
    for (const b of this.bodies) {
      if (!this.loose(b)) continue
      const x = b.x - p.x,
        z = b.z - p.z,
        dy = b.y - p.y - 0.47
      const d = Math.hypot(x, z),
        range = Math.hypot(d, dy)
      const f = x * s + z * c
      if (range > reach + b.r * 0.55 || f < 0 || (f < 0.47 * d && d > 1.08) || Math.abs(dy) > 2.35) continue
      const miss = Math.abs(Math.atan2(1.64 + p.y - b.y, d) - g.look)
      if (miss > 1.31 && d > 1.32) continue
      const offset = x * c - z * s - g.cam.aimOffset
      const aim = f / (Math.hypot(offset, f) || 1)
      const ax = b.x - cam.position.x,
        ay = b.y - cam.position.y,
        az = b.z - cam.position.z
      const { x: look, y: yaw } = cam.rotation
      const depth = (ax * sin(yaw) + az * cos(yaw)) * cos(look) - ay * sin(look)
      const offAxis = Math.sqrt(Math.max(0, ax * ax + ay * ay + az * az - depth * depth))
      const deliberate = depth > 0 && offAxis < b.r + depth * 0.032
      // Break close calls in favour of a guest. A prop under the reticle
      // keeps the full deliberate-pick bonus, even in a crowd.
      const bias = deliberate ? -1.32 : 0.31
      const rank = range * 0.47 + (1 - aim) * 5.8 + miss * 0.54 + 0.12 + bias
      if (rank >= best || !g.town.sight(p, b, p.y + 1.24, b.y)) continue
      best = rank
      target = b
    }
    return target
  }
  grab(b: LooseBody) {
    const g = this.g
    if (g.holding || !this.loose(b)) return
    this.held = b
    this.focused = undefined
    g.grip.beginProp([b.x, b.y, b.z])
    g.grab = 0.31
    b.kicked = b.hit = b.idle = b.vx = b.vy = b.vz = b.spin = 0
    b.thrown = false
    g.sound.play('latch', 0.42, 1.31 - 0.23 * b.spec.mass)
  }
  carry(hand: P, dt: number, photo = false) {
    const b = this.held
    if (!b) return
    const g = this.g
    ;[b.x, b.y, b.z] = hand
    const shape = propGrip[b.kind]
    const fp = !g.at.mesh.layerMask
    const inGlove = fp && !g.grip.inTransit
    b.mesh.position.set(...hand)
    // Share depth with the visible fingers so they can wrap behind the prop.
    b.mesh.renderingGroupId = inGlove ? 1 : 0
    b.mesh.scaling.setAll(fp ? 1 + (shape.scale - 1) * g.grip.weight : 1)
    if (!b.round) {
      Quaternion.RotationYawPitchRollToRef(
        fp ? g.camera.rotation.y : g.yaw + (shape.neck ? 0.19 : 0),
        fp
          ? g.camera.rotation.x
          : shape.neck
            ? -0.036 - 0.13 * g.throws.winding
            : 0.119 * g.run + 0.037 + 0.084 * g.movement.sprint,
        shape.twist + (fp ? g.camera.rotation.z : 0.046 * sin(g.step) * g.run),
        this.rotation,
      )
      const q = b.mesh.rotationQuaternion!
      Quaternion.SlerpToRef(q, this.rotation, inGlove ? 1 : 1 - Math.exp(-dt * 17), q)
    }
    if (!photo && g.throws.showPath) preview(g, b, g.throws.power)
  }
  release(power?: number) {
    const b = this.held
    if (!b) return
    const g = this.g,
      p = g.player
    b.mesh.renderingGroupId = 0
    b.handoff = 0.124
    this.held = undefined
    g.grip.clear()
    b.inbound = false
    b.quiet = 0.55
    b.angle = g.yaw
    b.lean = -0.18
    b.tilt = 0
    b.waveSeen = g.count
    if (power === undefined) {
      b.vx = p.vx * 0.48 + 0.48 * sin(g.yaw)
      b.vz = p.vz * 0.48 + 0.48 * cos(g.yaw)
      b.vy = Math.min(0, p.vy)
      return
    }
    Object.assign(b, shot(g, b, power))
    b.thrown = true
    b.kicked = 3.7
    b.angle = Math.atan2(b.vx, b.vz)
    b.spin = launchSpin(power)
    b.tilt = pi / 2
    g.sound.play('dash', 0.39 + power * 0.22, 1.54 - 0.25 * b.spec.mass)
  }
  private kick(b: LooseBody) {
    const { player: p } = this.g
    const d = dist(b, p)
    if (d > b.r + 0.51 || Math.abs(b.y - p.y - 0.51) > 0.83 || b.quiet > 0.01) return
    const x = b.x - p.x,
      z = b.z - p.z
    const nx = d > 0.001 ? x / d : 0,
      nz = d > 0.001 ? z / d : 1
    const active = this.g.reign.tier >= 2
    const force = Math.max(0, p.vx * nx + p.vz * nz)
    if (force < 1.24 || (b === this.focused && force < 5.7 && d > b.r + 0.24)) return
    const power = clamp((force + 1.9) * (b.kind === 'ball' ? 1.34 : 1.04), 2.1, active ? 19 : 13.9)
    const facing = nx * sin(this.g.yaw) + nz * cos(this.g.yaw)
    const a = power > 6 && facing > 0.38 ? 0.51 : 0
    b.vx = power * (nx * (1 - a) + sin(this.g.yaw) * a)
    b.vz = power * (nz * (1 - a) + cos(this.g.yaw) * a)
    b.vy = b.kind === 'ball' ? Math.min(power * 0.34, 5.25) : Math.min(power * 0.31, 4.24)
    b.angle = Math.atan2(nx, nz)
    b.tilt = 1.77
    b.spin = Math.min(18, power * 2.7)
    b.quiet = 0.27
    b.kicked = 2.8
    if (power > 4.5) {
      this.g.sound.play(b.kind === 'ball' ? 'ball' : 'impact', b.kind === 'ball' ? 0.56 : 0.52, 1.09)
      this.g.fx.burst(b.x, b.y, b.z, 4)
    }
  }

  private rotate(b: LooseBody, dt: number) {
    const q = b.mesh.rotationQuaternion!
    // Blend out the view-model scale and tilt while the object clears the
    // fingers. Collision and the targeting guide always use the full size.
    const blend = b.handoff ? clamp(dt / b.handoff) : 1
    if (b.handoff) {
      b.mesh.scaling.setAll(b.mesh.scaling.x + (1 - b.mesh.scaling.x) * blend)
      b.handoff = Math.max(0, b.handoff - dt)
    }
    const speed = Math.hypot(b.vx, b.vz)
    if (b.round) {
      if (speed > 0.023) {
        this.axis.set(b.vz / speed, 0, -b.vx / speed)
        Quaternion.RotationAxisToRef(this.axis, dt * Math.min(22, speed / b.r), this.rotation)
        this.rotation.multiplyToRef(q, q)
        q.normalize()
      }
    } else {
      if (blend < 1) {
        Quaternion.RotationYawPitchRollToRef(b.angle, b.lean, 0, this.rotation)
        Quaternion.SlerpToRef(q, this.rotation, blend, q)
      } else Quaternion.RotationYawPitchRollToRef(b.angle, b.lean, 0, q)
    }
    b.mesh.position.set(b.x, b.y, b.z)
  }
  private sound(b: LooseBody, gain: number) {
    const g = this.g
    const d = dist(g.player, b)
    const pan = ((b.x - g.player.x) * cos(g.yaw) - (b.z - g.player.z) * sin(g.yaw)) / Math.max(0.5, d)
    const sound =
      b.kind === 'ball' ? 'ball' : b.kind === 'coconut' ? 'wood1' : b.kind === 'bottle' ? 'latch' : 'impact'
    g.sound.play(sound, gain / (1 + 0.012 * d * d), 1.32 - 0.21 * b.spec.mass, pan)
  }
  breakOnImpact(b: LooseBody, speed: number) {
    const glass = b.kind === 'bottle'
    if ((!glass && b.kind !== 'parcel') || b.respawn || speed < (b.thrown ? 4.05 : 7.6)) return false
    const g = this.g
    b.respawn = glass ? 9 : 12
    b.mesh.setEnabled(false)
    const gain = 0.72 / (1 + 0.014 * dist(b, g.player) ** 2)
    g.sound.play(glass ? 'shatter' : 'pop', gain, glass ? 1.31 : 0.87)
    const colors: P[] = glass
      ? [
          [0.54, 0.99, 0.96],
          [0.18, 0.67, 0.67],
          [1, 0.95, 0.81],
        ]
      : [
          [1, 0.11, 0.08],
          [1, 0.76, 0.14],
          [0.03, 0.82, 0.59],
          [0.98, 0.97, 0.89],
        ]
    for (let i = 0; i < 32; i++) {
      const a = i * 2.39996,
        u = Math.random(),
        v = Math.random(),
        r = 0.61 + 2.67 * v
      const x = cos(a),
        z = sin(a)
      g.fx.spawn(
        i % 5 === 0 ? 2 : glass ? chip.glass : chip.paper,
        b.x + x * 0.087,
        b.y + 0.15 * u,
        b.z + z * 0.087,
        x * r + b.vx * 0.085,
        0.73 + u * 3.48,
        z * r + b.vz * 0.085,
        (0.036 + 0.064 * v) * (glass ? 1 : 1.35),
        colors[i % colors.length],
        0.51 + u * (glass ? 0.36 : 0.77),
      )
    }
    g.fx.spawn(1, b.x, b.y, b.z, 0, 0.53, 0, 0.46, glass ? [0.78, 0.924, 0.95] : [1, 0.89, 0.73], 0.41, 0.63)
    g.crowd.incident(b, 0.55)
    return true
  }
  private collide(b: LooseBody, n: Guest) {
    if (n.mode !== 'free') return
    const dx = n.x - b.x,
      dz = n.z - b.z,
      r = b.r + 0.175 * n.size
    if (Math.abs(dx) > r || Math.abs(dz) > r) return
    const dy = clamp(b.y, n.lift + 0.14 * n.size, n.lift + 1.06 * n.size) - b.y
    const dd = dx * dx + dz * dz + dy * dy
    if (dd >= r * r) return
    const d = Math.sqrt(dd) || 0.0001,
      nx = dx / d,
      ny = dy / d,
      nz = dz / d
    const closing = (b.vx - n.vx) * nx + (b.vz - n.vz) * nz + b.vy * ny
    b.x -= nx * (r - d)
    b.z -= nz * (r - d)
    b.y -= Math.min(0, ny) * (r - d)
    if (closing <= 0) return
    const g = this.g
    const speed = Math.hypot(b.vx, b.vy, b.vz)
    const impact = Math.min(speed, closing * 0.79 + speed * 0.21)
    if (impact > 3.32 && b.kicked > 0 && n.stun <= 0) {
      const push = clamp(impact * (0.32 + 0.24 * b.spec.mass), 2.8, 11.8)
      const lift = clamp(0.19 * push + 0.11 * Math.abs(b.vy), 0.69, 3.8)
      n.stun = 0.69
      n.fear = 1.34
      n.startle = 0.47
      n.pause = 0
      g.ragdolls.knock(
        n,
        (0.55 * nx + (0.45 * b.vx) / speed) * push,
        lift,
        (0.55 * nz + (0.45 * b.vz) / speed) * push,
        (b.y - n.lift) / n.size,
      )
      g.crowd.incident(n, 0.68)
      g.sound.play('impact', 0.61, 1.31)
      if (b.thrown) g.combat.impact(0.19 + 0.28 * clamp(push / 10))
      if (b.thrown) g.say('Volltreffer!', 0.76)
      if (this.breakOnImpact(b, speed)) return
      this.sound(b, 0.41)
      g.fx.burst(b.x, b.y, b.z, 10)
    }
    // A soft ball rebounds. A heavy coconut can plough through a line of guests.
    const recoil = (closing * (1 + b.spec.bounce)) / (1 + b.spec.mass * 0.61)
    b.vx -= nx * recoil
    b.vz -= nz * recoil
    b.vy -= ny * recoil
    if (closing > 1.3) {
      b.tilt = pi / 2
      b.angle = Math.atan2(b.vx, b.vz)
      b.vy = Math.max(closing * 0.135, b.vy)
    }
  }
  private redirect(b: LooseBody) {
    const exit = this.g.pier.throwAt(b, b.y)
    if (!exit) return false
    ;[b.x, b.y, b.z] = exit.from
    ;[b.vx, b.vy, b.vz] = exit.speed
    b.spin = 9
    b.kicked = 3
    b.hit = 0.11
    return true
  }
  private move(b: LooseBody, dt: number) {
    const g = this.g,
      t = g.town
    const old = extent(b)
    if (!b.round) {
      if (!b.thrown || b.idle > 0.1) {
        b.spin += dt * ((b.tilt - b.lean) * 73 - b.spin * 10)
      }
      b.lean += dt * b.spin
    }
    const half = extent(b)
    const last = b.y - old
    fly(b, b.spec.drag, dt)
    const floor = t.support(b, b.r * 0.73, last + 0.028, true) + half
    let impact = 0
    if (b.y <= floor + 0.004 && b.vy <= 0) {
      b.y = floor
      impact = -b.vy
      if (impact > 3.9 && b.kicked > 0 && floor - half < 0.04)
        g.throws.impacts.scatter(b.x, b.z, 0.34 + 0.34 * clamp(impact / 12), b.vx, b.vz)
      b.vy = impact > 0.96 ? impact * b.spec.bounce : 0
      const friction = Math.exp(-dt * (b.round ? 1.62 : 5.7))
      b.vx *= friction
      b.vz *= friction
      if (b.thrown) {
        if (impact > 1.5 && this.redirect(b)) return
        if (this.breakOnImpact(b, impact)) return
        b.thrown = false
        b.lean = Math.atan2(sin(b.lean), cos(b.lean))
        b.tilt = b.lean < 0 ? -pi / 2 : pi / 2
        b.spin *= 0.29
      }
    }
    const ceil = t.ceiling(b, b.r, b.y - half)
    if (b.y + half > ceil && b.y < ceil + 0.3) {
      b.y = ceil - half
      impact = Math.max(impact, b.vy)
      b.vy = -Math.abs(b.vy) * b.spec.bounce
    }
    const incomingX = b.vx,
      incomingZ = b.vz
    const wall = t.resolve(b, b.r, Math.max(0, b.y - half + 0.004), b, b.spec.bounce, false, 2 * half)
    if (wall > 1.54 && !b.round) {
      // Tilting bottles and cones spin around the contact instead of
      // mirroring their centre velocity and keeping the old orientation.
      const tangent = (b.vx - incomingX) * incomingZ - (b.vz - incomingZ) * incomingX
      b.spin = clamp(b.spin * 0.48 + tangent * 0.047 + wall * 0.41, -18, 18)
      b.angle = Math.atan2(b.vx, b.vz)
      b.tilt = Math.PI * 0.5
    }
    if (wall > 1.8 && b.thrown && this.redirect(b)) return
    if (b.kicked > 0 && wall > 8.3 && (b.thrown || b.spec.mass >= 1.2) && b.hit <= 0)
      g.demolition.hit(b, b.r + 0.145, Math.min(2.16, b.spec.mass * wall * 0.059))
    const speed = Math.max(impact, wall)
    if (speed > 3.6 && b.kicked > 0) {
      if (this.breakOnImpact(b, speed)) return
      if (b.hit <= 0) {
        this.sound(b, 0.37)
        b.hit = 0.16
      }
    }
    for (const n of g.guests) {
      this.collide(b, n)
      if (b.respawn) break
    }
  }
  private pair(a: LooseBody, b: LooseBody) {
    const dx = a.x - b.x,
      dz = a.z - b.z,
      r = a.r + b.r
    if (Math.abs(dx) >= r || Math.abs(dz) >= r) return
    // Find the closest points of the two vertical cores. A high ball
    // can now knock the neck of a bottle and separate vertically.
    const delta = a.y - b.y
    const dy =
      Math.sign(delta) *
      Math.max(0, Math.abs(delta) - Math.max(0, extent(a) - a.r) - Math.max(0, extent(b) - b.r))
    const dd = dx * dx + dy * dy + dz * dz
    if (dd >= r * r) return
    const d = Math.sqrt(dd) || 0.0001,
      nx = dx / d,
      ny = dy / d,
      nz = dz / d
    const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz
    const wa = b.spec.mass / (a.spec.mass + b.spec.mass),
      wb = 1 - wa
    a.x += nx * (r - d) * wa
    a.z += nz * (r - d) * wa
    const ay = Math.max(extent(a) - a.y, ny * (r - d) * wa)
    const by = Math.max(extent(b) - b.y, -ny * (r - d) * wb)
    a.y += Math.max(ay, ny * (r - d) + by)
    b.y += Math.max(by, -ny * (r - d) + ay)
    b.x -= nx * (r - d) * wb
    b.z -= nz * (r - d) * wb
    if (v <= 0) return
    const impulse = v * (1 + Math.min(a.spec.bounce, b.spec.bounce))
    a.vx += nx * impulse * wa
    a.vy += ny * impulse * wa
    a.vz += nz * impulse * wa
    b.vx -= nx * impulse * wb
    b.vy -= ny * impulse * wb
    b.vz -= nz * impulse * wb
    if (v > 1.28) {
      a.tilt = b.tilt = pi / 2
      if (!a.round) a.spin = clamp(a.spin * 0.5 + wa * v * 1.72, -17, 17)
      if (!b.round) b.spin = clamp(b.spin * 0.5 - wb * v * 1.72, -17, 17)
      a.angle = Math.atan2(a.vx, a.vz)
      b.angle = Math.atan2(b.vx, b.vz)
      a.kicked = b.kicked = Math.max(a.kicked, b.kicked)
      if (a.kicked > 0) {
        this.breakOnImpact(a, v)
        this.breakOnImpact(b, v)
      }
    }
  }
  private active: LooseBody[] = []
  private sleeping: LooseBody[] = []
  private winter = false
  update(dt: number, menu: boolean) {
    const g = this.g
    if (menu) this.focused = undefined
    if (this.winter !== g.world.christmas.enabled) {
      this.winter = g.world.christmas.enabled
      for (const b of this.bodies) if (b.kind === 'parcel') b.mesh.setEnabled(this.winter && !b.respawn)
    }
    const active = this.active
    active.length = this.sleeping.length = 0
    let steps = 1
    if (!menu) {
      for (const [index, b] of this.bodies.entries()) {
        if (b.respawn > 0) {
          if (b.gift) continue
          b.respawn -= dt
          if (b.respawn <= 0) {
            const home = { x: b.homeX, z: b.homeZ }
            if (
              dist(home, g.player) < 1.17 ||
              g.guests.some((n) => n.mode === 'free' && dist(n, home) < 0.56) ||
              this.bodies.some((other) => this.loose(other) && dist(other, home) < other.r + b.r + 0.08)
            )
              b.respawn = 0.61
            else this.place(b, index)
          }
          continue
        }
        if (!this.loose(b)) continue
        if (b.gift && b.y > 1.1 && !b.thrown) {
          for (let i = 0; i < 5; i++) {
            const t = i * 0.025,
              r = 0.245 - i * 0.039
            g.fx.quad(
              b.x - b.vx * t,
              b.y - b.vy * t,
              b.z - b.vz * t,
              [r, 0, 0],
              [0, r, 0],
              [1, 0.68, 0.19],
              0.83 - i * 0.127,
              5,
            )
          }
        }
        if (b.inbound) {
          fly(b, b.spec.drag, dt)
          b.lean += b.spin * dt
          if (b.z <= bounds.z1 - b.r) {
            b.inbound = false
            b.lean = Math.atan2(sin(b.lean), cos(b.lean))
            b.vz *= 0.57
          }
          continue
        }
        b.quiet -= dt
        b.kicked -= dt
        b.hit -= dt
        if (g.wave > 0 && b.waveSeen !== g.count) {
          const dx = b.x - g.waveOrigin.x,
            dz = b.z - g.waveOrigin.z,
            r = Math.hypot(dx, dz)
          if (r <= g.waveRadius) {
            b.waveSeen = g.count
            const blast = (b.kind === 'ball' ? 2.45 : 0.73) * clamp(1.34 - r / 10)
            b.vx += (dx * blast) / Math.max(r, 0.01)
            b.vz += (dz * blast) / Math.max(r, 0.01)
            b.vy = Math.max(b.vy, blast * 0.54)
            if (!b.round) {
              b.angle = Math.atan2(dx, dz)
              b.spin += blast * 3
            }
          }
        }
        if (!g.smoke) this.kick(b)
        const field = g.reign.field
        if (!g.smoke && field && !field.leaf && field.age < field.delay) {
          const d = dist(b, field)
          if (d > 0.45 && d < field.radius && g.town.sight(b, field, b.y, 0.86)) {
            const a = field.wave
              ? Math.atan2(field.wave.dx, field.wave.dz)
              : Math.atan2(field.x - b.x, field.z - b.z) + 0.68
            b.vx += dt * 13.8 * sin(a)
            b.vz += dt * 13.8 * cos(a)
            b.vy += dt * 17.7
            b.kicked = 1.85
          }
        }

        const speed = Math.hypot(b.vx, b.vy, b.vz)
        if (b.idle > 0.74 && speed < 0.011 && b.kicked <= 0 && dist(b, g.player) > 12 && b.y < 0.46) {
          this.sleeping.push(b)
          continue
        }
        active.push(b)
        if (b.thrown || speed > 3) steps = Math.max(steps, Math.ceil(dt * Math.max(120, speed / 0.113)))
      }
      // Wake distant props in the flight corridor as well as near the player.
      // A long shot must still be able to scatter a group of sleeping objects.
      for (const b of this.sleeping) {
        for (const a of active) {
          if (a.kicked <= 0) continue
          const reach = a.r + b.r + 0.18 + dt * (Math.abs(a.vx) + Math.abs(a.vz))
          if (Math.abs(a.x - b.x) <= reach && Math.abs(a.z - b.z) <= reach) {
            active.push(b)
            break
          }
        }
      }
      // Substep the group together so even two fast projectiles crossing one
      // another get a contact before either has advanced to the next frame.
      steps = Math.min(32, steps)
      for (let j = 0; j < steps; j++) {
        for (const b of active) if (!b.respawn) this.move(b, dt / steps)
        for (let i = 0; i < active.length; i++) {
          const a = active[i]
          if (a.respawn) continue
          for (let k = 0; k < i; k++) {
            const b = active[k]
            if (!b.respawn) this.pair(a, b)
            if (a.respawn) break
          }
        }
      }
    }
    for (const b of this.bodies) {
      if (!this.loose(b)) continue
      if (!menu) {
        b.idle = Math.hypot(b.vx, b.vy, b.vz) < 0.08 ? b.idle + dt : 0
        if (!b.inbound && (b.idle < 0.74 || b.kicked > 0))
          g.town.resolve(b, b.r, b.y - extent(b) + 0.01, b, 0.23)
        this.rotate(b, dt)
      }
      if (b.inbound) continue
      const lift = Math.max(0, b.y - extent(b))
      g.fx.shadow(b.x, b.z, b.r * 2.67, lift)
      // A small dense core under the actual point of support, also on low.
      if (lift < 0.18 && (b.x - g.player.x) ** 2 + (b.z - g.player.z) ** 2 < 128) {
        const w = b.r * (b.round ? 0.68 : 0.92)
        g.fx.quad(b.x, 0.018, b.z, [w, 0, 0], [0, 0, w], [0.052, 0.038, 0.06], 0.485 * (1 - lift / 0.18))
      }
    }
  }
}
