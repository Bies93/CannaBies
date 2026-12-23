// Metres, shared by geometry, Jolt, steering, the atlas and the optional map.
export const bounds = { x: 32, z0: -36, z1: 22 }
export const atlasZ = (bounds.z0 + bounds.z1) / 2
export const atlasSpan = Math.ceil(Math.max(bounds.x * 2, bounds.z1 - bounds.z0) / 4) * 4 + 8
export const pierEdge = bounds.z1 + 0.23
export const arena = { x: 0, z: -24.2, radius: 7.45 }
export const beacon = { x: -27.76, z: 15.28 }
export const pump = { x: 28.42, z: 6.48 }
export const rendezvous = { x: beacon.x + 0.22, z: beacon.z - 3.63 }
export const braziers: [number, number, number][] = [-1, 1].flatMap<[number, number, number]>((side) => [
  [side * 7.77, 2.38, arena.z + 5.32],
  [side * 7.77, 3.54, arena.z - 5.3],
])
export const districtUV = (x: number, z: number) => [0.5 + x / atlasSpan, 0.5 + (z - atlasZ) / atlasSpan]
