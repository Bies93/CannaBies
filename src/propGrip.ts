import type { PropKind } from './propModels'
import type { P } from './geo'
import type { LooseBody } from './gameplayProps'

// In the glove's local frame +Z runs along the fingers and -Y is the
// palm normal. The cylinder grip is measured at the neck, not the base.
// The visible first-person hands are modelled at 69.6% of world scale.
// For two palms the anchor is the shared centre, otherwise the right wrist.
// Code is also used in the shadow pass to solve the same pair of elbows.
type Pose = { code: number; anchor: P; rotation: P; curl: number; scale: number; neck: number; twist: number }
export const assisted = (b: LooseBody) => b.kind === 'ball' || b.kind === 'parcel'
export function palmDepth(b: LooseBody) {
  const scale = propGrip[b.kind].scale
  // Radii at the gripping section, plus the offset from bone to glove pad.
  const radius = b.kind === 'bottle' ? 0.044 : b.kind === 'cone' ? 0.078 : b.kind === 'parcel' ? 0.255 : b.r
  return radius * scale + (b.round ? 0.03 : 0.032)
}
export const propGrip: Record<PropKind, Pose> = {
  bottle: {
    code: 4,
    anchor: [0.338, -0.059, 0.519],
    rotation: [0.043, -1.49, -1.491],
    curl: 0.53,
    scale: 0.873,
    neck: 0.174,
    twist: 0.112,
  },
  cone: {
    code: 4.25,
    anchor: [0.393, -0.057, 0.592],
    rotation: [0.075, -1.54, -1.49],
    curl: 0.38,
    scale: 0.783,
    neck: 0.256,
    twist: 0.154,
  },
  coconut: {
    code: 5,
    anchor: [0.315, -0.256, 0.66],
    rotation: [-0.327, -0.527, -3.546],
    curl: 0.224,
    scale: 0.81,
    neck: 0,
    twist: 0,
  },
  ball: {
    code: 6,
    anchor: [0, -0.301, 0.942],
    rotation: [-0.915, 0.94, -1.98],
    curl: 0.106,
    scale: 0.752,
    neck: 0,
    twist: 0,
  },
  parcel: {
    code: 7,
    anchor: [0, -0.303, 0.879],
    rotation: [-0.71, 0.052, -1.593],
    curl: 0.06,
    scale: 0.769,
    neck: 0,
    twist: 0,
  },
}
