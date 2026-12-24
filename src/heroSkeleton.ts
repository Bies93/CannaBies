import type { P } from './geo'

// Bind-space dimensions are shared by the clothes, limbs, beauty pass
// and projected shadows. The tuple is packed into the shader's rig vector.
type Rig = [hip: number, knee: number, shoulder: number, halfSpan: number]
export function heroRig(leaf: boolean, towel = false): Rig {
  return towel
    ? [0.826, 0.488, 1.583, 0.505]
    : leaf
      ? [0.841, 0.488, 1.14, 0.311]
      : [0.826, 0.488, 1.583, 0.267]
}

export function armJoints(leaf: boolean, s: number, towel = false) {
  const [, , height, span] = heroRig(leaf, towel)
  const shoulder: P = [s * span, height, leaf ? 0.076 : 0]
  const elbow: P = towel
    ? [s * 0.712, 1.286, 0.004]
    : leaf
      ? s > 0
        ? [0.698, 0.826, 0.047]
        : [-0.594, 0.928, 0.047]
      : [s * 0.507, 1.274, -0.069]
  const wrist: P = towel
    ? [s * 0.736, 0.926, 0.106]
    : leaf
      ? s > 0
        ? [0.918, 0.422, 0.046]
        : [-0.696, 0.631, 0.046]
      : [s * 0.63, 0.909, 0.067]
  return { shoulder, elbow, wrist }
}

// Shared between the hero vertex program and the staged camera. All contact
// distances follow from the same mouth pivot and the physical glass rim.
export const drawAngle = 0.782,
  facePivot = 0.303,
  lipReach = 0.089,
  rimHeight = 4.816
export function drawRig(leaf: boolean) {
  const hip = heroRig(leaf)[0],
    c = Math.cos(drawAngle),
    s = Math.sin(drawAngle)
  const scale = rimHeight / (hip + (1.399 - hip) * c - facePivot * s - lipReach)
  const reach = (1.399 - hip) * s + facePivot * c
  return { scale, distance: reach * scale }
}
