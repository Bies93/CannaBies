import type { Engine } from '@babylonjs/core/Engines/engine'
import type { Cinema } from './render'
import { $ } from './game'
const levels = ['Auto', 'Schwach', 'Mittel', 'Hoch']
// Start with the full artwork. Lower the pixel budget before dropping shadows.
// Separate thresholds and a cooldown keep a busy street from switching every second.
const budgets = [
  [1, 800],
  [1, 960],
  [2, 1040],
  [2, 1280],
  [3, 1120],
  [3, 1360],
  [3, 1664],
  [3, 1920],
  [3, 2304],
]
export class Display {
  quality = -1
  showFps = false
  private auto = budgets.length - 1
  private since = 0
  private frames = 0
  private slow = 0
  private fast = 0
  private calm = 0
  pending = true
  constructor(
    private engine: Engine,
    private cinema: Cinema,
  ) {}
  configure(q: number) {
    if (q === this.quality) return
    this.quality = q
    this.slow = this.fast = 0
    if (q === 0) this.auto = matchMedia('(pointer:coarse)').matches ? 3 : budgets.length - 1
    this.pending = true
    this.reset()
  }
  reset() {
    this.since = performance.now()
    this.frames = 0
    this.calm = 1
  }
  apply() {
    if (!this.pending) return
    this.pending = false
    this.resize()
  }
  private resize() {
    const engine = this.engine
    const w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight)
    const [detail, cap] = this.quality ? [this.quality, [0, 960, 1536, 3200][this.quality]] : budgets[this.auto]
    const factor = Math.min(
      this.quality === 3
        ? Math.max(1.34, devicePixelRatio)
        : this.quality === 1
          ? 1
          : Math.max(1, devicePixelRatio),
      cap / Math.max(w, h * 1.61),
    )
    engine.setSize(Math.round(w * factor), Math.round(h * factor))
    this.cinema.setLevel(detail)
  }
  frame(now: number) {
    this.frames++
    if (now - this.since < 1333) return
    const fps = (this.frames * 1000) / (now - this.since)
    const engine = this.engine
    $('fps').textContent = this.showFps
      ? Math.round(fps) +
        ' FPS · ' +
        engine.getRenderWidth() +
        '×' +
        engine.getRenderHeight() +
        ' · ' +
        levels[this.cinema.detail]
      : ''
    this.since = now
    this.frames = 0
    if (this.quality) return
    if (this.calm > 0) {
      this.calm--
      return
    }
    // Spend the remaining resolution budget before giving up material detail,
    // contact shadows and bloom on machines comfortable around 24 fps.
    const changesDetail = this.auto > 0 && budgets[this.auto - 1][0] < budgets[this.auto][0]
    this.slow = fps < (changesDetail ? 21 : 26) ? this.slow + 1 : 0
    this.fast = fps > 45 ? this.fast + 1 : 0
    if (this.slow >= 2 && this.auto > 0) {
      const before = engine.getRenderWidth()
      do {
        this.auto--
        this.resize()
      } while (
        this.auto > 0 &&
        engine.getRenderWidth() === before &&
        budgets[this.auto][0] === budgets[this.auto + 1][0]
      )
      this.reset()
      this.slow = 0
    } else if (this.fast >= 6 && this.auto < budgets.length - 1) {
      this.auto++
      this.resize()
      this.reset()
      this.fast = 0
    }
  }
}
