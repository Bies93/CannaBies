import { Geo, Scene, pi, tau, shader, type P, add } from './geo'
import { sky, horizon, shadows, floorTex, waterReflection } from './coast'
import { contact } from './paving'
import { Town } from './physics'
import { storefront, urbanFront } from './shop'
import { streetArt } from './streetArt'
import { garden } from './cityGarden'
import { street } from './cityPier'
import { vehicles } from './cityWheels'
import { createSigns, urbanSigns } from './citySigns'
import { type Kit, Model, pair, cream } from './cityModel'
import { landmark, pedestal, alignBowl } from './cityBong'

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
    beachLetters = new Geo(),
    cityLetters = new Geo(),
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
  // The promenade, the play space and the collisions are shared between the
  // two architectural styles. A kit may add visible detail without duplicating
  // obstacles or pathfinding nodes. The empty string marks shared scenery.
  type Style = '' | 'island' | 'urban'
  const { tex: atlas, sign, beachSign } = createSigns(scene, letters, beachLetters)
  const city = urbanSigns(scene, cityLetters)
  await step('Promenade aufbauen …', 22)
  const streets = shader(scene, 'Fassaden', 'TOWN')
  const streetsInGlass = shader(scene, 'Fassaden im Spiegelbild', 'TOWN')
  streetsInGlass.options.defines.push('#define REFLECTION_PASS')
  const dynamic: Array<{ mesh: ReturnType<Model['mesh']>; tier: number; style: Style }> = []
  const discard = () => {}
  const proxy = new Town(),
    unlit = { base: discard, pole: discard, disk: discard, polygon: discard }
  function construct(style: Style = ''): Kit {
    return {
      g: new Model(),
      mid: new Model(),
      hi: new Model(),
      sign: style === 'urban' ? city.sign : style === 'island' ? beachSign : sign,
      shade: style === 'urban' ? unlit : { base, pole, disk, polygon },
      town: style === 'urban' ? proxy : town,
    }
  }
  function bake(kit: Kit, name: string, style: Style = '') {
    for (const [tier, source] of [
      [1, kit.g],
      [2, kit.mid],
      [3, kit.hi],
    ] as const) {
      if (source.pos.length === 0) continue
      const mesh = source.mesh(scene, name + ' ' + tier, streets)
      mesh.freezeWorldMatrix()
      if (tier > 1 || style) dynamic.push({ mesh, tier, style })
    }
  }
  for (const s of pair) {
    for (let j = 0; j < 4; j += 2) {
      const style = j === 2 ? 'island' : ''
      const kit = construct(style)
      for (let k = j; k < j + 2; k++)
        storefront(kit, 19.1 * s, -14.45 + k * 7.55, (s * pi) / 2, 7.43, 6.2, k + (s > 0 ? 4 : 0))
      if (j === 2) storefront(kit, 19.6 * s, 14.9, (s * pi) / 2, 5.93, 4.7, s > 0 ? 11 : 8)
      bake(kit, (s > 0 ? 'Leuchtturm' : 'Sonnenallee') + j, style)
    }
    const west = construct('urban')
    urbanFront(west, s)
    bake(west, s > 0 ? 'High Tide • Halle' : 'Seaside Motel', 'urban')
    if (s < 0) {
      streets.isReady(scene.meshes.find((m) => m.material === streets))
      await step('Motel und Strandläden ausstatten …', 31)
    }
  }
  {
    const kit = construct()
    for (let j = 0; j < 4; j++) storefront(kit, j * 7.98 - 12, -20.74, pi, 7.92, 5.6, [9, 10, 13, 12][j])
    bake(kit, 'Marktplatz')
  }

  await step('Palmen und Blumen pflanzen …', 38)
  // Keep small groups so a first-person view skips foliage behind the camera.
  garden((name, draw, style = '') => {
    const kit = construct(style)
    draw(kit)
    bake(kit, name, style)
  })
  await step('Steg und Strandstraße einrichten …', 46)
  for (const style of ['island', 'urban'] as const) {
    const urban = style === 'urban'
    const pier = construct(style)
    street(pier, urban)
    bake(pier, urban ? 'Westküste' : 'Seebrücke', style)
    const camper = construct(style)
    vehicles(camper, urban ? 'urban' : 'wood')
    bake(camper, urban ? 'Küstenbus' : 'Surfbus', style)
    const base = construct(style)
    pedestal(base, urban)
    bake(base, urban ? 'Glaskunst • Keramik' : 'Glaskunst • Bronze', style)
  }
  const cars = construct()
  vehicles(cars, 'common')
  bake(cars, 'Küstenflotte')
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
  floor.face(
    cream,
    [
      [-20.48, 0, -19],
      [20.48, 0, -19],
      [20.48, 0, 20.22],
      [-20.48, 0, 20.22],
    ],
    [0, 1, 0],
    [0.18, 0.5 - 19 / 64, 0.82, 0.5 - 19 / 64, 0.82, 0.5 + 20.22 / 64, 0.18, 0.5 + 20.22 / 64],
  )
  const islandPaving = floorTex(scene)
  let urbanPaving: ReturnType<typeof floorTex> | undefined
  const road = shader(scene, 'Belag', 'FLOOR', islandPaving, shade)
  floor.mesh(scene, 'Promenade', road).freezeWorldMatrix()
  const signs = shader(scene, 'Typografie', 'PRINT', atlas)
  letters.mesh(scene, 'Schilder', signs).freezeWorldMatrix()
  const prints = (geo: Geo, style: Style, mat: typeof signs) => {
    if (!geo.pos.length) return
    const mesh = geo.mesh(scene, 'Beschriftung ' + style, mat)
    mesh.freezeWorldMatrix()
    dynamic.push({ mesh, tier: 1, style })
  }
  prints(beachLetters, 'island', signs)
  prints(cityLetters, 'urban', shader(scene, 'Reklame', 'PRINT', city.tex))
  road.isReady(scene.meshes.find((m) => m.material === road))
  signs.isReady(scene.meshes.find((m) => m.material === signs))
  const tags = streetArt(scene)
  prints(tags.prints, 'urban', shader(scene, 'Aufkleber', 'PRINT', tags.tex))
  // Only the tropical tables have a canopy. Everything at pavement level
  // remains in the same place so the current round may continue on a switch.
  const roofs = town.roofs
  const westRoofs = roofs.filter((roof) => !(roof.r === 1.954 && roof.h === 2.705))
  let detail = 1,
    look: Style = 'island'
  function setDetail(level: number) {
    detail = level
    mirror(detail)
    for (const { mesh, tier, style } of dynamic) mesh.setEnabled(detail >= tier && (!style || style === look))
  }
  function setLook(urban: boolean) {
    look = urban ? 'urban' : 'island'
    town.roofs = urban ? westRoofs : roofs
    alignBowl(urban)
    if (urban && !urbanPaving) urbanPaving = floorTex(scene, true)
    road.setTexture('tex', urban ? urbanPaving! : islandPaving)
    streets.setFloat('urbanLook', Number(urban))
    streetsInGlass.setFloat('urbanLook', Number(urban))
    glassMat.setFloat('urbanLook', Number(urban))
    setDetail(detail)
  }
  setLook(false)
  return {
    town,
    shade,
    setDetail,
    setLook,
    get detail() {
      return detail
    },
    get look() {
      return look
    },
    streets,
    streetsInGlass,
    animated: [skyMat, glassMat, streets, streetsInGlass, horizonMat],
  }
}
