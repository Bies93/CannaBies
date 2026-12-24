import type Jolt from 'jolt-physics'
import type { Guest } from './gameplayCrowd'
import type { PieceRole } from './cityModel'
import type { Game } from './game'
import { bounds, pierEdge } from './layout'
import { bowlAxis, bowlLip, glassRadius } from './cityBong'
import { gravity } from './gameplayMotion'
import { anatomy, joint, shape, startPose } from './ragRig'
import { type P } from './geo'

export type Skeleton = { parts: ReturnType<typeof anatomy>; bodies: Jolt.Body[]; joints: Jolt.Constraint[] }
const STATIC = 0,
  PERSON = 1,
  ANCHOR = 2,
  PLAYER = 3,
  RUBBLE = 4,
  LAYERS = 5
export class RagWorld {
  private simulation: Jolt.JoltInterface
  private system: Jolt.PhysicsSystem
  private api: Jolt.BodyInterface
  private filter: Jolt.GroupFilterTable
  private listener: Jolt.ContactListenerJS
  private cache = new Map<number, Skeleton>()
  private vec: Jolt.Vec3
  private at: Jolt.RVec3
  private rot: Jolt.Quat
  private hook: Jolt.Body
  private hookVelocity: P = [0, 0, 0]
  private player: Jolt.Body
  private playerAdded = false
  private tether?: Jolt.Constraint
  private fixtures: Jolt.Body[] = []
  private byWall = new Map<import('./physics').Obstacle, Jolt.Body>()
  private debris = new Set<Jolt.Body>()
  get moving() {
    return this.debris.size > 0
  }
  onSurface = (_guest: number, _tag: number, _point: P, _normal: P, _velocity: P, _part: number) => {}
  isProjectile = (_guest: number) => false
  constructor(
    private J: typeof Jolt,
    g: Game,
  ) {
    const settings = new J.JoltSettings()
    settings.mMaxWorkerThreads = 0
    settings.mMaxBodies = 2048
    settings.mMaxBodyPairs = 8192
    settings.mMaxContactConstraints = 4096
    const pairs = new J.ObjectLayerPairFilterTable(LAYERS)
    pairs.EnableCollision(STATIC, RUBBLE)
    pairs.EnableCollision(RUBBLE, RUBBLE)
    pairs.EnableCollision(PERSON, RUBBLE)
    pairs.EnableCollision(PLAYER, RUBBLE)
    pairs.EnableCollision(STATIC, PERSON)
    pairs.EnableCollision(PERSON, PERSON)
    pairs.EnableCollision(PLAYER, PERSON)
    const broad = new J.BroadPhaseLayerInterfaceTable(LAYERS, 2)
    for (let i = 0; i < LAYERS; i++) {
      const layer = new J.BroadPhaseLayer(i === STATIC ? 0 : 1)
      broad.MapObjectToBroadPhaseLayer(i, layer)
      J.destroy(layer)
    }
    settings.mObjectLayerPairFilter = pairs
    settings.mBroadPhaseLayerInterface = broad
    settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(broad, 2, pairs, LAYERS)
    this.simulation = new J.JoltInterface(settings)
    J.destroy(settings)
    this.system = this.simulation.GetPhysicsSystem()
    this.api = this.system.GetBodyInterface()
    this.vec = new J.Vec3(0, -gravity, 0)
    this.at = new J.RVec3(0, 0, 0)
    this.rot = new J.Quat(0, 0, 0, 1)
    this.system.SetGravity(this.vec)
    const config = this.system.GetPhysicsSettings()
    config.mNumVelocitySteps = 12
    config.mNumPositionSteps = 4
    config.mPenetrationSlop = 0.0016
    config.mMinVelocityForRestitution = 0.65
    this.system.SetPhysicsSettings(config)
    this.filter = new J.GroupFilterTable(16)
    this.filter.AddRef()
    const base = anatomy(0.15)
    for (let i = 1; i < 16; i++) this.filter.DisableCollision(i, base[i].parent)
    for (const i of [4, 10]) {
      this.filter.DisableCollision(i, 1)
      this.filter.DisableCollision(i, 3)
      this.filter.DisableCollision(i + 3, 1)
    }
    this.filter.DisableCollision(7, 13)
    // 0 = solid scenery, 1 = pavement, 2 = bowl lip, 3 = player. Contact
    // callbacks run under the physics lock, so only copy the first hit here.
    this.listener = new J.ContactListenerJS()
    // The promenade still blocks people and props. Only airborne guests
    // can clear the real rail and continue over the sea in winter.
    let upperWall = 0
    this.listener.OnContactValidate = (a, b) => {
      if ((a === upperWall || b === upperWall) && g.world.christmas.enabled) {
        const body = J.wrapPointer(a === upperWall ? b : a, J.Body)
        const guest = Math.floor(body.GetUserData() / 16) - 1
        if (guest >= 0 && this.isProjectile(guest)) return J.ValidateResult_RejectAllContactsForThisBodyPair
      }
      return J.ValidateResult_AcceptAllContactsForThisBodyPair
    }
    this.listener.OnContactRemoved = () => {}
    const contact = (a: number, b: number, m: number, persistent: boolean) => {
      const first = J.wrapPointer(a, J.Body),
        second = J.wrapPointer(b, J.Body)
      const reversed = first.GetUserData() >= 16
      const part = reversed ? first : second,
        other = reversed ? second : first
      const tag = other.GetUserData(),
        id = Math.floor(part.GetUserData() / 16) - 1
      if (id < 0 || tag >= 3 || ((persistent || tag !== 1) && !this.isProjectile(id))) return
      const manifold = J.wrapPointer(m, J.ContactManifold)
      const p = reversed ? manifold.GetWorldSpaceContactPointOn2(0) : manifold.GetWorldSpaceContactPointOn1(0)
      const n = manifold.mWorldSpaceNormal,
        sign = reversed ? -1 : 1,
        v = part.GetLinearVelocity()
      // Contact velocity includes the sweep of a rotating foot/hand.
      const centre = part.GetPosition(),
        w = part.GetAngularVelocity()
      const dx = p.GetX() - centre.GetX(),
        dy = p.GetY() - centre.GetY(),
        dz = p.GetZ() - centre.GetZ()
      this.onSurface(
        id,
        tag,
        [p.GetX(), p.GetY(), p.GetZ()],
        [sign * n.GetX(), sign * n.GetY(), sign * n.GetZ()],
        [
          v.GetX() + w.GetY() * dz - w.GetZ() * dy,
          v.GetY() + w.GetZ() * dx - w.GetX() * dz,
          v.GetZ() + w.GetX() * dy - w.GetY() * dx,
        ],
        part.GetUserData() % 16,
      )
    }
    this.listener.OnContactAdded = (a, b, m) => contact(a, b, m, false)
    this.listener.OnContactPersisted = (a, b, m) => contact(a, b, m, true)
    this.system.SetContactListener(this.listener)
    const midZ = (bounds.z0 + bounds.z1) * 0.5
    const halfDepth = (bounds.z1 - bounds.z0) * 0.5 + 1,
      halfWidth = bounds.x + 1
    this.fixture(0, -0.25, midZ, halfWidth, 0.25, halfDepth, 0, 1)
    for (const sign of [-1, 1]) this.fixture(sign * (bounds.x + 0.2), 9, midZ, 0.2, 10, halfDepth)
    this.fixture(0, 9, bounds.z0 - 0.2, halfWidth, 10, 0.2)
    this.fixture(0, 0.45, pierEdge, halfWidth, 0.45, 0.055)
    upperWall = J.getPointer(this.fixture(0, 9.95, bounds.z1 + 0.2, halfWidth, 9.05, 0.2))
    for (const o of g.town.objects)
      if (o.h > 0 && o.kind !== 'bong')
        this.byWall.set(o, this.fixture(o.x, o.h / 2, o.z, o.w, o.h / 2, o.d, o.r))
    // The pathfinding obstacle spans the entire pedestal. Thrown limbs
    // should strike the actual bulb, narrow neck, lip or the angled bowl.
    this.fixture(0, 0.32, 3, 0, 0.32, 0, 1.76)
    const bulb = this.makeBody(new J.SphereShape(glassRadius), 0, 1.54, 3, STATIC)
    this.api.AddBody(bulb.GetID(), J.EActivation_DontActivate)
    this.fixtures.push(bulb)
    this.fixture(0, 3.55, 3, 0, 1.125, 0, 0.511)
    this.fixture(0, 4.728, 3, 0, 0.095, 0, 0.605)
    this.installBowlAndRoofs(g)
    this.hook = this.makeBody(new J.SphereShape(0.022), 0, 0, 0, ANCHOR)
    this.player = this.makeBody(new J.CapsuleShape(0.67, 0.258), 0, 0, 0, PLAYER, 3)
    g.scene.onDisposeObservable.add(() => this.dispose())
  }
  private installBowlAndRoofs(g: Game) {
    for (const o of g.town.roofs) {
      const half = o.top ? (o.top - o.h) * 0.5 : 0.055
      this.byWall.set(o, this.fixture(o.x, o.h + half, o.z, o.w, half, o.d, o.r))
    }
    const [x, y, z] = bowlLip,
      [u, v, w] = bowlAxis
    // Rotating local Y onto the current stem preserves the inclined rim.
    const d = Math.sqrt(2 * (1 + v))
    this.rot.Set(w / d, 0, -u / d, d * 0.5)
    for (const [offset, half, radius] of [
      [0.035, 0.083, 0.466],
      [0.172, 0.092, 0.323],
      [0.548, 0.323, 0.162],
    ]) {
      const shape = new this.J.CylinderShape(half, radius, 0.022)
      const b = this.makeBody(
        shape,
        x - u * offset,
        y - v * offset,
        z - w * offset,
        STATIC,
        offset === 0.035 ? 2 : 0,
        0,
        this.rot,
      )
      this.api.AddBody(b.GetID(), this.J.EActivation_DontActivate)
      this.fixtures.push(b)
    }
    this.system.OptimizeBroadPhase()
  }
  private fixture(x: number, y: number, z: number, w: number, h: number, d: number, r = 0, tag = 0) {
    this.vec.Set(Math.max(0.009, w), Math.max(0.009, h), Math.max(0.009, d))
    const s =
      r > 0
        ? new this.J.CylinderShape(h, r, Math.min(0.004, r * 0.2, h * 0.2))
        : new this.J.BoxShape(this.vec, 0.004)
    const body = this.makeBody(s, x, y, z, STATIC, tag)
    this.api.AddBody(body.GetID(), this.J.EActivation_DontActivate)
    this.fixtures.push(body)
    return body
  }
  wall(walls: import('./physics').Obstacle[], solid: boolean) {
    for (const o of walls) {
      if (solid && !this.byWall.has(o) && o.kind === 'pot') {
        this.byWall.set(o, this.fixture(o.x, o.h / 2, o.z, o.w, o.h / 2, o.d, o.r))
        continue
      }
      const id = this.byWall.get(o)?.GetID()
      if (!id || this.api.IsAdded(id) === solid) continue
      if (solid) this.api.AddBody(id, this.J.EActivation_DontActivate)
      else this.api.RemoveBody(id)
    }
  }
  shard(pivot: P, half: P, velocity: P, spin: P, mass: number, role?: PieceRole) {
    const wheel = role === 'tyre',
      snow = role === 'snow' || role === 'head'
    this.vec.Set(...half)
    const shape = wheel
      ? new this.J.CylinderShape(half[0], half[1], 0.024)
      : role === 'hat'
        ? new this.J.CylinderShape(half[1], 0.315, 0.013)
        : snow || role === 'fruit'
          ? new this.J.SphereShape(half[0])
          : new this.J.BoxShape(this.vec, 0.012)
    if (wheel) this.rot.Set(0, 0, Math.SQRT1_2, Math.SQRT1_2)
    const b = this.makeBody(shape, ...pivot, RUBBLE, 0, mass, wheel ? this.rot : undefined)
    b.SetFriction(wheel ? 1.06 : snow ? 0.49 : role === 'fruit' ? 0.36 : mass > 10 ? 0.84 : 0.66)
    b.SetRestitution(
      wheel ? 0.48 : snow ? 0.08 : role === 'fruit' ? 0.38 : role === 'canopy' ? 0.07 : mass > 10 ? 0.12 : 0.26,
    )
    b.GetMotionProperties().SetAngularDamping(wheel ? 0.29 : snow ? 1.52 : role === 'canopy' ? 1.69 : 0.83)
    this.api.AddBody(b.GetID(), this.J.EActivation_Activate)
    this.speed(b, ...velocity)
    this.spin(b, ...spin)
    this.debris.add(b)
    return b
  }
  retire(b: Jolt.Body) {
    if (!this.debris.delete(b)) return
    this.api.RemoveBody(b.GetID())
    this.api.DestroyBody(b.GetID())
  }
  private makeBody(
    s: Jolt.Shape,
    x: number,
    y: number,
    z: number,
    layer: number,
    tag = 0,
    mass = 0,
    rotation?: Jolt.Quat,
  ) {
    const J = this.J
    this.at.Set(x, y, z)
    if (!rotation) this.rot.Set(0, 0, 0, 1)
    const mode =
      layer === PERSON || layer === RUBBLE
        ? J.EMotionType_Dynamic
        : layer === STATIC
          ? J.EMotionType_Static
          : J.EMotionType_Kinematic
    const cfg = new J.BodyCreationSettings(s, this.at, rotation ?? this.rot, mode, layer)
    cfg.mUserData = tag
    cfg.mFriction = 0.72
    cfg.mRestitution = layer === PERSON ? 0.16 : 0.06
    if (layer === PERSON) {
      cfg.mCollisionGroup.SetGroupFilter(this.filter)
      cfg.mCollisionGroup.SetGroupID(Math.floor(tag / 16))
      cfg.mCollisionGroup.SetSubGroupID(tag % 16)
      cfg.mMotionQuality = J.EMotionQuality_LinearCast
      cfg.mLinearDamping = 0.07
      cfg.mAngularDamping = 0.91
      cfg.mMaxAngularVelocity = 38
      cfg.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia
      cfg.mMassPropertiesOverride.mMass = mass
    }
    if (layer === RUBBLE) {
      if (mass <= 1.5) cfg.mMotionQuality = J.EMotionQuality_LinearCast
      cfg.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia
      cfg.mMassPropertiesOverride.mMass = mass
    }
    const body = this.api.CreateBody(cfg)
    J.destroy(cfg)
    return body
  }
  private create(n: Guest) {
    const J = this.J,
      parts = anatomy(n.rig.w)
    const bodies = parts.map((p, i) =>
      this.makeBody(shape(J, this.vec, p, n.size), 0, 0, 0, PERSON, (n.id + 1) * 16 + i, p.mass),
    )
    const joints = parts.slice(1).map((part, k) => {
      const c = joint(J, parts, k + 1, n.size)
      const j = c.Create(bodies[part.parent], bodies[k + 1])
      j.AddRef()
      J.destroy(c)
      return j
    })
    const rig = { bodies, parts, joints }
    this.cache.set(n.id, rig)
    return rig
  }
  // Reserve the inactive rigs in batches at boot. No sleeping joints or
  // collision pairs enter the physics system until an actual knockdown.
  prepare(guests: Guest[]) {
    for (const n of guests) if (!this.cache.has(n.id)) this.create(n)
  }
  wake(n: Guest) {
    const rig = this.cache.get(n.id) ?? this.create(n)
    const { pos, rot } = startPose(n, rig.parts)
    for (let i = 0; i < rig.bodies.length; i++) {
      const body = rig.bodies[i],
        p = pos[i],
        q = rot[i]
      this.at.Set(p.x, p.y, p.z)
      this.rot.Set(q.x, q.y, q.z, q.w)
      this.api.SetPositionAndRotation(body.GetID(), this.at, this.rot, this.J.EActivation_DontActivate)
      this.speed(body, n.vx, 0, n.vz)
      this.spin(body, 0, 0, 0)
      this.api.AddBody(body.GetID(), this.J.EActivation_Activate)
    }
    for (const c of rig.joints) {
      c.ResetWarmStart()
      this.system.AddConstraint(c)
    }
    return rig
  }
  sleep(rig: Skeleton) {
    for (const c of rig.joints) this.system.RemoveConstraint(c)
    for (const b of rig.bodies) this.api.RemoveBody(b.GetID())
  }
  attach(rig: Skeleton) {
    this.detach()
    const J = this.J,
      chest = rig.bodies[2],
      p = chest.GetPosition()
    this.at.Set(p.GetX(), p.GetY(), p.GetZ())
    this.rot.Set(0, 0, 0, 1)
    this.api.SetPositionAndRotation(this.hook.GetID(), this.at, this.rot, J.EActivation_DontActivate)
    this.api.AddBody(this.hook.GetID(), J.EActivation_Activate)
    const set = new J.PointConstraintSettings()
    set.mSpace = J.EConstraintSpace_LocalToBodyCOM
    set.mPoint1.Set(0, 0, 0)
    set.mPoint2.Set(0, 0.034, -0.012)
    this.hookVelocity.fill(0)
    this.tether = set.Create(this.hook, chest)
    this.system.AddConstraint(this.tether)
    J.destroy(set)
  }
  // The hero is controlled by the platforming controller. Its swept capsule
  // lets the knees and feet displace a fallen guest during a dash or a jump.
  movePlayer(p: Game['player'], dt: number) {
    const id = this.player.GetID()
    this.at.Set(p.x, p.y + 0.93, p.z)
    this.rot.Set(0, 0, 0, 1)
    if (!this.playerAdded) {
      this.api.SetPositionAndRotation(id, this.at, this.rot, this.J.EActivation_DontActivate)
      this.speed(this.player, 0, 0, 0)
      this.api.AddBody(id, this.J.EActivation_Activate)
      this.playerAdded = true
    } else this.api.MoveKinematic(id, this.at, this.rot, dt)
  }
  idle() {
    if (this.playerAdded) this.api.RemoveBody(this.player.GetID())
    this.playerAdded = false
  }
  // Shift every joint by exactly the same offset between simulation steps.
  redirect(rig: Skeleton, { from, speed }: import('./pierTricks').Rebound) {
    const centre = rig.bodies[0].GetPosition()
    const dx = from[0] - centre.GetX(),
      dy = from[1] - centre.GetY(),
      dz = from[2] - centre.GetZ()
    for (const body of rig.bodies) {
      const p = body.GetPosition()
      this.at.Set(p.GetX() + dx, p.GetY() + dy, p.GetZ() + dz)
      this.api.SetPositionAndRotation(body.GetID(), this.at, body.GetRotation(), this.J.EActivation_Activate)
      this.launch(body, ...speed)
      this.spin(body, 3.8, 1.3, 1.6)
    }
  }
  launch(body: Jolt.Body, x: number, y: number, z: number) {
    this.vec.Set(x, y, z)
    this.api.SetLinearVelocity(body.GetID(), this.vec)
  }
  moveHook(rig: Skeleton, goal: P, dt: number) {
    if (!this.tether) return
    const cur = this.hook.GetPosition()
    const x = cur.GetX(),
      y = cur.GetY(),
      z = cur.GetZ()
    const a = goal[0] - x,
      b = goal[1] - y,
      c = goal[2] - z
    const t = Math.min(1, (dt * 22) / Math.max(0.001, Math.hypot(a, b, c)))
    // Distribute the change of momentum along the captured body. A single
    // impulse at the collar would turn a long pull into a forward flip.
    const v = this.hookVelocity
    const dx = (a * t) / dt - v[0],
      dy = (b * t) / dt - v[1],
      dz = (c * t) / dt - v[2]
    v[0] = (a * t) / dt
    v[1] = (b * t) / dt
    v[2] = (c * t) / dt
    const limit = Math.min(1, (dt * 175) / Math.max(0.001, Math.hypot(dx, dy, dz)))
    for (let i = 0; i < rig.bodies.length; i++) {
      const weight = i < 4 ? 0.985 : i % 6 === 3 || i % 6 === 0 ? 0.65 : 0.875
      const impulse = rig.parts[i].mass * weight * limit
      this.push(rig.bodies[i], dx * impulse, dy * impulse, dz * impulse)
    }
    this.at.Set(x + t * a, y + t * b, z + t * c)
    this.rot.Set(0, 0, 0, 1)
    this.api.MoveKinematic(this.hook.GetID(), this.at, this.rot, dt)
  }
  detach() {
    if (!this.tether) return
    this.system.RemoveConstraint(this.tether)
    this.api.RemoveBody(this.hook.GetID())
    this.tether = undefined
  }
  speed(body: Jolt.Body, x: number, y: number, z: number) {
    this.vec.Set(x, y, z)
    body.SetLinearVelocityClamped(this.vec)
  }
  spin(body: Jolt.Body, x: number, y: number, z: number) {
    this.vec.Set(x, y, z)
    body.SetAngularVelocityClamped(this.vec)
  }
  push(body: Jolt.Body, x: number, y: number, z: number) {
    this.vec.Set(x, y, z)
    this.api.AddImpulse(body.GetID(), this.vec)
  }
  step(dt: number) {
    this.simulation.Step(dt, 1)
  }
  private dispose() {
    this.detach()
    const J = this.J
    for (const rig of this.cache.values()) {
      if (this.api.IsAdded(rig.bodies[0].GetID())) this.sleep(rig)
      for (const j of rig.joints) j.Release()
      for (const b of rig.bodies) this.api.DestroyBody(b.GetID())
    }
    for (const b of this.debris) this.retire(b)
    for (const b of this.fixtures) {
      if (this.api.IsAdded(b.GetID())) this.api.RemoveBody(b.GetID())
      this.api.DestroyBody(b.GetID())
    }
    this.idle()
    this.api.DestroyBody(this.player.GetID())
    this.api.DestroyBody(this.hook.GetID())
    this.filter.Release()
    J.destroy(this.simulation)
    J.destroy(this.listener)
    J.destroy(this.vec)
    J.destroy(this.at)
    J.destroy(this.rot)
  }
}
