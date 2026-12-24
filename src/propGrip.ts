import type { PropKind } from './propModels'
import type { P } from './geo'

// In the glove's local frame +Z runs along the fingers and -Y is the
// palm normal. The cylinder grip is measured at the neck, not the base.
// The visible first-person hands are modelled at 69.6% of world scale.
type Pose = { wrist: P; rotation: P; curl: number; depth: number; scale: number; neck: number; twist: number }
export const propGrip: Record<PropKind, Pose> = {
  bottle: {
    wrist: [0.338, -0.059, 0.519],
    rotation: [0.082, -0.786, -1.46],
    curl: 0.828,
    depth: 0.065,
    scale: 0.873,
    neck: 0.178,
    twist: 0.112,
  },
  cone: {
    wrist: [0.393, -0.057, 0.592],
    rotation: [0.11, -0.868, -1.414],
    curl: 0.625,
    depth: 0.091,
    scale: 0.783,
    neck: 0.227,
    twist: 0.154,
  },
  coconut: {
    wrist: [0.362, -0.236, 0.555],
    rotation: [0.054, -0.888, -3.69],
    curl: 0.186,
    depth: 0.207,
    scale: 0.81,
    neck: 0,
    twist: 0,
  },
  ball: {
    wrist: [0.448, -0.316, 0.659],
    rotation: [0.054, -0.938, -3.69],
    curl: 0.106,
    depth: 0.286,
    scale: 0.752,
    neck: 0,
    twist: 0,
  },
  parcel: {
    wrist: [0.472, -0.297, 0.652],
    rotation: [0.008, -1.05, -3.19],
    curl: -0.133,
    depth: 0.212,
    scale: 0.769,
    neck: 0,
    twist: 0.158,
  },
}
