import type Jolt from 'jolt-physics'
import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { clamp, cos, sin, type P } from './geo'
import { course } from './santaFlight'
import { bounds } from './layout'
import { gravity } from './gameplayMotion'
import { bowlAxis, bowlLip } from './cityBong'
import { palette } from './ragRig'
import { RagWorld, type Skeleton } from './ragWorld'

type Speed = { vx: number; vy: number; vz: number }
export type Flight = {
  arrival?: number
  spin?: boolean
  charge?: number
  aimed: boolean
  value: number
  bounty: boolean
  distance: number
}
type Hit = { point: P; normal: P; velocity: P; delay: number; surface: boolean; rim?: boolean }
type Active = {
  n: Guest
  rig: Skeleton
  age: number
  blend: number
  stand: number
  ground: boolean
  launched: boolean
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
  readonly world: RagWorld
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
    this.world.onSurface = (id, tag, point, normal, velocity, part) => {
      const a = this.active.get(id)
      if (!a || a === this.pin || a.stand > 0 || a.basket) return
      if (a.impact && !(a.impact.rim && tag === 2)) return
      if (a.flight) {
        // The arc has already cleared scenery. A trailing shoe brushing
        // the railing should not cancel a confirmed throw.
        if (a.flight.arrival && part >= 4) return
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
        } else if (!a.impact) {
          // Give a glancing limb time to fold around the contact under
          // Jolt constraints. A direct torso impact transfers energy sooner.
          const incident = Math.max(0, -dot(velocity, normal))
          const load = clamp(incident / 16)
          const limb = part >= 4
          a.impact = {
            point,
            normal,
            velocity,
            delay: 0.102 - 0.051 * load + (limb ? 0.042 : part === 3 ? 0.008 : 0),
            surface: tag !== 1,
            rim: tag === 2 && axial > 0.018,
          }
        }
      } else if (tag === 1) {
        if (velocity[1] < -2.65) this.noise = Math.max(this.noise, -velocity[1])
        if (a.age > 0.06) a.launched = false
        a.ground = true
      }
    }
  }
  // Apply the release velocity to the actual centre of mass so imparting
  // angular velocity cannot steer an otherwise well-aimed throw.
  get guiding() {
    for (const a of this.active.values()) if (a.flight?.arrival && !a.impact) return true
    return false
  }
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
        launched: false,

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
  airborne(n: Guest) {
    // A real launch is required. Dropping and grabbing the same guest
    // repeatedly must never charge a throw.
    const a = this.active.get(n.id)
    return !!a?.launched && n.mode === 'ragdoll' && n.lift > 0.045 && !a.stand
  }
  hold(n: Guest) {
    const a = this.wake(n)
    if (a.stand) a.blend = 0.068 * (1 - clamp(a.stand / 0.56))
    a.age = a.stand = 0
    a.ground = false
    n.life.breath = 0.96 + 0.43 * n.life.nerve
    a.launched = false
    a.hits.clear()
    a.impact = undefined
    this.pin = a
    this.world.attach(a.rig)
    const chest = a.rig.bodies[2].GetPosition()
    return [chest.GetX(), chest.GetY(), chest.GetZ()] as P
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
      a.ground = false
      a.launched = vy >= 1.8
      for (const [i, b] of a.rig.bodies.entries()) {
        const m = a.rig.parts[i].mass
        this.world.push(b, m * vx, m * vy, m * vz)
      }
      return
    }
    if (n.mode !== 'free') return
    const a = this.wake(n)
    n.mode = 'ragdoll'
    if (vy > 2.42 || Math.hypot(vx, vz) > 3.4)
      this.g.crowd.hats.release(n, n.x, n.lift + 1.077 * n.size, n.z, vx, vz)
    n.life.wear.w = clamp(n.life.wear.w + 0.23)
    this.g.crowd.sound.call(n, 'hit')
    a.launched = vy >= 1.8
    const i = height > 0.99 ? 3 : height > 0.71 ? 2 : height > 0.48 ? 0 : 7 + (n.id % 2) * 6
    // Apply most of the momentum through the skeleton, then the local
    // impulse at the struck segment. A trip and a shoulder hit topple differently.
    for (const b of a.rig.bodies) this.world.speed(b, n.vx + 0.62 * vx, vy * 0.7, n.vz + 0.62 * vz)
    const mass = a.rig.parts[i].mass
    this.world.push(a.rig.bodies[i], vx * mass * 1.82, vy * mass * 1.4, vz * mass * 1.82)
  }
  // Pull the centre of mass toward an orbit using short impulses. The
  // joints remain free to bend against other guests, railings and scenery.
  swirl(n: Guest, rate: number, dt: number) {
    const a = this.active.get(n.id)
    if (!a || a === this.pin || a.flight || a.impact) return
    const p = this.g.player,
      b = a.rig.bodies[0],
      root = b.GetPosition(),
      v = b.GetLinearVelocity()
    const dx = root.GetX() - p.x,
      dz = root.GetZ() - p.z,
      r = Math.max(0.15, Math.hypot(dx, dz))
    const pull = clamp((1.44 + 0.13 * (n.id % 4) - r) * 5.6, -10, 5)
    const tangent = rate * 7.9
    const k = 1 - Math.exp(-dt * 13)
    const vx = (0.91 * p.vx + (pull * dx + tangent * dz) / r - v.GetX()) * k
    const vz = (0.91 * p.vz + (pull * dz - tangent * dx) / r - v.GetZ()) * k
    const target = p.y + 0.79 + 0.21 * (n.id % 4) + 0.19 * sin(6.4 * this.g.clock + n.id)
    const vy = (clamp((target - root.GetY()) * 6.4, -5, 6) - v.GetY()) * k + gravity * dt
    a.age = a.stand = 0
    a.ground = false
    for (const [i, body] of a.rig.bodies.entries()) {
      const m = a.rig.parts[i].mass
      this.world.push(body, m * vx, m * vy, m * vz)
    }
  }
  // Release the existing skeleton into the regular projectile contact
  // path. A wall, the ground or the open bowl decides the outcome.
  fling(n: Guest, yaw: number, speed: number) {
    const a = this.active.get(n.id)
    if (!a || a === this.pin || a.flight || n.mode !== 'ragdoll') return
    const p = this.g.player
    a.age = a.stand = 0
    a.ground = false
    a.hits.clear()
    a.flight = {
      spin: true,
      aimed: false,
      value: n.personality === 'vip' ? 300 : 150,
      bounty: false,
      distance: Math.hypot(n.x - p.x, n.z - p.z),
    }
    n.mode = 'thrown'
    const x = sin(yaw),
      z = cos(yaw)
    for (const body of a.rig.bodies) {
      this.world.launch(body, x * speed + 0.3 * p.vx, 2.1 + 0.27 * (n.id % 4), z * speed + 0.3 * p.vz)
      this.world.spin(body, 5 * z, 3.8, -5 * x)
    }
  }
  // A point constraint alone leaves all three axes free. On a fast pull
  // the pelvis can orbit the glove for seconds. Damp motion relative to
  // the collar, applying bounded impulses instead of setting joint poses.
  private steadyGrip(a: Active) {
    const { bodies, parts } = a.rig,
      chest = bodies[2]
    const anchor = chest.GetPosition(),
      v = chest.GetLinearVelocity()
    const size = a.n.size
    const life = a.n.life,
      age = a.age
    const cycle = age * (10.3 + life.nerve * 3.47) + 0.87 * sin(age * 4.3) + a.n.id * 2.39
    // Kicks come in short, increasingly breathless bursts. They act on
    // separate masses and never replace the collar joint or velocity at release.
    const strain = clamp(0.24 + 0.69 * sin(3.43 * age + a.n.id) + 0.56 * cos(1.27 * age))
    const struggle = clamp(0.25 + 0.58 * strain + 0.62 * Math.exp(-age * 1.1) + 0.4 * this.g.havoc.squeeze)
    const q = chest.GetRotation()
    const yaw = Math.atan2(
      2 * (q.GetW() * q.GetY() + q.GetX() * q.GetZ()),
      1 - 2 * (q.GetY() ** 2 + q.GetX() ** 2),
    )
    const c = cos(yaw),
      s = sin(yaw)
    // Twist towards the captor without locking pitch and roll. Limbs
    // have to move in the torso's frame, not across each other.
    const desired = this.g.yaw + Math.PI + 0.41 + 0.37 * struggle * sin(cycle * 0.38)
    const angle = Math.atan2(sin(desired - yaw), cos(desired - yaw))
    const av = chest.GetAngularVelocity()
    this.world.spin(chest, av.GetX(), av.GetY() + (clamp(angle * 6.8, -6.1, 6.1) - av.GetY()) * 0.28, av.GetZ())
    // The guest tries to look up at the captor. A bounded neck drive lets
    // the head recoil and keeps its limits in force during a sharp turn.
    const headBody = bodies[3],
      headQ = headBody.GetRotation(),
      omega = headBody.GetAngularVelocity()
    const forwardY = 2 * (headQ.GetY() * headQ.GetZ() - headQ.GetW() * headQ.GetX())
    const up = clamp(
      0.33 + (this.g.at.mesh.layerMask ? 0 : this.g.look * 0.43) + 0.19 * struggle * sin(cycle * 0.57),
      0.23,
      0.68,
    )
    const tilt = (clamp((forwardY - up) * 14, -6, 6) - (omega.GetX() * c - omega.GetZ() * s)) * 0.38
    this.world.spin(headBody, omega.GetX() + c * tilt, omega.GetY(), omega.GetZ() - s * tilt)
    life.acting.z = 0.41 + 0.59 * struggle
    life.acting.w = Math.max(life.acting.w, 0.57 * strain + 0.18 * Math.max(0, sin(cycle)))
    for (const i of [0, 3, 6, 7, 9, 12, 13, 15]) {
      const limb = bodies[i],
        p = limb.GetPosition(),
        speed = limb.GetLinearVelocity()
      const head = i === 3,
        torso = i === 0 || head,
        foot = i === 9 || i === 15,
        knee = i === 7 || i === 13
      const side = i < 10 ? -1 : 1
      const kick = side * sin(cycle)
      const pullUp = 0.5 + 0.5 * cos(cycle * 0.82 + 0.6 * side)
      const reach = 0.5 + 0.5 * sin(cycle * 0.71 + side * 1.36)
      let dx, dy, dz
      if (torso) {
        dx = (head ? 0.039 : -0.051) * struggle * sin(cycle * 0.47)
        dy = head ? 0.226 : -0.242
        dz = head ? -0.036 + 0.041 * struggle * cos(cycle * 0.51) : 0.016
      } else if (knee || foot) {
        dx = side * ((foot ? 0.113 : 0.067) + 0.082 * struggle * pullUp)
        dy = foot ? -0.74 + 0.31 * struggle * (0.5 + 0.5 * kick) : -0.42 + 0.128 * Math.max(0, kick) * struggle
        dz = struggle * (foot ? 0.39 * kick - 0.03 : 0.16 + 0.12 * kick)
      } else {
        dx = side * (0.14 + struggle * (0.21 - 0.25 * reach))
        dy = -0.216 + struggle * (0.423 * reach + 0.086 * pullUp)
        dz = 0.092 + struggle * (0.123 + 0.12 * cos(cycle + side))
      }
      const pull = torso ? 251 : foot ? 118 : knee ? 75 : 165
      const damping = torso ? 22 : foot ? 8 : knee ? 7 : 9
      const assist = torso ? 0 : knee ? 3 : foot ? 7 : 13
      const force = (error: number, dv: number) =>
        clamp(pull * error - damping * dv, -48, 48) * step * parts[i].mass
      this.world.push(
        limb,
        force(anchor.GetX() + (c * dx + s * dz) * size - p.GetX(), speed.GetX() - v.GetX()),
        force(anchor.GetY() + dy * size + assist / pull - p.GetY(), speed.GetY() - v.GetY()),
        force(anchor.GetZ() + (c * dz - s * dx) * size - p.GetZ(), speed.GetZ() - v.GetZ()),
      )
    }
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
    for (const b of g.props.bodies)
      if (g.props.loose(b) && (b.x - x) ** 2 + (b.z - z) ** 2 < 1.92) props.push(b)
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
        if (prop.respawn) continue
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
        const m = prop.spec.mass
        const k = (1.38 * dot) / (Math.max(0.0001, d2) * (1 + m / a.rig.parts[i].mass))
        prop.vx += dx * k
        prop.vy += dy * k
        prop.vz += dz * k
        prop.spin += k * 0.24
        prop.kicked = 1.4
        g.props.breakOnImpact(prop, dot / Math.sqrt(d2))
        this.world.push(b, -dx * k * m, -dy * k * m, -dz * k * m)
        if (a.impact) return
      }
    }
  }
  private finishHit(a: Active, h: Hit) {
    const g = this.g,
      [x, y, z] = h.point,
      [vx, vy, vz] = h.velocity
    const incident = Math.max(0, -dot(h.velocity, h.normal))
    const speed = Math.hypot(vx, vy, vz)
    const power = Math.min(32, 0.42 * speed + 0.58 * incident)
    g.splat(a.n, x, z, vx, vz, power, y, h.normal)
    const spin = a.flight?.spin
    if (spin) g.throws.impacts.contacts.add('spray', h.point, Math.atan2(vx, vz))
    if (spin) g.reign.spellKills++
    else g.throws.splats++
    const charged = (a.flight?.charge ?? 0) >= 1
    g.demolition.hit({ x, z }, charged ? 2.36 : 0.39, charged ? 2.65 : 1.75)
    if (charged) g.throws.impacts.blast(x, y, z)
    if (Math.hypot(g.player.x - x, g.player.z - z) < 11) {
      const side = clamp(((x - g.player.x) * cos(g.yaw) - (z - g.player.z) * sin(g.yaw)) * 0.28, -1, 1)
      g.combat.impact((charged ? 0.86 : 0.58) * (0.54 + 0.46 * clamp(power / 16)), side)
    }
    g.reign.impact(x, z)
    const points = (h.surface ? 150 : 100) + (charged ? 75 : 0)
    g.points += points
    if (!spin)
      g.say((charged ? 'Kraftwurf!' : h.surface ? 'Volltreffer!' : 'Bodenklatscher!') + '  +' + points, 0.89)
    g.havoc.record(spin ? 'spell' : 'splat')
  }
  private pose(a: Active, dt: number) {
    const { n, rig } = a,
      g = this.g,
      held = a === this.pin
    if (held && n.life.breath <= 0 && !g.smoke && !g.havoc.crushing) {
      g.crowd.sound.call(n, 'struggle')
      n.life.breath = 2.84 + g.rng() * 1.7
    }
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
      n.life.trip = 0
      n.life.footing = 1.61
      n.life.wear.w = clamp(n.life.wear.w + 0.26)
      n.life.guard = n.sidestep * 0.72
      g.crowd.sound.call(n, 'winded')
      n.pose.set(n.step, 0, 0.61, 0)
      n.motion.set(0, 0, 0, g.clock)
    }
    if (a.flight && !a.impact && a.age < 0.14 && a.age >= 0.092 && !n.skin[129] && speed > 10) {
      const head = rig.bodies[3].GetPosition()
      g.crowd.hats.release(n, head.GetX(), head.GetY(), head.GetZ(), vel.GetX(), vel.GetZ())
    }
    if (a.flight && !a.impact && speed > 5.5) {
      const energy = a.flight.charge ?? 0
      const hue: P =
        a.flight.spin || a.flight.arrival
          ? [0.22, 0.91, 1]
          : a.flight.aimed
            ? [0.56, 1, 0.26]
            : g.leaf
              ? [0.32, 0.93, 0.53]
              : [1, 0.46, 0.095]
      const v: P = [vel.GetX(), vel.GetY(), vel.GetZ()]
      const right: P = [cos(g.yaw) * 0.082, 0, -sin(g.yaw) * 0.082]
      for (const side of [-1, 1]) {
        const end: P = [x + side * right[0], y + 0.1 * side, z + side * right[2]]
        const len = a.flight.spin ? 0.094 : 0.042 + 0.065 * energy
        const start: P = [
          end[0] - v[0] * len,
          end[1] - v[1] * len - 0.5 * gravity * len * len,
          end[2] - v[2] * len,
        ]
        g.fx.strip(
          start,
          end,
          [0, 0.01, 0],
          [0, 0.13, 0],
          0,
          1,
          hue,
          a.flight.spin ? 0.65 : 0.23 + 0.61 * energy,
          a.flight.spin ? 36 : 22,
          g.clock,
        )
      }
    }
    if (!a.stand) {
      n.x = x
      n.z = z
    } else a.stand += dt
    const stand = ease(a.stand / 0.56)
    if (a.stand) {
      n.life.acting.y = n.sidestep * sin(stand * Math.PI * 0.89)
      n.pose.set(n.step + 0.56 * stand, 0.26 * (1 - stand), 0.7, 1.05)
      n.motion.set(0, n.sidestep * (1 - stand) * 0.49, n.sidestep * 0.54, g.clock)
    }
    // The skin palette already accounts for the fallen pelvis. Keep the
    // animated soles on the pavement while blending from the physical pose.
    const bottom = y - 0.596 * n.size
    n.lift = Math.max(0, bottom)
    n.mesh.position.set(x + (n.x - x) * stand, a.stand ? n.lift * (1 - stand) : bottom, z + (n.z - z) * stand)
    if (!a.stand) {
      n.pose.set(g.clock * 6 + n.id, 0.38, 1, 0)
      n.motion.set(0, 0, 0, g.clock)
    }
    palette(n, rig.bodies, rig.parts, (1 - stand) * ease(a.blend / 0.068))
    if (z <= bounds.z1 + 0.68) g.fx.shadow(x, z, n.size * 1.19, n.lift)
    if (stand >= 1) {
      this.stop(n)
      n.mode = 'free'
      n.lift = n.magnet = n.stun = n.pause = n.delay = n.bump = 0
      n.angle = n.stride = n.mesh.rotation.y
      n.vx = n.vz = 0
      n.fear = 2.2
      n.life.trip = 0.093
      n.startle = 0.24
      n.escape = 0.41
      n.mesh.position.set(n.x, 0, n.z)
    }
  }
  private steerThrow(a: Active, now: number) {
    const f = a.flight!
    const remaining = f.arrival! - now
    if (remaining <= 0) {
      f.arrival = undefined
      return
    }
    // Correct chest drift due to tumbling. Give every limb the same
    // change in velocity, leaving all relative velocities and joints intact.
    if (remaining > 0.055 && Math.round(a.age / step) % 4) return
    const chest = a.rig.bodies[2],
      pos = chest.GetPosition(),
      v = chest.GetLinearVelocity()
    const aim = course(pos.GetX(), pos.GetY(), pos.GetZ(), f.arrival!, remaining)
    const dx = aim.vx - v.GetX(),
      dy = aim.vy - v.GetY(),
      dz = aim.vz - v.GetZ()
    const k = Math.min(1, (step * 4) / remaining + 0.14, 2.1 / Math.max(0.001, Math.hypot(dx, dy, dz)))
    for (const body of a.rig.bodies) {
      const u = body.GetLinearVelocity()
      this.world.launch(body, u.GetX() + k * dx, u.GetY() + k * dy, u.GetZ() + k * dz)
    }
  }
  update(dt: number, hand: P) {
    if (!this.active.size && !this.world.moving) {
      this.debt = 0
      return
    }
    const g = this.g
    this.debt += dt
    const count = Math.floor(this.debt / step)
    if (count && this.active.size) this.world.movePlayer(g.player, count * step)
    if (count && this.pin && !g.smoke) this.world.moveHook(this.pin.rig, hand, count * step)
    for (let i = 0; i < count; i++) {
      this.debt -= step
      if (this.pin && !g.smoke) this.steadyGrip(this.pin)
      this.world.step(step)
      for (const a of this.active.values()) {
        a.age += step
        a.blend += step
        // The chest moves less than the catch volume per substep even
        // at full charge. Ordinary unassisted throws count too.
        if (a.flight && !a.impact && !a.basket && g.world.christmas.enabled) {
          if (a.flight.arrival) this.steerThrow(a, g.clock - this.debt)
          const chest = a.rig.bodies[2].GetPosition()
          if (chest.GetZ() > bounds.z1 + 0.97 && chest.GetY() < -0.115) {
            const sx = chest.GetX(),
              sz = chest.GetZ()
            this.stop(a.n)
            a.n.mode = 'splashed'
            a.n.respawn = 3.5
            a.n.dissolve.w = 0
            a.n.mesh.setEnabled(false)
            g.crowd.sound.hush(a.n)
            g.throws.impacts.contacts.add('spray', [sx, -0.14, sz], g.yaw)
            g.sound.play('wave', 0.36, 1.34)
            continue
          }
          if (!a.flight.spin && chest.GetY() > 1.32 && chest.GetZ() > bounds.z1 + 6) {
            const dir = g.world.christmas.flight.hit(
              g,
              g.clock - this.debt,
              chest.GetX(),
              chest.GetY(),
              chest.GetZ(),
            )
            if (dir) {
              a.flight.arrival = undefined
              for (const body of a.rig.bodies) {
                this.world.launch(body, dir * 2.92, 5.96, -12.85)
                this.world.spin(body, -6.8, dir * 3.7, dir * 1.1)
              }
            }
          }
        }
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
