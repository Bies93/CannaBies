import { Building } from './building'
import { Christmas } from './christmas'
import { Glazing } from './glazing'
import { Runoff } from './runoff'
import { halves, bulkheads, markets, partition, type Structure, type Break } from './fracture'
import { quays, waterfront } from './quays'
import { quaySigns } from './quaySigns'
import { bounds, pierEdge, districtUV } from './layout'
import { Geo, Scene, pi, tau, shader, type P, add } from './geo'
import { sky, horizon, shadows, floorTex, waterReflection } from './coast'
import { contact } from './paving'
import { Town } from './physics'
import { storefront } from './shop'
import { streetArt } from './streetArt'
import { garden } from './cityGarden'
import { street } from './cityPier'
import { vehicles, shuttle } from './cityWheels'
import { createSigns } from './citySigns'
import { type Kit, Model, pair, cream } from './cityModel'
import { landmark, pedestal } from './cityBong'

export type World = Awaited<ReturnType<typeof makeWorld>>
export async function makeWorld(scene: Scene, step: (message: string, percent: number) => Promise<void>) {
  const skyMat = sky(scene),
    horizonMat = horizon(scene),
    mirror = waterReflection(scene, skyMat, horizonMat)
  // Start compiling the distant geometry while we are still creating the
  // near streets. Babylon retains the compiled effect for the first frame.
  horizonMat.isReady(scene.meshes.find((m) => m.material === horizonMat))
  skyMat.isReady(scene.meshes.find((m) => m.material === skyMat))
  await step('Schilder und Fassaden vorbereiten …', 14)
  const town = new Town(),
    letters = new Geo(),
    glass = new Model()
  const cast: Array<(c: CanvasRenderingContext2D) => void> = []
  function polygon(points: P[], col = '#333333') {
    let p = points.map(([x, y, z]) => [x + 0.77 * y, z - 0.494 * y])
    cast.push((c) => {
      c.fillStyle = col
      c.beginPath()
      for (let [x, z] of p) c.lineTo(x, z)
      c.closePath()
      c.fill()
    })
  }
  function base(x: number, z: number, w: number, d: number, h: number, col = '#333333') {
    let l = x - w / 2,
      r = x + w / 2,
      t = z + d / 2,
      b = z - d / 2
    polygon(
      [
        [l, 0, t],
        [l, 0, b],
        [l, h, b],
        [r, h, b],
        [r, h, t],
        [r, 0, t],
      ],
      col,
    )
    cast.push((c) => {
      c.fillStyle = '#080808'
      c.fillRect(l - 0.065, b - 0.065, w + 0.13, d + 0.13)
    })
  }
  function disk(x: number, z: number, y: number, r: number, col = '#313131') {
    cast.push((c) => {
      c.fillStyle = col
      c.beginPath()
      c.ellipse(x + y * 0.77, z - y * 0.494, r, r, 0, 0, tau)
      c.fill()
    })
  }
  function pole(a: P, b: P, r: number) {
    polygon([add(a, [-r, 0, -r]), add(b, [-r, 0, -r]), add(b, [r, 0, r]), add(a, [r, 0, r])])
  }
  const { tex: atlas, writer, sign } = createSigns(scene, letters)
  await step('Promenade aufbauen …', 22)
  const streets = shader(scene, 'Fassaden', 'TOWN')
  const streetsInGlass = shader(scene, 'Fassaden im Spiegelbild', 'TOWN')
  streetsInGlass.options.defines.push('#define REFLECTION_PASS')
  // Only cull extra trim. The silhouette, collision, baked shadows and signs
  // stay put even on a view spanning the whole district. Use the closest wall
  // instead of the centre of a long building as the distance reference.
  const trim: { mesh: ReturnType<Model['mesh']>; mask: number; range: number; tier: number }[] = []
  scene.onBeforeRenderObservable.add(() => {
    const eye = scene.activeCamera?.position
    if (!eye) return
    for (const { mesh, mask, range } of trim) {
      if (!mesh.isEnabled()) continue
      const { minimumWorld: lo, maximumWorld: hi } = mesh.getBoundingInfo().boundingBox
      const x = Math.max(0, lo.x - eye.x, eye.x - hi.x)
      const z = Math.max(0, lo.z - eye.z, eye.z - hi.z)
      const draw = range + (mesh.layerMask ? 1.7 : 0)
      mesh.layerMask = x * x + z * z < draw * draw ? mask : 0
    }
  })
  const panes = new Glazing()
  function construct(): Kit {
    return {
      panes,
      g: new Model(),
      mid: new Model(),
      hi: new Model(),
      sign,
      shade: { base, pole, disk, polygon },
      town,
    }
  }
  const signs = shader(scene, 'Typografie', 'PRINT', atlas)
  const structures: Structure[] = []
  function bake(kit: Kit, name: string, structure?: Structure, frame?: Building) {
    for (const [tier, source] of [
      [1, kit.g],
      [2, kit.mid],
      [3, kit.hi],
    ] as const) {
      if (source.pos.length === 0) continue
      const mesh = frame
        ? frame.bake(source, scene, name + ' ' + tier, streets)
        : source.mesh(scene, name + ' ' + tier, streets)
      structure?.meshes.push(mesh)
      mesh.freezeWorldMatrix()
      if (tier > 1) trim.push({ mesh, tier, mask: mesh.layerMask, range: tier === 3 ? 19.5 : 31 })
    }
  }
  const dockSigns = quaySigns(scene)
  const make: Break = (kind, draw) => {
    const kit = construct(),
      label = new Geo()
    const begin = town.objects.length,
      roofs = town.roofs.length
    if (kind === 'house') kit.extraSigns = new Geo()
    const paneStart = panes.count
    kit.sign = writer(label)
    const noCast = () => {}
    kit.shade = { base: noCast, disk: noCast, pole: noCast, polygon: noCast }
    draw(kit)
    const walls = [...town.objects.slice(begin), ...town.roofs.slice(roofs)]
    for (const o of walls) o.fragile = true
    if (kind === 'house') {
      const frame = new Building(town, walls)
      structures.push(...frame.parts)
      panes.bind(paneStart, (p) => frame.at(p))
      bake(kit, 'Bruch · house', undefined, frame)
      if (label.idx.length) frame.bake(label, scene, 'Aufdruck · house', signs)
      if (kit.extraSigns?.idx.length) frame.bake(kit.extraSigns, scene, 'Hafen • Schild', dockSigns.paint)
      return
    }
    if (kind === 'stall' || kind === 'van' || kind === 'freight') {
      const alongZ = kind !== 'stall',
        o = walls[0]
      if (alongZ) bulkheads(kit.g, o, kind === 'freight')
      const split = (g: Geo) => halves(g, alongZ ? 2 : 0, alongZ ? o.z : o.x)
      const body = split(kit.g),
        trim = split(kit.mid),
        high = split(kit.hi),
        words = split(label)
      town.setSolid(walls, false)
      const parts = [-1, 1].map((side, i) => {
        const wall = alongZ
          ? { ...o, z: o.z + (side * o.d) / 2, d: o.d / 2 }
          : { ...o, x: o.x + (side * o.w) / 2, w: o.w / 2 }
        town.setSolid([wall], true)
        const s: Structure = {
          kind,
          walls: [wall],
          meshes: [],
          sections: partition(body[i], kind, wall),
          damage: 0,
          broken: false,
        }
        structures.push(s)
        bake({ ...kit, g: body[i], mid: trim[i], hi: high[i] }, 'Bruch · ' + kind, s)
        if (words[i].idx.length) s.meshes.push(words[i].mesh(scene, 'Aufdruck · ' + kind, signs))
        return s
      })
      parts[0].sibling = parts[1]
      parts[1].sibling = parts[0]
      panes.bind(paneStart, (p) => parts[Number(alongZ ? p.z > o.z : p.x > o.x)])
      return
    }
    const sections = partition(kit.g, kind, walls[0])
    const structure: Structure = { kind, walls, sections, meshes: [], damage: 0, broken: false }
    structures.push(structure)
    bake(kit, 'Bruch · ' + kind, structure)
    if (label.idx.length) structure.meshes.push(label.mesh(scene, 'Aufdruck · ' + kind, signs))
  }
  for (const s of pair) {
    for (let k = 0; k < 2; k++)
      make('house', (kit) =>
        storefront(kit, (bounds.x + 3.1) * s, -14.45 + k * 7.55, (s * pi) / 2, 7.43, 6.2, k + (s > 0 ? 4 : 0)),
      )
    // Front and rear share a layout so breaches can connect across the building.
    make('house', (kit) => {
      for (let k = 2; k < 4; k++)
        storefront(kit, 19.1 * s, -14.45 + k * 7.55, (s * pi) / 2, 7.43, 6.2, k + (s > 0 ? 4 : 0))
      storefront(kit, 19.6 * s, 14.9, (s * pi) / 2, 5.93, 4.7, s > 0 ? 11 : 8)
      waterfront(kit, s, dockSigns)
    })
    if (s < 0) {
      streets.isReady(scene.meshes.find((m) => m.material === streets))
      await step('Motel und Strandläden ausstatten …', 31)
    }
  }
  for (let j = 0; j < 4; j++)
    make('house', (kit) => storefront(kit, j * 7.98 - 12, bounds.z0 - 2.8, pi, 7.92, 5.6, [9, 10, 13, 12][j]))

  await step('Palmen und Blumen pflanzen …', 38)
  // Keep small groups so a first-person view skips foliage behind the camera.
  garden((name, draw) => make(name.endsWith('palme') || name.endsWith('palmen') ? 'palm' : 'pot', draw))
  await step('Steg und Strandstraße einrichten …', 46)
  const pier = construct()
  street(pier, make)
  bake(pier, 'Seebrücke')
  make('van', (kit) => shuttle(kit, -11.23, 5.9))
  const bronze = construct()
  pedestal(bronze)
  bake(bronze, 'Glaskunst • Bronze')
  quays(
    dockSigns,
    (name, draw) => {
      const kit = construct()
      draw(kit)
      bake(kit, name)
    },
    make,
  )
  await step('Bruchstücke und Marktstände vorbereiten …', 50)
  panes.build(scene, streets, town)
  vehicles(make)
  markets(make)
  const sculpture = construct()
  landmark(sculpture, glass)
  bake(sculpture, 'Glaskunst')
  const glassMat = shader(scene, 'Glas', 'GLASS')
  glass.mesh(scene, 'Bong', glassMat).freezeWorldMatrix()
  await step('Platz und Mosaik verlegen …', 53)
  const shade = shadows(
    scene,
    (c) => cast.forEach((f) => f(c)),
    (c) => contact(c, town),
  )
  const floor = new Geo()
  const w = bounds.x + 0.48,
    south = bounds.z0 - 0.52,
    north = pierEdge + 0.39
  const corners: P[] = [
    [-w, 0, south],
    [w, 0, south],
    [w, 0, north],
    [-w, 0, north],
  ]
  floor.face(
    cream,
    corners,
    [0, 1, 0],
    corners.flatMap(([x, , z]) => districtUV(x, z)),
  )
  const road = shader(scene, 'Belag', 'FLOOR', floorTex(scene), shade)
  const runoff = new Runoff(scene, town)
  road.setTexture('filmMap', runoff.texture)
  floor.mesh(scene, 'Promenade', road).freezeWorldMatrix()
  if (letters.idx.length) letters.mesh(scene, 'Schilder', signs).freezeWorldMatrix()
  road.isReady(scene.meshes.find((m) => m.material === road))
  signs.isReady(scene.meshes.find((m) => m.material === signs))
  const tags = streetArt(scene)
  tags.prints
    .mesh(scene, 'Hafen • Aufkleber', shader(scene, 'Aufkleber', 'PRINT', tags.tex))
    .freezeWorldMatrix()
  await step('Beleuchtung und Wetter vorbereiten …', 57)
  const christmas = new Christmas(scene, streets, structures, town)
  let detail = 1
  function setDetail(level: number) {
    detail = level
    mirror(level)
    for (const { mesh, tier } of trim) mesh.setEnabled(detail >= tier && !mesh.metadata?.broken)
  }
  setDetail(1)
  return {
    town,
    structures,
    christmas,
    panes,
    runoff,
    shade,
    setDetail,
    get detail() {
      return detail
    },
    streets,
    streetsInGlass,
    animated: [skyMat, glassMat, streets, streetsInGlass, horizonMat, christmas.firMaterial],
  }
}
