import './style.css'
import './christmas.css'
import { Sound } from './sound'
import { paintBeach } from './loadBeach'
import './power.css'
import './touch.css'
import './menu.css'
import './pause.css'
import './manual.css'
import { Discovery } from './discovery'
import { heroes, characterName, nextHero, savedHero, type Hero } from './heroes'
import { TouchControls, coarse } from './touch'
import initJolt from 'jolt-physics'
import { paintTitle } from './title'
import { finishSigns } from './menuFinish'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene, clamp } from './geo'
import { Game, $ } from './game'
import { Cinema } from './render'
import { read, save, difficulties } from './preferences'
import { SandboxHUD } from './sandboxHUD'
import { Display } from './display'
import { relicMenu, helpStatus } from './powerHUD'
import { Banter } from './banter'
import { Wardrobe } from './wardrobe'
import { PhotoMode } from './photo'
import { eyeStep, widestStep } from './gameplayView'
import { harbourGuide } from './gameplayMap'
import { makeWorld } from './world'
import { loadVisitors } from './guestLevels'
import { prepareSurfaces } from './surfaces'
type State = 'boot' | 'menu' | 'play' | 'pause' | 'options' | 'photo'
const canvas = $('game') as HTMLCanvasElement
const field = (s: string) => $(s) as HTMLInputElement
function press(id: string, fn: () => void) {
  $(id).onclick = fn
}
function chosen(id: string, on: boolean) {
  $(id).classList.toggle('chosen', on)
  $(id).setAttribute('aria-pressed', String(on))
}
function pointer() {
  if (document.pointerLockElement || !canvas.requestPointerLock) return
  try {
    canvas.requestPointerLock()?.catch(() => {})
  } catch {}
}
function fullscreen(enter = !document.fullscreenElement) {
  if (enter === !!document.fullscreenElement) return
  try {
    if (enter) document.documentElement.requestFullscreen?.()?.catch(() => {})
    else document.exitFullscreen?.()?.catch(() => {})
  } catch {
    // Embedded pages and some mobile browsers only support windowed play.
  }
}
// Give the browser a paint before each substantial synchronous build,
// including when started from a file URL.
function stage(name: string, percent: number) {
  $('phase').textContent = name
  $('loadValue').textContent = percent + ' %'
  $('loadTrack').setAttribute('aria-valuenow', String(percent))
  $('loadTrack').style.setProperty('--step', percent + '%')
  return new Promise<void>((resolve) => setTimeout(resolve, 24))
}
async function boot() {
  const beach = $('loadBeach') as HTMLCanvasElement
  let winter = read('christmas', '1') !== '0'
  document.body.classList.toggle('christmas', winter)
  paintBeach(beach, winter)
  const tips = [
    'Halte <b>1</b> für zwei Schwünge und einen Rundschlag.',
    'Drücke im Sprung erneut die <b>Leertaste</b>, um Palmen und Fahrzeuge zu zerlegen.',
    'Halte die <b>linke Maustaste</b> für einen Kraftwurf. Grün zeigt den Treffer in den Bongkopf an.',
    'Drücke nach einem Stampfer <b>E</b>, um jemanden aus der Luft zu fangen.',
    'Jeder besiegte Gast zählt. Mit <b>22 Siegen</b> erreichst du deine letzte Form.',
  ]
  if (winter)
    tips.push(
      'Schau über den <b>Pier</b>. Hin und wieder fliegt dort ein Schlitten vorbei.',
      'Im Hauptmenü kannst du den <b>Weihnachtsmodus</b> jederzeit umschalten.',
    )
  $('loadTip').innerHTML = coarse()
    ? 'Links laufen, rechts umsehen. Halte <b>Werfen</b> und zieh zum Zielen.'
    : tips[Math.floor(Math.random() * tips.length)]
  const physics = initJolt()
  const surfaces = prepareSurfaces()
  await stage('Gäste und Schriften laden …', 3)
  await Promise.all([
    loadVisitors(),
    document.fonts.load('italic 900 92px "Barlow Condensed"'),
    document.fonts.load('700 94px Barlow'),
    document.fonts.load('400 50px Yellowtail'),
  ])
  const sound = new Sound()
  const title = $('title') as HTMLCanvasElement
  paintTitle(title, winter)
  finishSigns(document.body)
  const logo = $('loadLogo') as HTMLCanvasElement
  logo.width = title.width
  logo.height = title.height
  logo.getContext('2d')!.drawImage(title, 0, 0)
  logo.hidden = false
  document.querySelector<HTMLElement>('#loading .sun')!.hidden = true
  await stage('Küste aufbauen und Ton vorladen …', 8)
  const engine = new Engine(canvas, true, {
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
    antialias: true,
  })
  engine.setSize(Math.min(innerWidth, 1600), Math.min(innerHeight, 900))
  const scene = new Scene(engine)
  await surfaces
  const world = await makeWorld(scene, stage)
  await stage('Strandgäste und Figuren vorbereiten …', 61)
  world.christmas.set(winter, world.detail)
  const game = new Game(scene, world, await physics, sound)
  for (let i = 0; i < game.guests.length; i += 20) {
    await stage('Körper und Gelenke vorbereiten …', 65 + Math.round((11 * i) / game.guests.length))
    game.ragdolls.world.prepare(game.guests.slice(i, i + 20))
  }
  await stage('Schatten und Licht vorbereiten …', 77)
  const cinema = new Cinema(game)
  const display = new Display(engine, cinema)
  const photo = new PhotoMode(game, canvas)
  const hud = new SandboxHUD(game)
  const hints = new Discovery()
  const wardrobe = new Wardrobe(game)
  const banter = new Banter(game)
  let state: State = 'boot',
    previous: State = 'menu',
    fromPhoto: State = 'play'
  let sensitivity = 1,
    then = 0
  const touch = new TouchControls(
    game,
    canvas,
    () => state === 'play',
    () => sensitivity,
  )
  if (import.meta.env.DEV && location.search.includes('qa'))
    Object.assign(window, { qa: game, cinema, display })
  let locked = false,
    full = !!document.fullscreenElement
  function change(s: State) {
    touch.clear()
    if (state === 'photo') photo.exit()
    if (s !== 'play') {
      game.throws.cancel()
      hints.clear()
    }
    // Wall time only while actively playing. The capped simulation step also
    // drives slow motion, and must never be used for the displayed duration.
    if (state === 'play') game.played += Math.max(0, performance.now() - then) / 1000
    state = s
    document.body.dataset.state = s
    game.keys.clear()
    game.drag = false
    sound.playing = s === 'play'
    if (s === 'menu') sound.stopMusic()
    sound.update()
    then = performance.now()
    if (s === 'play') {
      canvas.focus()
      display.reset()
      void sound.init().catch((e) => console.warn('Ton konnte nicht starten', e))
      if (!touch.enabled) pointer()
      touch.draw()
    } else if (document.pointerLockElement) {
      // Ignore the delayed unlock event if the player resumes immediately.
      locked = false
      document.exitPointerLock()
    }
    if (s === 'photo') {
      photo.enter()
      canvas.focus()
    }
    if (s === 'pause' || s === 'options') {
      const banner = $(s === 'pause' ? 'pauseBeach' : 'manualBeach') as HTMLCanvasElement
      if (banner.dataset.winter !== String(winter)) {
        paintBeach(banner, winter, true)
        banner.dataset.winter = String(winter)
      }
    }
    if (s === 'pause') {
      relicMenu(game)
      $('photo').hidden = game.roll.active
      $('pausedMode').textContent = characterName[game.character] + ' · ' + difficulties[game.difficulty]
    }
    if (s === 'pause') $('resume').focus({ preventScroll: true })
    if (s === 'options')
      $('options').querySelector<HTMLElement>('.manualTabs .chosen')?.focus({ preventScroll: true })
    if (s !== 'play' && s !== 'photo') document.querySelector('.panel')?.scrollTo(0, 0)
  }
  let noticeTimer: number | undefined
  function skillNotice(visible: boolean, slot = 2) {
    window.clearTimeout(noticeTimer)
    $('skillNotice').hidden = !visible || slot !== 2
    $('moveHint').hidden = visible && slot === 2
    $('specialNotice').hidden = !visible || slot !== 3
    $('specialHint').hidden = visible && slot === 3
    if (visible) noticeTimer = window.setTimeout(() => skillNotice(false), 3000)
  }
  function select(hero: Hero) {
    skillNotice(false)
    game.character = hero
    for (const id of heroes) chosen(id, id === hero)
    save('hero', hero)
    hud.skill()
  }
  function cycleHero() {
    select(nextHero(game.character))
    if (state === 'play') game.say(characterName[game.character], 0.72)
  }
  function difficulty(tier: number) {
    const level = [0, 1, 2].includes(tier) ? tier : 1
    game.difficulty = level as 0 | 1 | 2
    $('difficultyName').textContent = difficulties[level]
    Array.from($('levelPips').children).forEach((el, i) => el.classList.toggle('lit', i <= level))
    $('difficulty').setAttribute('aria-label', 'Schwierigkeit ' + difficulties[level] + ' ändern')
    save('difficulty', String(level))
  }
  function shift(delta: number) {
    difficulty((game.difficulty + delta + 3) % 3)
  }
  function music() {
    const song = field('song').value
    sound.adaptive = song === 'auto'
    sound.song = song === 'auto' ? (winter ? 'snow' : 'beach') : song
    sound.update()
  }
  function mute(muted: boolean) {
    sound.muted = muted
    if (!muted && state === 'play') void sound.init().catch((e) => console.warn('Ton konnte nicht starten', e))
    field('soundOff').checked = muted
    $('sound').classList.toggle('muted', muted)
    $('sound').setAttribute('aria-pressed', String(muted))
    $('sound').title = (muted ? 'Ton an' : 'Ton aus') + ' (M)'
    sound.update()
    save('soundOff', String(+muted))
    if (state === 'play') game.say(muted ? 'Ton aus' : 'Ton an', 0.79, true)
  }
  function configure() {
    hints.enabled = field('hints').checked
    for (const id of ['music', 'effects', 'sensitivity', 'motion']) {
      const slider = field(id)
      const value = +slider.value
      slider.style.setProperty(
        '--level',
        ((value - Number(slider.min)) / (Number(slider.max) - Number(slider.min))) * 100 + '%',
      )
      slider.nextElementSibling!.textContent = value + ' %'
      slider.setAttribute('aria-valuetext', value + ' Prozent')
    }
    game.minimal = field('interfaceMode').value === 'minimal'
    $('hud').classList.toggle('minimal', game.minimal)
    display.showFps = field('showfps').checked
    field('menuQuality').value = field('quality').value
    display.configure(+field('quality').value)
    if (!display.showFps) $('fps').textContent = ''
    sensitivity = +field('sensitivity').value / 100
    game.motionScale = +field('motion').value / 100
    banter.enabled = field('banter').checked
    sound.vol = +field('music').value / 100
    sound.fx = +field('effects').value / 100
    music()
  }
  function start() {
    skillNotice(false)
    sound.reset()
    game.reset()
    hud.reset()
    banter.reset()
    // Request pointer lock before fullscreen consumes the start gesture.
    change('play')
    hints.start(game.first)
    fullscreen(true)
  }
  function home() {
    setCamera(true, true)
    sound.reset()
    game.reset()
    change('menu')
  }
  const pages = $('pages')
  const syncScroll = () => {
    $('scrollHelp').hidden = pages.scrollHeight - pages.clientHeight - pages.scrollTop < 5
  }
  const resizeHelp = new ResizeObserver(syncScroll)
  resizeHelp.observe(pages)
  for (const section of pages.children) resizeHelp.observe(section)
  pages.addEventListener('scroll', syncScroll)
  press('scrollHelp', () => pages.scrollBy({ top: pages.clientHeight * 0.8 }))
  for (const topic of document.querySelectorAll<HTMLDetailsElement>('#guideTopics details')) {
    topic.ontoggle = () => {
      if (topic.open && state === 'options') topic.scrollIntoView({ block: 'nearest' })
    }
  }
  function optionsTab(tab: 'controls' | 'guide' | 'option') {
    for (const key of ['controls', 'guide', 'option']) chosen(key + 'Tab', key === tab)
    $('helpContent').hidden = tab !== 'controls'
    $('guideContent').hidden = tab !== 'guide'
    $('optionContent').hidden = tab !== 'option'
    $('manualTitle').textContent =
      tab === 'controls' ? 'Spielhilfe' : tab === 'guide' ? 'Spielwelt' : 'Optionen'
    $('manualHero').textContent = 'Bong Beach · ' + characterName[game.character]
    $('sleighGuide').hidden = !winter
    pages.scrollTop = 0
    document.querySelector('.panel')?.scrollTo(0, 0)
    if (tab === 'controls') helpStatus(game, previous === 'pause' || previous === 'play')
    if (tab === 'guide') {
      for (const el of document.querySelectorAll<HTMLElement>('#guideTopics [data-touch]')) {
        el.dataset.key ??= el.textContent ?? ''
        el.textContent = touch.enabled ? el.dataset.touch! : el.dataset.key
      }
      harbourGuide(game)
    }
    $('backLabel').textContent =
      previous === 'play' ? (touch.enabled ? 'Weiterspielen' : 'Weiterspielen · H') : 'Zurück'
  }
  function options(help: boolean) {
    previous = state
    optionsTab(help ? 'controls' : 'option')
    change('options')
  }
  function takePhoto() {
    if (game.roll.active) return
    fromPhoto = state
    change('photo')
  }
  function setCamera(first: boolean, scroll = false) {
    game.first = first
    chosen('firstPerson', first)
    chosen('thirdPerson', !first)
    if (state === 'play') hints.dismissStart()
    // The menu keeps the character in view. reset() applies the selection before the first frame.
    if (state === 'play' && !scroll) {
      game.look = first ? 0.313 : 0.079
      game.say(first ? '1. Person · Ego-Sicht' : '3. Person · Verfolgerkamera', 0.95)
    }
  }
  press('firstPerson', () => setCamera(true))
  press('thirdPerson', () => setCamera(false))
  field('menuQuality').onchange = () => {
    const option = field('quality')
    option.value = field('menuQuality').value
    option.dispatchEvent(new Event('input'))
    field('menuQuality').blur()
  }
  press('start', start)
  press('again', start)
  press('exit', home)
  for (const hero of heroes) press(hero, () => select(hero))
  press('resume', () => change('play'))
  press('help', () => options(true))
  press('settings', () => options(false))
  press('pauseHelp', () => options(true))
  press('controlsTab', () => optionsTab('controls'))
  press('guideTab', () => optionsTab('guide'))
  press('optionTab', () => optionsTab('option'))
  press('back', () => change(previous))
  const festive = $('christmas')
  festive.setAttribute('aria-checked', String(winter))
  press('christmas', () => {
    winter = !winter
    save('christmas', String(+winter))
    festive.setAttribute('aria-checked', String(winter))
    document.body.classList.toggle('christmas', winter)
    paintTitle(title, winter)
    world.christmas.set(winter, world.detail, game)
    music()
    cinema.refreshReflections()
  })
  press('sound', () => mute(!sound.muted))
  press('fullscreen', () => fullscreen())
  $('padActions').addEventListener('pointerdown', (e) => {
    if (
      state === 'play' &&
      e.target instanceof Element &&
      e.target.closest('#tapHit,#tapPower,#tapDrop,#tapMoon,#tapSpecial')
    )
      hints.dismissStart()
  })
  press('tapPause', () => change('pause'))
  press('tapView', () => {
    if (!game.smoke) setCamera(!game.first)
  })
  press('tapSwap', () => {
    if (!game.smoke) cycleHero()
  })
  press('photo', takePhoto)
  press('leavePhoto', () => change(fromPhoto))
  press('difficulty', () => shift(1))
  press('easier', () => shift(-1))
  press('harder', () => shift(1))
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) field('motion').value = '0'
  for (const id of [
    'quality',
    'music',
    'effects',
    'sensitivity',
    'showfps',
    'interfaceMode',
    'song',
    'motion',
    'soundOff',
    'banter',
    'hints',
  ]) {
    const el = field(id),
      v = read(id)
    if (v) {
      if (el.type === 'checkbox') el.checked = v === '1'
      else if (!(el instanceof HTMLSelectElement) || Array.from(el.options).some((o) => o.value === v))
        el.value = v
    }
    el.oninput = () => {
      save(id, el.type === 'checkbox' ? String(+el.checked) : el.value)
      if (id === 'soundOff') mute(el.checked)
      configure()
    }
  }
  select(savedHero(read('hero'), read('leaf') === '1'))
  game.cam.thirdStep = clamp(Math.round(Number(read('zoom')) || 0), widestStep, eyeStep - 1)
  setCamera(true)
  difficulty(+read('difficulty', '1'))
  configure()
  display.apply()
  mute(field('soundOff').checked)
  sound.preload()
  window.addEventListener('resize', () => (display.pending = true))
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = locked
    locked = document.pointerLockElement === canvas
    if (locked && state !== 'play') document.exitPointerLock()
    // Native Escape can be consumed before the page receives keydown.
    if (wasLocked && !locked && state === 'play' && !touch.enabled) {
      change('pause')
      fullscreen(false)
    }
  })
  document.addEventListener('fullscreenchange', () => {
    const wasFull = full
    full = !!document.fullscreenElement
    display.pending = true
    if (wasFull && !full && state === 'play') change('pause')
  })
  const blur = () => {
    game.keys.clear()
    game.drag = false
    game.throws.cancel()
    if (state === 'play') change('pause')
  }
  window.addEventListener('blur', blur)
  engine.onContextLostObservable.add(() => {
    blur()
    $('recover').hidden = false
  })
  engine.onContextRestoredObservable.add(() => {
    cinema.refreshReflections()
    display.pending = true
    display.reset()
    $('recover').hidden = true
  })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) blur()
    if (sound.ctx) {
      if (document.hidden) void sound.ctx.suspend()
      else void sound.ctx.resume()
    }
  })

  // Physical codes keep Shift + number usable on both QWERTZ and QWERTY.
  const keyCode = (e: KeyboardEvent) => e.code.replace(/^Numpad([1-4])$/, 'Digit$1')
  window.addEventListener('keydown', (e) => {
    const k = keyCode(e)
    if (e.ctrlKey || e.metaKey || e.altKey || state === 'boot' || !$('recover').hidden) return
    if (state === 'play' || state === 'photo') {
      if (state === 'photo' && e.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(k)) return
      if (k !== 'Tab') e.preventDefault()
      game.keys.add(k)
    }
    if (e.repeat || (state === 'menu' && e.target instanceof HTMLSelectElement)) return
    if (state === 'menu' && wardrobe.active && wardrobe.key(k)) return
    if (k === 'KeyH' && state !== 'photo') {
      if (state === 'options') change(previous)
      else if (state === 'play' || state === 'pause' || state === 'menu') options(true)
      return
    }
    if (k === 'KeyC' && state === 'menu') {
      wardrobe.open()
      return
    }
    if (k === 'Escape' || k === 'KeyP') {
      if (k === 'Escape' && (state === 'play' || state === 'pause')) {
        // Browsers can send Escape, unlock the pointer, and leave fullscreen
        // in any order. Never let a second event resume this same pause.
        if (state === 'play') change('pause')
        fullscreen(false)
        return
      }
      if (state === 'play') change('pause')
      else if (state === 'options') change(previous)
      else if (state === 'pause') change('play')
      else if (state === 'photo') change(fromPhoto)
      return
    }
    if (k === 'KeyF') {
      if (state === 'play' && game.carried) game.rollJoint()
      return
    }
    if (k === 'KeyM') mute(!sound.muted)
    if (k === 'KeyB') {
      if (state === 'play' || state === 'pause') takePhoto()
      else if (state === 'photo') change(fromPhoto)
      return
    }
    if (state === 'photo') {
      photo.key(k)
      return
    }
    const canSwitch = state === 'menu' || (state === 'play' && !game.smoke)
    if (k === 'KeyV' && canSwitch) setCamera(!game.first)
    if ((k === 'Digit2' || k === 'Digit3') && state === 'menu') skillNotice(true, Number(k.slice(-1)))
    if (k === 'KeyQ' && canSwitch) {
      cycleHero()
    }
    if (state === 'menu' && k === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      start()
      return
    }
    if (state === 'pause' && ['Digit1', 'Digit2', 'Digit3'].includes(k)) {
      game.reign.choose(Number(k.slice(-1)))
      relicMenu(game)
      return
    }
    if (state !== 'play') return
    if (k === 'Space') game.smoke ? game.skip() : game.jump()
    if (k === 'KeyE') game.action()
    if (/^Digit[1-4]$/.test(k)) {
      hints.dismissStart()
      game.attack(Number(k.slice(-1)))
    }
    if (k === 'KeyR') game.reign.choose((game.reign.relic % 3) + 1)
    if (k === 'KeyG') game.throws.begin(k)
  })
  window.addEventListener('keyup', (e) => {
    game.keys.delete(keyCode(e))
    if (state === 'play') game.throws.release(e.code)
  })
  let wheelSum = 0,
    wheelTime = 0
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (state !== 'play' || game.smoke || e.ctrlKey || e.metaKey || !e.deltaY) return
      e.preventDefault()
      hints.dismissStart()
      const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1)
      if (e.timeStamp - wheelTime > 160 || Math.sign(delta) !== Math.sign(wheelSum)) wheelSum = 0
      wheelTime = e.timeStamp
      wheelSum += delta
      // A mouse detent advances exactly one stop. Accumulate small trackpad events.
      if (Math.abs(wheelSum) < 32) return
      const current = game.first ? eyeStep : game.cam.thirdStep
      const step = clamp(current - Math.sign(wheelSum), widestStep, eyeStep)
      wheelSum = 0
      if (step === current) return
      if (step < eyeStep) {
        game.cam.thirdStep = step
        save('zoom', String(step))
      }
      if (game.first !== (step === eyeStep)) setCamera(step === eyeStep, true)
    },
    { passive: false },
  )
  canvas.addEventListener('mousedown', (e) => {
    if (state !== 'play' || touch.enabled) return
    game.drag = true
    if (e.button === 0) {
      if (game.holding && !game.smoke) game.throws.begin('Left')
      else game.action()
    }
    if (e.button === 1) {
      e.preventDefault()
      game.throws.begin('Middle')
    }
    if (e.button === 2) {
      hints.dismissStart()
      if (game.carried) game.havoc.crush()
      else game.reign.push()
    }
    pointer()
  })
  canvas.oncontextmenu = (e) => e.preventDefault()
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) game.throws.release('Left')
    if (e.button === 1) game.throws.release('Middle')
    game.drag = false
  })
  window.addEventListener('mousemove', (e) => {
    if (
      state !== 'play' ||
      touch.enabled ||
      game.smoke ||
      (!game.drag && document.pointerLockElement !== canvas)
    )
      return
    game.yaw += clamp(e.movementX, -240, 240) * 0.0027 * sensitivity
    game.look = clamp(game.look + clamp(e.movementY, -240, 240) * 0.0026 * sensitivity, -1.12, 1.17)
  })
  await stage('Materialien und Spiegelungen laden …', 84)
  game.update(0, true)
  // Compile hidden first-person and impact passes during the loading screen.
  const warm = new Set()
  for (const mesh of scene.meshes) {
    const material = mesh.material
    const pass = material?.metadata?.pass
    if (!material || !['HAND', 'RUBBLE', 'FRAGMENT', 'BOWL'].includes(pass) || warm.has(pass)) continue
    warm.add(pass)
    material.isReady(mesh)
  }
  scene.render()
  await stage('Kamera ausrichten …', 93)
  await scene.whenReadyAsync()
  cinema.refreshReflections()
  scene.render()
  await stage('Bereit', 100)
  beach.width = beach.height = 1
  logo.width = logo.height = 1
  change('menu')
  engine.runRenderLoop(() => {
    const now = performance.now(),
      elapsed = now - then
    const playing = state === 'play',
      menu = state === 'menu'
    if (
      document.hidden ||
      (!display.pending &&
        ((menu && elapsed < 30) || (!menu && !playing && state !== 'photo' && elapsed < 193)))
    )
      return
    const dt = clamp(elapsed / 1000, 0, 0.077)
    then = now
    display.apply()
    if (playing) {
      game.played += elapsed / 1000
      display.frame(now)
      game.fx.impactWave(game.waveRadius, !!game.carried && !game.smoke, game.waveOrigin)
    }
    if (menu) wardrobe.update(dt)
    if (playing || menu) game.update(dt, menu)
    if (playing) {
      hud.refresh()
      hints.update(game, touch.enabled, elapsed / 1000)
      touch.draw()
    }
    if (photo.active) photo.update(dt)
    scene.render()
    if (playing) banter.draw()
    if (photo.active) photo.afterRender()
  })
}
boot().catch((error) => {
  console.error(error)
  $('phase').textContent = 'Das Spiel konnte nicht starten.'
  $('loadTrack').hidden = true
  $('error').textContent = /webgl|context|grafik/i.test(String(error))
    ? 'Prüfe, ob die Grafikbeschleunigung in deinem Browser aktiviert ist.'
    : String(error)
  $('retry').hidden = false
  press('retry', () => location.reload())
})
