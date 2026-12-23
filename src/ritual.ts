import { Scene, V, Vector4, ShaderMaterial, clamp, sin, cos, tau, type P } from './geo'
import { bowlLip, bowlAxis } from './cityBong'
import { drawAngle, drawRig, heroRig } from './heroSkeleton'
import type { Game } from './game'
import type { FX } from './fx'

export const smokeTime = 3.66,
  bongTime = 3.98
export const stage = { x: 3.02, z: 3.42, yaw: -1.71 }
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const rig = [drawRig(false), drawRig(true)]
const forward: P = [sin(stage.yaw), 0, cos(stage.yaw)]
const sizeAt = (t: number) => ease((t - 0.29) / 0.77) * (1 - ease((t - 3.35) / 0.63))
const bendAt = (t: number) => ease((t - 0.72) / 0.6) * (1 - ease((t - 2.55) / 0.54))

export class Ritual {
  private cycle = new Vector4(0, 0, 0, 0)
  private focus = new V()
  constructor(scene: Scene) {
    for (const mat of scene.materials)
      if (mat.metadata?.pass === 'GLASS') (mat as ShaderMaterial).setVector4('pose', this.cycle)
  }
  // The hero grows *before* leaning in. The pose at full reach puts the
  // open lip precisely on top of the actual ring on the permanent landmark.
  pose(g: Game) {
    const t = g.smoke,
      h = g.at
    const { scale, distance } = rig[+g.leaf]
    h.mesh.position.set(-forward[0] * distance, 0, 3 - forward[2] * distance)
    h.mesh.scaling.setAll(1 + (scale - 1) * sizeAt(t))
    h.mesh.rotation.set(0, stage.yaw, 0)
    h.pose.set(0, 0, 1, -0.79 * bendAt(t))
    h.motion.set(0, 0, 0, g.clock)
  }
  camera(g: Game) {
    const t = g.smoke,
      c = g.camera
    // First show the last guest settling into the same bowl. Then a side
    // angle keeps the lip, the two grips and the waterline in the same shot.
    if (t < 0.94) {
      const pan = ease(t / 0.94)
      c.fov = 0.91 - 0.091 * pan
      c.position.set(
        bowlLip[0] + 0.91 - 0.58 * pan,
        bowlLip[1] + 1.12 - 0.12 * pan,
        bowlLip[2] - 1.12 + 0.19 * pan,
      )
      this.focus.set(bowlLip[0], bowlLip[1] + 0.32 - 0.235 * pan, bowlLip[2])
    } else {
      const move = ease((t - 0.94) / 1.77),
        out = ease((t - 2.68) / 1.28)
      c.fov = 1.174 - 0.27 * move + 0.288 * out
      c.position.set(
        -1.82 + 0.89 * move - 0.96 * out,
        4.18 + 0.86 * move - 1.12 * out,
        -3.85 + 0.89 * move - 0.98 * out,
      )
      this.focus.set(0.84 - 0.57 * move + 0.82 * out, 4.17 + 0.53 * move - 1.42 * out, 3.04)
    }
    c.setTarget(this.focus)
  }
  view(t: number, fx: FX, leaf = false) {
    const fire = ease((t - 0.57) / 0.31) * (1 - ease((t - 1.91) / 0.45))
    const heat = fire * (0.865 + 0.095 * sin(t * 24) + 0.04 * sin(t * 41))
    const draw = ease((t - 1.27) / 0.32) * (1 - ease((t - 2.31) / 0.32))
    const burn = ease((t - 1.33) / 0.94)
    this.cycle.set(burn, Math.max(0, t - 0.65), draw, 0)
    if (heat > 0) {
      const [x, y, z] = bowlLip
      fx.quad(x, y + 0.094, z - 0.038, [0.57, 0, 0], [0, 0.41, 0], [1, 0.36, 0.065], 0.78 * heat, 5)
      for (let j = 0; j < 33; j++) {
        const a = tau * (j * 0.381966 + t * 0.19),
          p = (j * 0.724 + t * 1.83) % 1
        const r = (0.217 + 0.085 * sin(7 * a)) * (1 - p) + 0.052
        fx.quad(
          x + sin(a) * r + bowlAxis[0] * 0.1,
          y + 0.072 + p * 0.65,
          z + cos(a) * r + bowlAxis[2] * 0.1,
          [0.032, 0, 0],
          [0, 0.071, 0],
          [1, 0.57, 0.047],
          heat * (1 - p),
          2,
        )
      }
    }
    if (t < 2.77 || t > 3.97) return { heat, burn }
    // Rings travel from the moving mouth after it leaves the glass. Freeze
    // the launch position per ring so it keeps drifting as the hero shrinks.
    const { scale, distance } = rig[+leaf],
      hip = heroRig(leaf)[0]
    for (let i = 0; i < 3; i++) {
      const when = 2.79 + i * 0.148,
        age = t - when
      if (age <= 0 || age >= 0.88) continue
      const angle = drawAngle * bendAt(when)
      const reach = ((1.399 - hip) * sin(angle) + 0.336 * cos(angle)) * scale
      const d = reach - distance + 3.95 * age
      const y = (hip + (1.399 - hip) * cos(angle) - 0.336 * sin(angle)) * scale + age * 0.71 + age * age * 1.21
      const radius = 0.27 + age * 0.91
      const fade = clamp((0.88 - age) * 3.76) * clamp(age * 14)
      // Billows roll off each expanding ring instead of a stationary puff.
      for (let j = 0; j < 9; j++) {
        const a = (tau * j) / 9 + age * 0.967 + i
        const reach = d + 0.082 * cos(a * 3 + age * 7)
        const r = radius * (0.37 + 0.24 * age)
        fx.quad(
          forward[0] * reach + forward[2] * radius * cos(a),
          y + radius * sin(a),
          3 + forward[2] * reach - forward[0] * radius * cos(a),
          [r, 0, 0],
          [0, r, 0],
          [0.84, 0.92, 0.89],
          0.6 * fade,
          1,
          age,
          3.8 * i + j,
        )
      }
      fx.quad(
        forward[0] * d,
        y,
        3 + forward[2] * d,
        [radius * forward[2], 0, -radius * forward[0]],
        [0.16 * radius, radius, 0],
        [0.85, 0.94, 0.85],
        fade * 0.91,
        7,
        age,
        i,
      )
    }
    return { heat, burn }
  }
}
