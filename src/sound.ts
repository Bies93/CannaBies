import { clamp } from './geo'

const lossless = ['beach', 'night', 'rush']
const samples = [
  'pop',
  'latch',
  'bubble',
  'dash',
  'vortex',
  'impact',
  'combo',
  'jump',
  'sea',
  'wave',
  'ball',
  'gulls',
  'wood0',
  'wood1',
  'wood2',
  'step0',
  'step1',
  'step2',
  'panic0',
  'panic1',
  'panic2',
  'panic3',
  'panic4',
  'screamF',
  'screamM',
  'gaspF',
  'gaspM',
  'struggleF',
  'struggleM',
  'startleF',
  'startleM',
  'timber',
  'shatter',
  'steel',
  'fell',
  'awaken',
]

export class Sound {
  ctx?: AudioContext
  bank = new Map<string, AudioBuffer>()
  music?: GainNode
  effects?: GainNode
  sea?: GainNode
  private track?: { name: string; source: AudioBufferSourceNode; gain: GainNode }
  private requested?: string
  private loading?: AbortController
  muted = false
  playing = false
  vol = 0.34
  fx = 0.74
  song = 'beach'
  adaptive = true
  private finale = false
  private encoded = new Map<string, Promise<ArrayBuffer>>()
  private sample(name: string, signal?: AbortSignal) {
    const data = (window as Window & { CB_CLIPS?: Record<string, string> }).CB_CLIPS
    const src =
      data?.[name] ||
      './audio/' +
        name +
        (['crown', 'surge', 'snow'].includes(name) ? '.mp3' : lossless.includes(name) ? '.flac' : '.wav')
    return fetch(src, { signal }).then((r) => {
      if (!r.ok) throw Error('Ton fehlt ' + name)
      return r.arrayBuffer()
    })
  }
  // Prefetch without starting playback. Browsers unlock the actual mixer
  // with the first user gesture. Keep optional audio out of the boot barrier.
  preload() {
    if (this.muted || !this.fx || this.ctx || this.encoded.size) return
    for (const n of samples) {
      const request = this.sample(n)
      this.encoded.set(n, request)
      request.catch(() => this.encoded.delete(n))
    }
  }
  evolve(tier: number, bong: boolean) {
    const next = tier >= 3 || bong
    if (next === this.finale) return
    this.finale = next
    this.mix()
  }
  private foleyBank = new Map<string, AudioBuffer>()
  private count = 0
  private sources = new Set<AudioBufferSourceNode>()
  private quiet = 0
  private gullAt = 0
  async init() {
    if (this.muted) return
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    if (!window.AudioContext) return
    const ctx = (this.ctx = new AudioContext())
    // Keep the music, ambience and one-shot sounds independent, with headroom
    // for several screams, footsteps and an ability firing in the same frame.
    const ceiling = ctx.createDynamicsCompressor()
    ceiling.threshold.value = -8
    ceiling.knee.value = 9
    ceiling.ratio.value = 8
    ceiling.attack.value = 0.004
    ceiling.release.value = 0.19
    ceiling.connect(ctx.destination)
    this.effects = ctx.createGain()
    this.effects.gain.value = 0
    this.effects.connect(ceiling)
    this.music = ctx.createGain()
    this.music.gain.value = 0
    this.music.connect(ceiling)
    this.sea = ctx.createGain()
    this.sea.gain.value = 0.04
    this.sea.connect(this.effects)
    this.update()
    await ctx.resume()
    await Promise.all(
      samples.map(async (n) => {
        try {
          const bytes = await (this.encoded.get(n) ?? this.sample(n))
          this.encoded.delete(n)
          const b = await ctx.decodeAudioData(bytes)
          this.bank.set(n, b)
          if (n === 'sea') {
            const track = ctx.createBufferSource()
            track.buffer = b
            track.loop = true
            track.connect(this.sea!)
            track.start()
          }
        } catch (error) {
          console.warn(n, error)
        }
      }),
    )
  }
  shore(z: number) {
    if (!this.sea || !this.ctx) return
    const t = this.ctx.currentTime
    this.sea.gain.setTargetAtTime(0.052 + 0.39 * clamp((z - 4) / 15) ** 2, t, 0.34)
    if (z > 11 && t > this.gullAt && this.bank.has('gulls') && !this.muted) {
      this.play('gulls', 0.126, 0.95 + Math.random() * 0.13, (Math.random() - 0.5) * 1.25)
      this.gullAt = t + 14 + Math.random() * 11
    }
  }
  // Only decode the selected track. Keep the current loop audible until the
  // replacement is ready, then release the old PCM buffer after a short fade.
  private mix() {
    const ctx = this.ctx
    if (!ctx) return
    const name = this.muted || !this.vol ? undefined : this.adaptive && this.finale ? 'surge' : this.song
    if (name === this.requested || (name && !this.playing)) return
    this.requested = name
    this.loading?.abort()
    if (!name) {
      this.fadeOut()
      return
    }
    if (this.track?.name === name) return
    const { signal } = (this.loading = new AbortController())
    void this.sample(name, signal)
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((buffer) => {
        if (signal.aborted) return
        const gain = ctx.createGain(),
          source = ctx.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.connect(gain).connect(this.music!)
        gain.gain.value = 0
        gain.gain.linearRampToValueAtTime(
          name === 'snow' ? 0.85 : name === 'surge' ? 0.65 : name === 'crown' ? 0.86 : 1,
          ctx.currentTime + 0.68,
        )
        this.fadeOut()
        this.track = { name, source, gain }
        source.start()
      })
      .catch((error) => {
        if (!signal.aborted) {
          this.requested = undefined
          console.warn(name, error)
        }
      })
  }
  stopMusic() {
    this.requested = undefined
    this.loading?.abort()
    this.fadeOut()
  }
  private fadeOut() {
    if (!this.track || !this.ctx) return
    const { gain, source } = this.track,
      now = this.ctx.currentTime
    this.track = undefined
    const level = gain.gain.value
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(level, now)
    gain.gain.linearRampToValueAtTime(0, now + 0.68)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
    }
    source.stop(now + 0.7)
  }
  cue(kind: 'rise' | 'spirit' | 'eclipse' | 'cut' | 'briar') {
    // Reuse the game's Foley and impact layers on the player's effects bus.
    switch (kind) {
      case 'cut':
        this.play('dash', 0.54, 0.79)
        this.foley('ember', 0.86)
        break
      case 'briar':
        this.play('dash', 0.41, 1.42)
        this.play('wood2', 0.54, 0.52)
        this.foley('paper', 1.31)
        break
      case 'rise':
        this.play('awaken', 0.44, 1.22)
        this.play('combo', 0.79, 0.78)
        this.play('wave', 0.52, 1.24)
        break
      case 'spirit':
        this.play('wave', 0.59, 1.4)
        this.play('vortex', 0.53, 1.37)
        break
      case 'eclipse':
        this.play('impact', 0.63, 0.37)
        this.foley('ember', 1.14)
        break
    }
  }
  update() {
    const ctx = this.ctx
    if (!ctx) return
    this.mix()
    const t = ctx.currentTime
    this.music!.gain.cancelScheduledValues(t)
    this.music!.gain.setTargetAtTime(!this.muted && this.playing ? this.vol * 0.58 : 0, t, 0.09)
    this.effects!.gain.setTargetAtTime(!this.muted && this.playing ? this.fx * 0.75 : 0, t, 0.022)
    this.quiet = 0
  }
  reset() {
    for (const src of this.sources) src.stop()
    this.sources.clear()
  }
  // Short procedural transients share the effects bus and pause/reset semantics.
  foley(kind: 'paper' | 'splat' | 'ember', level = 1, pan = 0) {
    const ctx = this.ctx
    if (!ctx || !this.effects || this.muted || !this.playing || this.fx <= 0) return
    let buf = this.foleyBank.get(kind)
    if (!buf) {
      buf = this.makeFoley(ctx, kind)
      this.foleyBank.set(kind, buf)
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      stereo = ctx.createStereoPanner()
    source.buffer = buf
    source.playbackRate.value = 0.92 + Math.random() * 0.16
    gain.gain.value = level
    stereo.pan.value = clamp(pan, -1, 1)
    source.connect(gain).connect(stereo).connect(this.effects)
    this.sources.add(source)
    source.onended = () => {
      this.sources.delete(source)
      source.disconnect()
      gain.disconnect()
      stereo.disconnect()
    }
    source.start()
  }
  private makeFoley(ctx: AudioContext, kind: string) {
    const wet = kind === 'splat',
      paper = kind === 'paper'
    const duration = wet ? 0.38 : paper ? 0.78 : 0.96
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
    const out = buf.getChannelData(0)
    const decay = Math.exp(-330 / ctx.sampleRate)
    let low = 0,
      last = 0,
      pop = 0,
      phase = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / ctx.sampleRate,
        f = t / duration,
        noise = Math.random() * 2 - 1
      if (Math.random() < (wet ? 61 : paper ? 139 : 27) / ctx.sampleRate) pop = Math.random()
      pop *= decay
      low += (noise - low) * (wet ? 0.13 : 0.59)
      phase += (Math.PI * 2 * (89 + 255 * Math.exp(-27 * t) + 78 * pop)) / ctx.sampleRate
      out[i] = wet
        ? (0.32 * Math.sin(phase) * Math.exp(-23 * t) +
            low * (0.96 + pop) * Math.exp(-7 * t) +
            0.26 * Math.sin(3.9 * phase) * pop) *
          (1 - f)
        : ((low - last) * (0.13 + pop) + noise * 0.052) *
          Math.sin(Math.PI * f) *
          (paper ? 0.45 + 0.34 * Math.sin(32 * t) : 0.38)
      last = low
    }
    return buf
  }
  private envelopes = new WeakMap<AudioBuffer, Float32Array>()
  // Estimate the opening of the jaw from the original mono performance.
  // Cache a short envelope once per sample, also shared by pitched playback.
  private envelope(b: AudioBuffer) {
    const cached = this.envelopes.get(b)
    if (cached) return cached
    const pcm = b.getChannelData(0),
      bins = new Float32Array(Math.ceil(b.duration * 50))
    const span = Math.round(b.sampleRate / 50)
    for (let i = 0; i < bins.length; i++) {
      let total = 0
      const end = Math.min(pcm.length, (i + 1) * span)
      for (let j = i * span; j < end; j += 4) total += pcm[j] * pcm[j]
      bins[i] = clamp(Math.sqrt((4 * total) / span) * 4.6)
    }
    this.envelopes.set(b, bins)
    return bins
  }
  play(n: string, level = 1, rate = 1, pan = 0, track = false) {
    const ctx = this.ctx,
      b = this.bank.get(n)
    if (!ctx || !b || this.muted || !this.playing || this.fx <= 0) return
    if (this.count > 17 && level < 0.68) return
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      p = ctx.createStereoPanner()
    src.buffer = b
    src.playbackRate.value = rate
    gain.gain.value = level
    p.pan.value = clamp(pan, -1, 1)
    src.connect(gain).connect(p).connect(this.effects!)
    const t = ctx.currentTime
    if ((n === 'bubble' || n === 'vortex') && this.quiet < t) {
      this.quiet = t + (n === 'bubble' ? 1.8 : 1)
      const m = this.music!.gain
      m.cancelScheduledValues(t)
      m.setTargetAtTime(this.vol * 0.24, t, 0.075)
      m.setTargetAtTime(this.vol * 0.58, this.quiet, 0.24)
    }
    this.count++
    this.sources.add(src)
    src.onended = () => {
      this.sources.delete(src)
      this.count--
      src.disconnect()
      gain.disconnect()
      p.disconnect()
    }
    src.start()
    if (!track) return
    const amplitude = this.envelope(b)
    let stopped = false
    return {
      get done() {
        return stopped || ctx.currentTime - t >= b.duration / rate
      },
      get jaw() {
        return amplitude[Math.floor((ctx.currentTime - t) * rate * 50)] ?? 0
      },
      move(volume: number, bearing: number) {
        if (stopped) return
        p.pan.setTargetAtTime(clamp(bearing, -1, 1), ctx.currentTime, 0.042)
        gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.048)
      },
      fade() {
        if (stopped) return
        stopped = true
        gain.gain.cancelScheduledValues(ctx.currentTime)
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.011)
        src.stop(ctx.currentTime + 0.059)
      },
    }
  }
}
