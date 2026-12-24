import { Vector4 } from '@babylonjs/core/Maths/math.vector.js'

// In the neutral mesh the ankle is at y=.058. Coordinates are in the guest's
// local units, before the character's individual scale is applied.
const { cos, sin, PI, min, max, hypot, sqrt, acos, atan2 } = Math
const tau = 2 * PI,
  ankle = 0.058
const sat = (u: number) => max(0, min(1, u))
function smooth(a: number, b: number, x: number) {
  const t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const cadence = (speed: number) => min(5.05, 1.46 + sqrt(max(0, speed)) * 1.17)

function cubic(t: number, a: number, b: number, c: number, d: number) {
  const s = 1 - t
  return a * s * s * s + 3 * b * s * s * t + 3 * c * s * t * t + d * t * t * t
}

// Bottom outline of the outsole. Rolling over these points keeps a planted
// shoe on the ground through heel strike, mid-stance and toe-off.
function elevation(pitch: number) {
  const c = cos(pitch),
    s = sin(pitch)
  return max(0.057 * c + (s > 0 ? 0.096 : -0.038) * s, 0.055 * c + (s > 0 ? 0.108 : -0.044) * s)
}
function pivot(pitch: number) {
  return (pitch > 0 ? 0.108 : -0.044) * (1 - cos(pitch)) + 0.055 * sin(pitch)
}
class Leg {
  // Upper leg, lower leg and shoe rotation plus sole clearance.
  angles = new Vector4()
  forward = 0
  height = 0
  sole = 0
  pitch = 0
  contact = false
  target(
    phase: number,
    stroke: number,
    support: number,
    move: number,
    jog: number,
    effort: number,
    hop: number,
  ) {
    const push = 0.407 + 0.187 * jog + 0.062 * effort,
      land = -0.21 + 0.075 * jog + 0.047 * effort
    let x = 0,
      y = 0,
      pitch = 0
    this.contact = phase <= support
    if (this.contact) {
      const u = phase / support
      pitch = push * smooth(0.565, 1, u) + land * (1 - smooth(0, 0.307, u))
      x = stroke * (1 - 2 * u) + pivot(pitch)
      y = elevation(pitch)
    } else {
      // Cubic flight arcs. The end tangents compensate the forward speed
      // of the body before the next contact with the pavement.
      const q = (phase - support) / (1 - support)
      const toe = -stroke + pivot(push),
        strike = stroke + pivot(land)
      const vy = elevation(push),
        sy = elevation(land)
      const tangent = (2 * stroke * (1 - support)) / support
      const rear = -stroke - 0.043 - 0.079 * jog - 0.022 * effort,
        peak = 0.128 + 0.195 * jog + 0.029 * effort
      const fold = 0.482 + 0.617 * jog + 0.104 * effort,
        drive = 0.097 + 0.164 * jog + 0.041 * effort
      const front = stroke + 0.025 + 0.037 * jog + 0.015 * effort,
        pass = 0.179 + 0.541 * jog
      if (q < 0.263) {
        const u = q / 0.263
        x = cubic(u, toe, toe - min(0.307, (tangent * 0.263) / 3), rear - 0.024, rear)
        y = cubic(u, vy, vy + 0.013 + 0.033 * jog, peak - 0.054 * jog, peak)
        pitch = cubic(u, push, push + 0.164, fold + 0.044, fold)
      } else if (q < 0.604) {
        const u = (q - 0.263) / 0.341
        x = cubic(u, rear, rear + 0.031, -0.162, 0.014)
        y = cubic(u, peak, peak + 0.07 * jog, drive + 0.047 * jog, drive)
        pitch = cubic(u, fold, fold - 0.057, pass + 0.151, pass)
      } else if (q < 0.84) {
        const u = (q - 0.604) / 0.236
        x = cubic(u, 0.014, 0.136, front - 0.017, front)
        y = cubic(u, drive, drive - 0.033 * jog, 0.114 + 0.075 * jog, 0.087 + 0.039 * jog)
        pitch = cubic(u, pass, pass - 0.105, land + 0.118, land + 0.038)
      } else {
        const u = (q - 0.84) / 0.16
        x = cubic(u, front, front + 0.0115, strike + min(0.19, (tangent * 0.16) / 3), strike)
        y = cubic(u, 0.087 + 0.039 * jog, 0.069 + 0.015 * jog, sy + 0.004, sy)
        pitch = cubic(u, land + 0.038, land - 0.016, land, land)
      }
    }
    this.pitch = pitch * move
    this.forward = x * move
    this.height = max(elevation(this.pitch), ankle + (y - ankle) * move) + 0.046 * hop
  }
  solve(hip: number, knee: number, hips: number) {
    const upper = hip - knee,
      lower = knee - ankle,
      dy = hip + hips - this.height,
      x = this.forward
    const len = min(upper + lower - 0.000015, max(hypot(dy, x), Math.abs(upper - lower) + 0.0001))
    const heading = atan2(-x, dy)
    const thigh =
      heading - acos(min(1, max(-1, (len * len + upper * upper - lower * lower) / (2 * upper * len))))
    const shin =
      heading + acos(min(1, max(-1, (len * len + lower * lower - upper * upper) / (2 * lower * len))))
    const actualY = hip + hips - cos(thigh) * upper - cos(shin) * lower
    this.sole = -sin(thigh) * upper - sin(shin) * lower + 0.033 * cos(this.pitch) - 0.055 * sin(this.pitch)
    this.angles.set(thigh, shin, this.pitch, max(0, actualY - elevation(this.pitch)))
  }
}

// A single solution drives all three detail levels, the contact shadows,
// directional shadow pass and the moving reflection in the glass.
export class GuestStride {
  left = new Leg()
  right = new Leg()
  body = new Vector4()
  private prior = new Vector4(NaN, 0, 0, 0)
  private trip = 0
  update(pose: Vector4, hop: number, rig: Vector4, trip = 0, rhythm = 1) {
    const prev = this.prior
    if (prev.x === pose.x && prev.y === pose.y && prev.z === pose.w && prev.w === hop && trip === this.trip)
      return
    this.trip = trip
    prev.set(pose.x, pose.y, pose.w, hop)
    const move = sat(pose.y),
      speed = pose.w < 0.001 && move >= 0.02 ? 2.4 : max(0, pose.w)
    const jog = smooth(0.82, 2.95, speed),
      effort = smooth(2.75, 6.6, speed)
    const phase = pose.x / tau - Math.floor(pose.x / tau)
    const stroke = 0.126 + 0.105 * smooth(0.43, 2.1, speed) + 0.012 * effort
    const support = max(0.103, min(0.598, (stroke * cadence(speed) * rhythm) / max(0.23, speed)))
    this.left.target((phase + 0.5) % 1, stroke, support, move, jog, effort, hop)
    this.right.target(phase, stroke, support, move, jog, effort, hop)
    if (trip) {
      const shoe = trip < 0 ? this.left : this.right
      if (!shoe.contact) {
        shoe.forward -= 0.14 * Math.abs(trip)
        shoe.height = ankle + (shoe.height - ankle) * (1 - 0.59 * Math.abs(trip))
        shoe.pitch += 0.33 * Math.abs(trip)
      }
    }
    const air = cos((phase - support * 0.5) * tau * 2)
    let hips = (-0.029 - 0.008 * jog - (0.011 + 0.024 * jog) * air) * move
    hips -= 0.117 * Math.abs(trip)
    // Lower the common pelvis when a straight leg would otherwise lose
    // contact. Ease off the constraint once both shoes leave the ground.
    const reach = rig.x - ankle - 0.0003
    for (const leg of [this.left, this.right]) {
      const x = leg.forward
      const limit = leg.height + sqrt(max(0.001, reach * reach - x * x)) - rig.x
      const plant = 1 - smooth(0.008, 0.066, leg.height - elevation(leg.pitch))
      hips -= max(0, hips - limit) * plant * move
    }
    this.left.solve(rig.x, rig.y, hips)
    this.right.solve(rig.x, rig.y, hips)
    this.body.set(hips, air, jog, effort)
  }
}
