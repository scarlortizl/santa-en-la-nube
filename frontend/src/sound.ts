export type SoundSettings = {
  music: boolean
  effects: boolean
  muted: boolean
  musicLevel: number
  effectsLevel: number
}

const defaults: SoundSettings = {
  music: false,
  effects: true,
  muted: false,
  musicLevel: 36,
  effectsLevel: 68,
}
const storageKey = 'taller.sonido.v1'

export function loadSettings(): SoundSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    const settings = { ...defaults }
    for (const key of ['music', 'effects', 'muted'] as const)
      if (typeof saved[key] === 'boolean') settings[key] = saved[key]
    for (const key of ['musicLevel', 'effectsLevel'] as const)
      if (Number.isFinite(saved[key])) settings[key] = Math.min(100, Math.max(0, saved[key]))
    return settings
  } catch {
    return { ...defaults }
  }
}

const phrases = {
  open: [76, 81],
  close: [74, 69],
  success: [72, 76, 79],
  warning: [69, 65, 62],
  restore: [67, 72, 76, 79, 84],
  travel: [72, 79, 84],
  atlas: [55, 62, 67, 71, 74, 79, 86],
  flight: [67, 74, 79, 83],
}
export type Cue = keyof typeof phrases | 'click' | 'type' | 'turn'
const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12)
type Output = { ctx: AudioContext; music: GainNode; effects: GainNode; noise: AudioBuffer }

function createOutput(): Output {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const music = ctx.createGain(),
    effects = ctx.createGain()
  for (const bus of [music, effects]) {
    bus.gain.value = 0
    bus.connect(ctx.destination)
  }
  // Una única muestra de ruido, filtrada de forma diferente para cada textura.
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 2.4), ctx.sampleRate)
  const channel = noise.getChannelData(0)
  for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
  return { ctx, music, effects, noise }
}

function envelope(bus: GainNode, start: number, attack: number, length: number, level: number) {
  const node = bus.context.createGain()
  node.gain.setValueAtTime(0, start)
  node.gain.linearRampToValueAtTime(level, start + attack)
  node.gain.exponentialRampToValueAtTime(0.00001, start + length)
  node.connect(bus)
  return node
}

function tone(
  bus: GainNode,
  t: number,
  hz: number,
  level: number,
  duration: number,
  attack = 0.009,
  end = hz,
) {
  const source = bus.context.createOscillator()
  source.frequency.setValueAtTime(hz, t)
  if (hz !== end) source.frequency.exponentialRampToValueAtTime(end, t + duration)
  source.connect(envelope(bus, t, attack, duration, level))
  source.start(t)
  source.stop(t + duration)
}

function bell(bus: GainNode, t: number, midi: number, level: number, duration: number) {
  const hz = frequency(midi)
  tone(bus, t, hz, level, duration)
  tone(bus, t, hz * 2.007, level * 0.31, duration * 0.64, 0.004)
  tone(bus, t, hz * 3.012, level * 0.095, duration * 0.38, 0.003)
}

// El barrido de dos bandas forma el viento. Los mismos filtros, en ráfagas
// de pocos milisegundos, producen el crujido de la nieve y el golpe de una tecla.
function air(
  out: Output,
  t: number,
  duration: number,
  from: number,
  to: number,
  level: number,
  attack: number,
  resonance = 0.75,
) {
  const { ctx, noise, effects } = out
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  source.buffer = noise
  filter.type = 'bandpass'
  filter.Q.value = resonance
  filter.frequency.setValueAtTime(from, t)
  filter.frequency.exponentialRampToValueAtTime(to, t + duration * attack)
  filter.frequency.exponentialRampToValueAtTime(from * 0.8, t + duration)
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(level, t + duration * attack)
  gain.gain.linearRampToValueAtTime(0, t + duration)
  source.connect(filter).connect(gain).connect(effects)
  source.start(t, Math.random() * (noise.duration - duration), duration)
}

export class Soundtrack {
  private out?: Output
  private next = 0
  private index = 0
  private loop = 0
  private lastKey = -1
  private lastResult = -1
  private voice?: Promise<AudioBuffer | null>
  private enabled = true
  settings = loadSettings()

  unlock = () => {
    if (!this.enabled || this.settings.muted || (!this.settings.effects && !this.settings.music)) return
    try {
      if (!this.out) {
        this.out = createOutput()
        this.mix()
      }
      const ctx = this.out.ctx
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    } catch {
      // La aplicación sigue disponible si el navegador no ofrece Web Audio.
      this.enabled = false
    }
  }

  private queueMusic = () => {
    const { ctx, music } = this.out!
    const melody = [
      72, 76, 79, 83, 84, 79, 76, 74, 72, 79, 81, 84, 88, 86, 83, 79, 77, 81, 84, 88, 91, 88, 86, 81, 79, 83,
      86, 89, 91, 86, 83, 79,
    ]
    this.next = Math.max(this.next, ctx.currentTime)
    while (this.next < ctx.currentTime + 0.28) {
      bell(music, this.next, melody[this.index], 0.094, 1.75)
      if (this.index % 4 === 0)
        tone(music, this.next, frequency([48, 52, 45, 52, 41, 45, 43, 47][this.index / 4]), 0.078, 2.8, 0.16)
      this.index = (this.index + 1) % melody.length
      this.next += 0.39
    }
  }

  private mix() {
    if (!this.out) return
    const { music, effects, ctx } = this.out,
      s = this.settings
    const level = (enabled: boolean, n: number) => (enabled && !s.muted ? n / 100 : 0)
    const score = level(s.music, s.musicLevel)
    music.gain.setTargetAtTime(score, ctx.currentTime, 0.025)
    effects.gain.setTargetAtTime(level(s.effects, s.effectsLevel), ctx.currentTime, 0.008)
    if (score > 0 && !this.loop) {
      this.queueMusic()
      this.loop = window.setInterval(this.queueMusic, 125)
    } else if (!score && this.loop) {
      window.clearInterval(this.loop)
      this.loop = 0
    }
  }
  update(patch: Partial<SoundSettings>) {
    this.settings = { ...this.settings, ...patch }
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.settings))
    } catch {
      /* sesión privada */
    }
    this.unlock()
    this.mix()
  }

  loadLaugh = () => {
    const out = this.out
    if (!out) return
    this.voice ??= fetch('/jo-jo-jo.mp3')
      .then((r) => r.arrayBuffer())
      .then((buffer) => out.ctx.decodeAudioData(buffer))
      .catch(() => null)
    return this.voice
  }
  laugh = () => {
    const out = this.out
    let cancelled = false
    let source: AudioBufferSourceNode | undefined
    const start = out?.ctx.currentTime ?? 0
    if (out && this.settings.effects && !this.settings.muted) {
      void this.loadLaugh()?.then((buffer) => {
        if (cancelled || out.ctx.state === 'closed') return
        if (!buffer) {
          this.play('success')
          return
        }
        const offset = Math.max(0, out.ctx.currentTime - start)
        if (offset >= buffer.duration) return
        source = out.ctx.createBufferSource()
        source.buffer = buffer
        const gain = out.ctx.createGain()
        gain.gain.value = 0.68
        source.connect(gain).connect(out.effects)
        source.start(0, offset)
      })
    }
    return () => {
      cancelled = true
      source?.stop()
    }
  }
  play = (cue: Cue, room = 0) => {
    if (!this.out || this.settings.muted || !this.settings.effects || !this.settings.effectsLevel) return
    const out = this.out
    const { effects, ctx } = out
    const t = ctx.currentTime
    if (cue === 'type') {
      if (t - this.lastKey < 0.028) return
      this.lastKey = t
      const hz = 490 + Math.random() * 155
      air(out, t, 0.027, 950, 2150, 0.095, 0.09)
      tone(effects, t, hz, 0.068, 0.058, 0.002, hz * 0.55)
      tone(effects, t + 0.007, hz * 2.6, 0.02, 0.054, 0.003)
    } else if (cue === 'click') {
      const hz = 760 + Math.random() * 74
      tone(effects, t, hz, 0.13, 0.105, 0.003, hz * 1.28)
      tone(effects, t + 0.008, hz * 2.01, 0.047, 0.125, 0.003)
      air(out, t, 0.032, 1700, 2700, 0.091, 0.1)
    } else if (cue === 'turn') {
      air(out, t, 0.43, 385, 2000, 0.134, 0.39)
      bell(effects, t + 0.125, [72, 76, 79, 83][room] ?? 72, 0.073, 0.46)
    } else {
      if (cue === 'close' && t - this.lastResult < 0.32) return
      if (['success', 'warning', 'restore'].includes(cue)) this.lastResult = t
      if (cue === 'atlas' || cue === 'flight') {
        const intro = cue === 'atlas'
        air(out, t, intro ? 2.2 : 1.4, 120, 720, 0.31, 0.48)
        air(out, t + 0.22, 1.65, 400, 2900, 0.095, 0.56)
        tone(effects, t, frequency(intro ? 43 : 50), 0.096, 2.35, 0.47)
        phrases[cue].forEach((note, i) =>
          bell(effects, t + 0.29 + i * (intro ? 0.315 : 0.222), note, 0.078, 1.73),
        )
        return
      }
      if (cue === 'travel') {
        air(out, t, 2.34, 108, 470, 0.59, 0.52)
        air(out, t + 0.04, 1.72, 180, 920, 0.35, 0.58)
        air(out, t + 0.16, 1.64, 510, 4320, 0.18, 0.51)
        air(out, t + 0.24, 1.75, 310, 570, 0.47, 0.46, 16)
        air(out, t + 0.44, 1.67, 440, 800, 0.28, 0.51, 22)
        air(out, t + 1.03, 1.35, 235, 1610, 0.27, 0.42)
        air(out, t + 1.26, 1.02, 700, 3700, 0.11, 0.36)
        for (let i = 0; i < 42; i++)
          air(
            out,
            t + 0.13 + Math.random() * 1.27,
            0.048 + Math.random() * 0.08,
            650,
            2300 + Math.random() * 2300,
            0.032,
            0.22,
          )
      }
      const small = cue === 'open' || cue === 'close'
      const offset = cue === 'travel' ? 1.55 : 0.046
      phrases[cue].forEach((note, i) =>
        bell(
          effects,
          t + offset + i * (small ? 0.07 : 0.114),
          note,
          small ? 0.063 : cue === 'travel' ? 0.084 : 0.112,
          small ? 0.38 : 1.07,
        ),
      )
    }
  }

  dispose() {
    window.clearInterval(this.loop)
    this.loop = 0
    void this.out?.ctx.close()
    this.out = undefined
  }
}
