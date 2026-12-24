import type Jolt from 'jolt-physics'
import type { Guest } from './gameplayCrowd'
import { type P, clamp, sin, cos } from './geo'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'

// Centres and pivots are in the same bind space as guestUniform and guestFace.
// Half extents describe a rounded box, or radius and full half-height of a capsule.
export type Part = {
  centre: P
  half: P
  mass: number
  parent: number
  pivot: P
  limits: [number, number] | [number, number, number]
  box?: boolean
}
export function anatomy(shoulder: number) {
  const parts: Part[] = [
    {
      centre: [0, 0.596, 0],
      half: [0.104, 0.073, 0.079],
      mass: 1.55,
      parent: -1,
      pivot: [0, 0, 0],
      limits: [0, 0],
      box: true,
    },
    {
      centre: [0, 0.702, 0],
      half: [0.089, 0.065, 0.069],
      mass: 1.18,
      parent: 0,
      pivot: [0, 0.651, 0],
      limits: [24, 18, 19],
      box: true,
    },
    {
      centre: [0, 0.846, -0.004],
      half: [0.124, 0.106, 0.08],
      mass: 2.55,
      parent: 1,
      pivot: [0, 0.756, 0],
      limits: [25, 21, 24],
      box: true,
    },
    {
      centre: [0, 1.08, 0.007],
      half: [0.092, 0.123, 0.092],
      mass: 0.99,
      parent: 2,
      pivot: [0, 0.956, 0],
      limits: [44, 34, 61],
    },
  ]
  for (const side of [-1, 1]) {
    const x = shoulder * side,
      w = x + 0.018 * side,
      h = 0.056 * side,
      i = parts.length
    parts.push(
      {
        centre: [x + 0.008 * side, 0.811, -0.007],
        half: [0.036, 0.109, 0.036],
        mass: 0.43,
        parent: 2,
        pivot: [x, 0.9, -0.004],
        limits: [98, 83, 59],
      },
      {
        centre: [w, 0.626, -0.004],
        half: [0.028, 0.105, 0.028],
        mass: 0.29,
        parent: i,
        pivot: [x + 0.016 * side, 0.717, -0.01],
        limits: [-143, 2],
      },
      {
        centre: [w, 0.484, 0.009],
        half: [0.028, 0.061, 0.027],
        mass: 0.132,
        parent: i + 1,
        pivot: [w, 0.535, 0.004],
        limits: [47, 23, 36],
      },
      {
        centre: [h, 0.451, 0],
        half: [0.049, 0.151, 0.049],
        mass: 1.37,
        parent: 0,
        pivot: [h, 0.585, 0],
        limits: [72, 39, 34],
      },
      {
        centre: [h, 0.187, 0],
        half: [0.036, 0.145, 0.036],
        mass: 0.69,
        parent: i + 3,
        pivot: [h, 0.317, 0],
        limits: [-2, 142],
      },
      {
        centre: [h, 0.044, 0.032],
        half: [0.041, 0.042, 0.084],
        mass: 0.246,
        parent: i + 4,
        pivot: [h, 0.058, 0],
        limits: [36, 18, 15],
        box: true,
      },
    )
  }
  return parts
}
export function shape(J: typeof Jolt, temp: Jolt.Vec3, part: Part, scale: number) {
  const [x, y, z] = part.half
  if (!part.box) return new J.CapsuleShape((y - x) * scale, x * scale)
  temp.Set(x * scale, y * scale, z * scale)
  return new J.BoxShape(temp, 0.017 * scale)
}

const rad = Math.PI / 180
export function joint(J: typeof Jolt, parts: Part[], i: number, scale: number) {
  const part = parts[i],
    parent = parts[part.parent]
  const [a, b, c] = part.limits
  const anchor = (p: Jolt.RVec3, centre: P) =>
    p.Set(
      (part.pivot[0] - centre[0]) * scale,
      (part.pivot[1] - centre[1]) * scale,
      (part.pivot[2] - centre[2]) * scale,
    )
  if (c === undefined) {
    const j = new J.HingeConstraintSettings()
    j.mSpace = J.EConstraintSpace_LocalToBodyCOM
    anchor(j.mPoint1, parent.centre)
    anchor(j.mPoint2, part.centre)
    j.mHingeAxis1.Set(1, 0, 0)
    j.mHingeAxis2.Set(1, 0, 0)
    j.mNormalAxis1.Set(0, 1, 0)
    j.mNormalAxis2.Set(0, 1, 0)
    j.mLimitsMin = a * rad
    j.mLimitsMax = b * rad
    j.mMaxFrictionTorque = part.mass * 0.064
    return j
  }
  const j = new J.SwingTwistConstraintSettings()
  j.mSpace = J.EConstraintSpace_LocalToBodyCOM
  anchor(j.mPosition1, parent.centre)
  anchor(j.mPosition2, part.centre)
  j.mTwistAxis1.Set(0, 1, 0)
  j.mTwistAxis2.Set(0, 1, 0)
  j.mPlaneAxis1.Set(1, 0, 0)
  j.mPlaneAxis2.Set(1, 0, 0)
  j.mNormalHalfConeAngle = a * rad
  j.mPlaneHalfConeAngle = b * rad
  j.mTwistMinAngle = -c * rad
  j.mTwistMaxAngle = c * rad
  j.mMaxFrictionTorque = part.mass * (i < 4 ? 0.134 : 0.042)
  return j
}

// Seed the solver with the current running pose. Construct the chain from the
// pelvis outward to make both local anchors coincide on the very first step.
export function startPose(n: Guest, parts: Part[]) {
  const q = Quaternion.RotationYawPitchRoll
  const yaw = n.mesh.rotation.y
  const { x: guard, y: trip } = n.life.acting
  const forward = 0.16 * n.pose.y + 0.46 * Math.abs(trip)
  const bank = -0.21 * n.motion.y + 0.24 * trip
  const rot = [
    q(yaw, 0, 0),
    q(yaw, forward * 0.48, bank * 0.55),
    q(yaw, forward, bank),
    q(yaw + n.glance * 0.78, forward * 0.61 - 0.11 * guard, bank * 0.85),
  ]
  for (const s of [-1, 1]) {
    const leg = (s < 0 ? n.feet.left : n.feet.right).angles
    const shield = Math.max(0, s * guard)
    const arm = 0.18 + s * 0.55 * cos(n.pose.x + 0.5) * n.pose.y - 1.08 * shield - 0.59 * Math.abs(trip)
    const roll = (0.16 + 0.65 * Math.abs(trip) + 0.3 * shield) * s
    const bend = Math.min(2.12, 0.24 + n.feet.body.z * 0.91 + shield * 0.91)
    const thigh = clamp(leg.x, -1.1, 0.71)
    const knee = clamp(leg.y, thigh, thigh + 2.35)
    rot.push(
      q(yaw, arm, roll),
      q(yaw, arm, roll).multiply(q(0, -bend, 0)),
      q(yaw, arm, roll).multiply(q(0, -bend, 0)),
      q(yaw, thigh, 0),
      q(yaw, knee, 0),
      q(yaw, clamp(leg.z, knee - 0.55, knee + 0.55), 0),
    )
  }
  const root = new Vector3(n.x, n.mesh.position.y + (0.596 + n.feet.body.x) * n.size, n.z)
  const pos = [root]
  const offset = (a: P, b: P, r: Quaternion) =>
    new Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).scaleInPlace(n.size).applyRotationQuaternionInPlace(r)
  for (let i = 1; i < parts.length; i++) {
    const { parent, pivot, centre } = parts[i]
    pos.push(
      pos[parent]
        .add(offset(pivot, parts[parent].centre, rot[parent]))
        .addInPlace(offset(centre, pivot, rot[i])),
    )
  }
  return { pos, rot }
}

// Dual quaternions give elbows and shoulders a smooth bend without shrinking
// the joint. The same palette is read by the beauty and shadow materials.
export function palette(n: Guest, bodies: Jolt.Body[], parts: Part[], weight: number) {
  const rows = n.skin,
    origin = n.mesh.position,
    h = -n.mesh.rotation.y * 0.5
  const s = sin(h),
    c = cos(h),
    u = 2 * s * c,
    v = 1 - 2 * s * s
  for (let i = 0; i < bodies.length; i++) {
    const q = bodies[i].GetRotation()
    const x = c * q.GetX() + s * q.GetZ(),
      y = c * q.GetY() + s * q.GetW(),
      z = c * q.GetZ() - s * q.GetX(),
      w = c * q.GetW() - s * q.GetY()
    const [a, b, d] = parts[i].centre
    const k = 2 * (y * d - z * b),
      l = 2 * (z * a - x * d),
      m = 2 * (x * b - y * a)
    const p = bodies[i].GetPosition()
    const dx = (p.GetX() - origin.x) / n.size,
      dz = (p.GetZ() - origin.z) / n.size
    const tx = dx * v + dz * u - (a + w * k + y * m - z * l)
    const ty = (p.GetY() - origin.y) / n.size - (b + w * l + z * k - x * m)
    const tz = dz * v - dx * u - (d + w * m + x * l - y * k)
    const o = i * 8
    rows[o] = x
    rows[o + 1] = y
    rows[o + 2] = z
    rows[o + 3] = w
    rows[o + 4] = 0.5 * (tx * w + ty * z - tz * y)
    rows[o + 5] = 0.5 * (ty * w + tz * x - tx * z)
    rows[o + 6] = 0.5 * (tz * w + tx * y - ty * x)
    rows[o + 7] = -0.5 * (tx * x + ty * y + tz * z)
  }
  rows[128] = weight
}
