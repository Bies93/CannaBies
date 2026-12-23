import type Jolt from 'jolt-physics'
import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { clamp, cos, sin, type P } from './geo'
import { bowlAxis, bowlLip } from './cityBong'
import { palette } from './ragRig'
import { RagWorld, type Skeleton } from './ragWorld'

type Speed = { vx: number; vy: number; vz: number }
export type Flight = { aimed: boolean; value: number; bounty: boolean; distance: number }
type Hit = { point: P; normal: P; velocity: P; delay: number; surface: boolean; rim?: boolean }
type Active = {
  n: Guest
  rig: Skeleton
  age: number
  blend: number
  stand: number
  ground: boolean
  flight?: Flight
  basket?: boolean
  hits: Set<number>
  impact?: Hit
}
const step = 1 / 120
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export class Ragdolls {
  readonly active = new Map<number, Active>()
  private world: RagWorld
  private debt = 0
  private pin?: Active
  private noise = 0
  private targets: Guest[] = []
  private props: Game['props']['bodies'][number][] = []
  constructor(
    private g: Game,
    J: typeof Jolt,
  ) {
    this.world = new RagWorld(J, g)
    // Called while Jolt has locked the world. Queue gameplay changes until
    // the end of the substep. Limbs may strike independently in one frame.
    this.world.isProjectile = (id) => !!this.active.get(id)?.flight
    this.world.onSurface = (id, tag, point, normal, velocity) => {
      const a = this.active.get(id)
      if (!a || a === this.pin || a.stand > 0 || a.basket) return
      if (a.impact && !(a.impact.rim && tag === 2)) return
      if (a.flight) {
        // A shoe still brushing the pavement on the way up is not a landing.
        if (a.age < 0.05 && dot(velocity, normal) > 0.1) return
        const local: P = [point[0] - bowlLip[0], point[1] - bowlLip[1], point[2] - bowlLip[2]]
        const axial = dot(local, bowlAxis)
        if (
          tag === 2 &&
          !g.bowl.full &&
          axial > 0.018 &&
          dot(normal, bowlAxis) > 0.62 &&
          dot(local, local) - axial * axial <= 0.416 ** 2 &&
          dot(velocity, bowlAxis) < 0
        ) {
          a.basket = true
        } else if (!a.impact)
          a.impact = {
            point,
            normal,
            velocity,
            delay: 0.072,
            surface: tag !== 1,
            rim: tag === 2 && axial > 0.018,
          }
      } else if (tag === 1) {
        if (velocity[1] < -2.65) this.noise = Math.max(this.noise, -velocity[1])
        a.ground = true
      }
    }
  }
  // Apply the release velocity to the actual centre of mass so imparting
  // angular velocity cannot steer an otherwise well-aimed throw.
  origin(): P {
    const rig = this.pin!.rig
    let x = 0,
      y = 0,
      z = 0,
      m = 0
    for (let i = 0; i < rig.bodies.length; i++) {
      const p = rig.bodies[i].GetPosition(),
        w = rig.parts[i].mass
      x += p.GetX() * w
      y += p.GetY() * w
      z += p.GetZ() * w
      m += w
    }
    return [x / m, y / m, z / m]
  }
  private wake(n: Guest) {
    let a = this.active.get(n.id)
    if (!a) {
      a = {
        n,
        rig: this.world.wake(n),
        age: 0,
        blend: 0,
        stand: 0,
        ground: false,

        hits: new Set(),
      }
      this.active.set(n.id, a)
    }
    n.mesh.setEnabled(true)
    n.mesh.alwaysSelectAsActiveMesh = true
    n.mesh.scaling.setAll(n.size)
    n.mesh.rotation.x = n.mesh.rotation.z = 0
    return a
  }
  stop(n: Guest) {
    const a = this.active.get(n.id)
    if (!a) return
    if (a === this.pin) {
      this.world.detach()
      this.pin = undefined
    }
    this.world.sleep(a.rig)
    n.skin[128] = 0
    n.mesh.alwaysSelectAsActiveMesh = false
    this.active.delete(n.id)
    if (!this.active.size) this.world.idle()
  }
  reset() {
    for (const a of this.active.values()) this.stop(a.n)
    this.debt = this.noise = 0
  }
  hold(n: Guest) {
    const a = this.wake(n)
    if (a.stand) a.blend = 0.068 * (1 - clamp(a.stand / 0.56))
    a.age = a.stand = 0
    a.ground = false
    a.hits.clear()
    a.impact = undefined
    this.pin = a
    this.world.attach(a.rig)
  }
  release(n: Guest, velocity: Speed, flight?: Flight) {
    const a = this.pin
    if (!a || a.n !== n) return
    const [x, y, z] = this.origin()
    this.world.detach()
    this.pin = undefined
    const drop = !flight
    n.mode = drop ? 'ragdoll' : 'thrown'
    a.flight = flight
    a.age = 0
    a.ground = false
    const spin = drop ? 0 : flight.aimed ? 1.26 : 3.3 + Math.hypot(velocity.vx, velocity.vz) * 0.17
    const wx = cos(this.g.yaw) * spin,
      wz = -sin(this.g.yaw) * spin
    for (const b of a.rig.bodies) {
      const p = b.GetPosition(),
        dy = p.GetY() - y
      this.world.launch(
        b,
        velocity.vx - wz * dy,
        velocity.vy + wz * (p.GetX() - x) - wx * (p.GetZ() - z),
        velocity.vz + wx * dy,
      )
      this.world.spin(b, wx, drop ? 0 : 1.75, wz)
    }
  }
  knock(n: Guest, vx: number, vy: number, vz: number, height = 0.73) {
    if (this.g.finished) return
    if (n.mode === 'ragdoll') {
      const a = this.active.get(n.id)
      if (!a) return
      a.age = a.stand = 0
      for (const [i, b] of a.rig.bodies.entries()) {
        const m = a.rig.parts[i].mass
        this.world.push(b, m * vx, m * vy, m * vz)
      }
      return
    }
    if (n.mode !== 'free') return
    const a = this.wake(n)
    n.mode = 'ragdoll'
    const i = height > 0.99 ? 3 : height > 0.71 ? 2 : height > 0.48 ? 0 : 7 + (n.id % 2) * 6
    // Apply most of the momentum through the skeleton, then the local
    // impulse at the struck segment. A trip and a shoulder hit topple differently.
    for (const b of a.rig.bodies) this.world.speed(b, n.vx + 0.62 * vx, vy * 0.7, n.vz + 0.62 * vz)
    const mass = a.rig.parts[i].mass
    this.world.push(a.rig.bodies[i], vx * mass * 1.82, vy * mass * 1.4, vz * mass * 1.82)
  }
  private dynamicContacts(a: Active) {
    const g = this.g,
      body = a.rig.bodies
    const root = body[0].GetPosition()
    const x = root.GetX(),
      z = root.GetZ()
    if (root.GetY() > 1.94) return
    // Walking guests and loose objects retain their normal controllers until
    // contact. Only test the limbs near one of those controllers.
    const { targets, props } = this
    targets.length = props.length = 0
    for (const n of g.guests) {
      if (n.mode === 'free' && (n.x - x) ** 2 + (n.z - z) ** 2 < 1.6 && !a.hits.has(n.id)) targets.push(n)
    }
    for (const b of g.props.bodies) if ((b.x - x) ** 2 + (b.z - z) ** 2 < 1.92) props.push(b)
    if (!targets.length && !props.length) return
    for (let i = 0; i < body.length; i++) {
      const b = body[i],
        p = b.GetPosition(),
        px = p.GetX(),
        py = p.GetY(),
        pz = p.GetZ()
      const v = b.GetLinearVelocity(),
        vx = v.GetX(),
        vy = v.GetY(),
        vz = v.GetZ()
      const r = a.rig.parts[i].half[0] * a.n.size + 0.024
      for (const n of targets) {
        if (n.mode !== 'free') continue
        const dx = n.x - px,
          dz = n.z - pz,
          dy = clamp(py, n.lift + 0.115, n.lift + 1.12 * n.size) - py
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 > (r + 0.126) ** 2) continue
        const d = Math.sqrt(d2) || 0.001
        const closing = ((vx - n.vx) * dx + vy * dy + (vz - n.vz) * dz) / d
        if (closing < 2.45) continue
        a.hits.add(n.id)
        const impulse = Math.min(8.7, closing * 0.51) / d
        this.knock(n, dx * impulse, Math.max(0.63, dy * impulse), dz * impulse, (py - n.lift) / n.size)
        this.world.push(b, -dx * impulse * 2, -dy * impulse * 2, -dz * impulse * 2)
        if (a.n.mode === 'thrown') {
          const pts = 125 * a.hits.size
          g.throws.strikes++
          g.havoc.record('strike')
          g.points += pts
          g.say((a.hits.size > 1 ? 'Mehrfachtreffer!' : 'Menschenkegeln!') + '  +' + pts, 1.05)
        }
        g.sound.play('impact', 0.63, 1.13)
      }
      for (const prop of props) {
        const dx = prop.x - px,
          dy = prop.y - py,
          dz = prop.z - pz
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 > (prop.r + r) ** 2) continue
        const dot = (vx - prop.vx) * dx + (vy - prop.vy) * dy + (vz - prop.vz) * dz
        if (a.flight && dot > 0) {
          const d = Math.sqrt(d2) || 1
          a.impact = {
            point: [px, py, pz],
            normal: [-dx / d, -dy / d, -dz / d],
            velocity: [vx, vy, vz],
            delay: 0.058,
            surface: true,
          }
        }
        if (dot < 0.17) continue
        const m = prop.ball ? 0.27 : 0.84
        const k = (1.38 * dot) / (Math.max(0.0001, d2) * (1 + m / a.rig.parts[i].mass))
        prop.vx += dx * k
        prop.vy += dy * k
        prop.vz += dz * k
        prop.spin += k * 0.24
        prop.kicked = 1.4
        this.world.push(b, -dx * k * m, -dy * k * m, -dz * k * m)
        if (a.impact) return
      }
    }
  }
  private finishHit(a: Active, h: Hit) {
    const g = this.g,
      [x, y, z] = h.point,
      [vx, vy, vz] = h.velocity
    g.splat(a.n, x, z, vx, vz, Math.hypot(vx, vy, vz), y, h.normal)
    g.throws.splats++
    const points = h.surface ? 150 : 100
    g.points += points
    g.say((h.surface ? 'Volltreffer!' : 'Bodenklatscher!') + '  +' + points, 0.89)
    g.havoc.record('splat')
  }
  private pose(a: Active, dt: number) {
    const { n, rig } = a,
      g = this.g,
      held = a === this.pin
    const root = rig.bodies[0].GetPosition()
    const x = root.GetX(),
      y = root.GetY(),
      z = root.GetZ()
    const vel = rig.bodies[0].GetLinearVelocity()
    const speed = Math.hypot(vel.GetX(), vel.GetY(), vel.GetZ())
    if (
      !held &&
      !a.impact &&
      !a.flight &&
      a.stand === 0 &&
      ((a.ground && a.age > 0.83 && speed < 0.77) || a.age > 4.65)
    ) {
      // The AI navigates the pavement. If the body is resting on furniture,
      // stand it up at the closest free edge rather than inside the obstacle.
      n.x = x
      n.z = z
      g.town.resolve(n, 0.247)
      a.stand = 0.001
      n.pose.set(n.step, 0, 0.61, 0)
      n.motion.set(0, 0, 0, g.clock)
    }
    if (!a.stand) {
      n.x = x
      n.z = z
    } else a.stand += dt
    const stand = ease(a.stand / 0.56)
    n.mesh.position.set(x + (n.x - x) * stand, (y - 0.596 * n.size) * (1 - stand), z + (n.z - z) * stand)
    n.lift = Math.max(0, y - 0.596 * n.size)
    if (!a.stand) {
      n.pose.set(g.clock * 6 + n.id, 0.38, 1, 0)
      n.motion.set(0, 0, 0, g.clock)
    }
    palette(n, rig.bodies, rig.parts, (1 - stand) * ease(a.blend / 0.068))
    g.fx.shadow(x, z, n.size * 1.19, n.lift)
    if (stand >= 1) {
      this.stop(n)
      n.mode = 'free'
      n.lift = n.magnet = n.stun = n.pause = n.delay = n.bump = 0
      n.angle = n.stride = n.mesh.rotation.y
      n.vx = n.vz = 0
      n.fear = 2.2
      n.escape = 0.41
      n.mesh.position.set(n.x, 0, n.z)
    }
  }
  update(dt: number, hand: P) {
    if (!this.active.size) {
      this.debt = 0
      return
    }
    const g = this.g
    this.world.syncLook(g)
    this.debt += dt
    const count = Math.floor(this.debt / step)
    if (count) this.world.movePlayer(g.player, count * step)
    if (count && this.pin && !g.smoke) this.world.moveHook(hand, count * step)
    for (let i = 0; i < count; i++) {
      this.debt -= step
      this.world.step(step)
      for (const a of this.active.values()) {
        a.age += step
        a.blend += step
        if (a.basket) {
          const p = a.rig.bodies[0].GetPosition()
          a.n.mesh.position.set(p.GetX(), p.GetY() - 0.596 * a.n.size, p.GetZ())
          this.stop(a.n)
          if (!g.bowl.full) g.basket(a.n, a.flight!)
          else
            this.finishHit(a, {
              point: [...bowlLip],
              normal: [...bowlAxis],
              velocity: [0, -8, 0],
              surface: true,
              delay: 0,
            })
        } else if (a.impact) {
          a.impact.delay -= step
          if (a.impact.delay <= 0) this.finishHit(a, a.impact)
        } else if (a !== this.pin && !a.stand) this.dynamicContacts(a)
      }
    }
    if (this.noise > 3.1) g.sound.play('impact', Math.min(0.62, this.noise * 0.051), 0.66 + g.rng() * 0.33)
    this.noise = 0
    for (const a of this.active.values()) {
      if (a === this.pin) a.n.mesh.setEnabled(!g.smoke)
      this.pose(a, dt)
    }
  }
}
