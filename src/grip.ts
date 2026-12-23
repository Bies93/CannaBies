import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { clamp, cos, sin, V, Vector4, type P } from './geo'
import { smooth } from './gameplayView'

// The shoulder IK and the physical collar constraint share a target. The
// kinematic hand reaches the guest first, then lifts them to carrying height.
export class Grip {
  target = new Vector4()
  weight = 0
  private start: P = [0, 0, 0]
  private elapsed = 0
  private pull = false
  private palm = new V()
  clear() {
    this.weight = this.target.w = this.elapsed = 0
    this.pull = false
  }
  begin(n: Guest, pull = false) {
    this.elapsed = 0
    this.pull = pull
    this.start = [n.x, n.mesh.position.y + 0.88 * n.size, n.z]
  }
  prepare(g: Game, dt: number) {
    if (!g.carried || g.smoke) {
      this.clear()
      return
    }
    this.elapsed += dt
    const t = smooth(this.elapsed / 0.26),
      p = g.player,
      c = cos(g.yaw),
      s = sin(g.yaw)
    const dx = this.start[0] - p.x,
      dz = this.start[2] - p.z
    const y = g.leaf ? 1.14 : 1.58
    const px = clamp(dx * c - dz * s, -0.18, 0.74),
      pz = clamp(dx * s + dz * c, 0.26, 0.77)
    const height = y + 0.24 * g.havoc.squeeze - (g.leaf ? 0.026 : 0.237) + 0.035 * sin(g.step) * g.run
    this.weight = smooth(this.elapsed / 0.123)
    this.target.set(
      px + (0.481 - px) * t,
      Math.max(y - 0.43, this.start[1] - p.y) * (1 - t) + height * t,
      pz + (0.618 - pz) * t,
      1 + smooth(this.elapsed / 0.142) + g.havoc.squeeze,
    )
  }
  anchor(g: Game): P {
    const n = g.carried
    if (!n) return this.start
    const { x, y, z } = this.target,
      p = g.player
    let hx = x + 0.054,
      hy = y - 0.046,
      hz = z + 0.164
    // Match the forward lean, counter-rotation and bank of the animated torso.
    const cycle = sin(g.step),
      twist = g.run * 0.084 * cycle
    ;[hx, hz] = [hx * cos(twist) - hz * sin(twist), hx * sin(twist) + hz * cos(twist)]
    const lean = g.run * 0.119 + 0.084 * g.movement.sprint + 0.037 * this.weight - 0.065 * g.movement.jumpPose
    const hip = g.at.rig.x
    ;[hy, hz] = [hip + (hy - hip) * cos(lean) - hz * sin(lean), (hy - hip) * sin(lean) + hz * cos(lean)]
    const bank = -g.lateral * 0.157 + 0.058 * cycle * g.run
    ;[hx, hy] = [hx * cos(bank) - (hy - hip) * sin(bank), hip + hx * sin(bank) + (hy - hip) * cos(bank)]
    const palm = this.palm
    palm.set(p.x + cos(g.yaw) * hx + sin(g.yaw) * hz, p.y + hy, p.z - sin(g.yaw) * hx + cos(g.yaw) * hz)
    if (!g.at.mesh.layerMask) {
      // In tight spaces and first person use the visible glove in eye space.
      const glove = g.cam.handRig.hands[g.leaf ? 3 : 1].base
      V.TransformCoordinatesFromFloatsToRef(0.026, 0.013, 0.149, glove.computeWorldMatrix(true), palm)
      palm.y = Math.max(p.y + 0.57, palm.y)
    }
    const t = smooth(this.elapsed / (this.pull ? 0.39 : 0.272))
    if (this.pull && t < 1) g.reign.art.smokeGrip([palm.x, palm.y, palm.z], this.start, t)
    palm.x = this.start[0] + (palm.x - this.start[0]) * t
    palm.y = this.start[1] + (palm.y - this.start[1]) * t
    palm.z = this.start[2] + (palm.z - this.start[2]) * t
    // Retract on the player's side of the obstruction. A moving anchor must
    // not drag a shoulder through a wall, even during a very fast turn.
    const dx = palm.x - p.x,
      dz = palm.z - p.z
    for (let i = 1; i <= 12; i++) {
      if (!g.town.clear(p.x + (dx * i) / 12, p.z + (dz * i) / 12, 0.146, palm.y - 0.29)) {
        palm.x = p.x + (dx * (i - 1)) / 12
        palm.z = p.z + (dz * (i - 1)) / 12
        break
      }
    }
    return [palm.x, palm.y, palm.z]
  }
}
