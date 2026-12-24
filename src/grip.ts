import { propGrip } from './propGrip'
import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { clamp, cos, sin, V, Vector4, type P } from './geo'
import { smooth } from './gameplayView'

// The shoulder IK and the physical collar constraint share a target. The
// kinematic hand reaches the guest first, then lifts them to carrying height.
export class Grip {
  target = new Vector4()
  weight = 0
  airCatch = false
  private start: P = [0, 0, 0]
  private elapsed = 0
  private pull = false
  private duration = 0.265
  get inTransit() {
    return this.elapsed < this.duration * 0.88 && this.pull
  }
  private palm = new V()
  readonly viewContact = new V()
  clear() {
    this.weight = this.target.w = this.elapsed = 0
    this.pull = this.airCatch = false
  }
  begin(n: Guest, pull = false, chest?: P, distance = 0) {
    this.elapsed = 0
    this.pull = pull
    this.duration = pull ? Math.max(0.385, 0.075 + distance / 16) : 0.248
    this.start = chest ?? [n.x, n.mesh.position.y + 0.88 * n.size, n.z]
  }
  beginProp(start: P) {
    this.clear()
    this.pull = true
    this.duration = 0.266
    this.start = start
  }
  prepare(g: Game, dt: number) {
    if (!g.holding || g.smoke) {
      this.clear()
      return
    }
    this.elapsed += dt
    const t = smooth(this.elapsed / this.duration),
      p = g.player,
      c = cos(g.yaw),
      s = sin(g.yaw)
    const dx = this.start[0] - p.x,
      dz = this.start[2] - p.z
    const y = g.leaf ? 1.14 : 1.58
    const px = clamp(dx * c - dz * s, -0.18, 0.74),
      pz = clamp(dx * s + dz * c, 0.26, 0.77)
    const lift = sin(t * Math.PI)
    const height = y + 0.27 * g.havoc.squeeze - (g.leaf ? 0.026 : 0.237) + 0.035 * sin(g.step) * g.run
    // Keep the captive beside the leaf silhouette, within a bent arm's
    // reach. The joint has shorter arms and a narrower body.
    const handX = g.towel ? 0.93 : g.leaf ? 1.14 : 0.713
    const handZ = g.leaf ? 0.412 : 0.536
    this.weight = smooth(this.elapsed / 0.123)
    this.target.set(
      px + (handX - px) * t + 0.05 * lift - 0.069 * g.havoc.squeeze,
      Math.max(y - 0.43, this.start[1] - p.y) * (1 - t) + height * t + 0.135 * lift,
      pz + (handZ - pz) * t + 0.035 * lift - 0.115 * g.havoc.squeeze,
      1 + smooth(this.elapsed / 0.142) + g.havoc.squeeze,
    )
  }
  anchor(g: Game): P {
    const item = g.props.held
    if (!g.holding) return this.start
    const { x, y, z } = this.target,
      p = g.player
    const ux = x - g.at.rig.w,
      uy = y - g.at.rig.z,
      uz = z - (g.leaf ? 0.076 : 0)
    const palmDepth = 0.167 / Math.max(0.19, Math.hypot(ux, uy, uz))
    let hx = x + ux * palmDepth,
      hy = y + uy * palmDepth - 0.016,
      hz = z + uz * palmDepth
    if (item) {
      const shape = propGrip[item.kind]
      // Same bind-frame palm used by the world model and its shadow.
      if (shape.neck) {
        hx = x - (item.kind === 'cone' ? 0.161 : 0.13)
        hy = y - shape.neck
        hz = z + 0.136
      } else {
        hx = x
        hy = y + (item.round ? item.r : item.spec.h) + 0.035
        hz = z + 0.159
      }
    }
    // Match the forward lean, counter-rotation and bank of the animated torso.
    const cycle = sin(g.step),
      twist = g.run * 0.084 * cycle
    ;[hx, hz] = [hx * cos(twist) - hz * sin(twist), hx * sin(twist) + hz * cos(twist)]
    const lean = g.run * 0.119 + 0.084 * g.movement.sprint + 0.037 * this.weight - 0.065 * g.movement.jumpPose
    const hip = g.at.rig.x
    ;[hy, hz] = [hip + (hy - hip) * cos(lean) - hz * sin(lean), (hy - hip) * sin(lean) + hz * cos(lean)]
    const bank = -g.lateral * 0.157 + 0.058 * cycle * g.run
    ;[hx, hy] = [hx * cos(bank) - (hy - hip) * sin(bank), hip + hx * sin(bank) + (hy - hip) * cos(bank)]
    const pace = smooth((g.run - 0.35) / 0.65)
    const air = smooth((Math.abs(cos(g.step)) - 0.193) / 0.783) * pace
    hy +=
      (hip - 0.195) *
      g.run *
      (-0.058 - 0.057 * pace + air * (0.149 + 0.048 * g.movement.sprint)) *
      (1 - g.movement.jumpPose)
    const palm = this.palm
    palm.set(p.x + cos(g.yaw) * hx + sin(g.yaw) * hz, p.y + hy, p.z - sin(g.yaw) * hx + cos(g.yaw) * hz)
    if (!g.at.mesh.layerMask) {
      // In tight spaces and first person use the visible glove in eye space.
      const glove = g.cam.handRig.hands[g.heroIndex * 2 + 1].base
      const world = glove.computeWorldMatrix(true)
      if (item) {
        const shape = propGrip[item.kind]
        V.TransformCoordinatesFromFloatsToRef(
          0,
          -shape.depth,
          item.kind === 'parcel' ? 0.179 : 0.092,
          world,
          palm,
        )
        if (shape.neck) {
          const { x: look, y: yaw } = g.camera.rotation
          const length = shape.neck * shape.scale
          palm.x -= length * (cos(yaw) * -sin(shape.twist) + sin(yaw) * sin(look) * cos(shape.twist))
          palm.y -= length * cos(look) * cos(shape.twist)
          palm.z -= length * (sin(yaw) * sin(shape.twist) + cos(yaw) * sin(look) * cos(shape.twist))
        }
      } else {
        V.TransformCoordinatesFromFloatsToRef(0.026, 0.013, 0.149, world, palm)
        palm.y = Math.max(p.y + 0.57, palm.y)
      }
    }
    const t = smooth(this.elapsed / this.duration)
    const arc = sin(t * Math.PI) * (item ? 0.19 : this.pull ? 0.46 : 0.12)
    if (!item && (this.pull || Math.hypot(this.start[0] - p.x, this.start[2] - p.z) > 1.77) && t < 1)
      g.reign.art.smokeGrip([palm.x, palm.y, palm.z], this.start, t, arc)
    palm.x = this.start[0] + (palm.x - this.start[0]) * t
    palm.y = this.start[1] + (palm.y - this.start[1]) * t + arc
    palm.z = this.start[2] + (palm.z - this.start[2]) * t
    // The view model always stays in the glove. Retract the actual
    // launch point at a wall, so throws cannot start inside scenery.
    if (item) this.viewContact.copyFrom(palm)
    // Retract on the player's side of the obstruction. A moving anchor must
    // not drag a shoulder through a wall, even during a very fast turn.
    const dx = palm.x - p.x,
      dz = palm.z - p.z
    for (let i = 1; i <= 12; i++) {
      if (
        !g.town.clear(
          p.x + (dx * i) / 12,
          p.z + (dz * i) / 12,
          item?.r ?? 0.146,
          palm.y - (item?.spec.h ?? 0.29),
        )
      ) {
        palm.x = p.x + (dx * (i - 1)) / 12
        palm.z = p.z + (dz * (i - 1)) / 12
        break
      }
    }
    return [palm.x, palm.y, palm.z]
  }
}
