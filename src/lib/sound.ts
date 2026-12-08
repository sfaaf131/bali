// Motor de sonidos de UI sintetizados con Web Audio. Sin archivos de audio.
export type SoundName =
  | 'tick' | 'pop' | 'on' | 'off' | 'success' | 'error' | 'send' | 'whoosh' | 'lift' | 'drop'

let ctx: AudioContext | null = null
const readStorage = (key: string) => { try { return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null } catch { return null } }
const writeStorage = (key: string, value: string) => { try { if (typeof window !== 'undefined') window.localStorage.setItem(key, value) } catch { /* almacenamiento no disponible */ } }
let muted = readStorage('tacto-muted') === '1'
let volume = 0.5
let pitch = 1
const listeners = new Set<(name: SoundName) => void>()

export const isMuted = () => muted
export const getVolume = () => volume
export const getPitch = () => pitch
export function setPitch(v: number) {
  pitch = Number.isFinite(v) ? Math.max(0.5, Math.min(1.8, v)) : 1
}
export function onSoundPlay(fn: (name: SoundName) => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
export function setMuted(v: boolean) {
  muted = v
  writeStorage('tacto-muted', v ? '1' : '0')
}
export function setVolume(v: number) {
  volume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5
}

function audio() {
  if (!ctx) {
    const Ctor = typeof window !== 'undefined' ? (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

type Tone = {
  f: number; to?: number; d: number; t?: number; g?: number; type?: OscillatorType
}

function tone(a: AudioContext, { f, to, d, t = 0, g = 0.2, type = 'sine' }: Tone) {
  const peak = Math.max(0.0001, g * volume)
  const hz = (v: number) => Math.max(40, Math.min(18000, v * pitch))
  const at = a.currentTime + t
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(hz(f), at)
  if (to) osc.frequency.exponentialRampToValueAtTime(hz(to), at + d)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + d)
  osc.connect(gain).connect(a.destination)
  osc.start(at)
  osc.stop(at + d + 0.02)
}

function noise(a: AudioContext, d: number, from: number, to: number, g = 0.12) {
  const peak = Math.max(0.0001, g * volume)
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = a.createBufferSource()
  src.buffer = buf
  const filter = a.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 1.2
  const hz = (v: number) => Math.max(80, Math.min(18000, v * pitch))
  filter.frequency.setValueAtTime(hz(from), a.currentTime)
  filter.frequency.exponentialRampToValueAtTime(hz(to), a.currentTime + d)
  const gain = a.createGain()
  gain.gain.setValueAtTime(peak, a.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d)
  src.connect(filter).connect(gain).connect(a.destination)
  src.start()
}

const recipes: Record<SoundName, (a: AudioContext) => void> = {
  tick: (a) => tone(a, { f: 1900, to: 1200, d: 0.03, g: 0.08, type: 'triangle' }),
  pop: (a) => tone(a, { f: 420, to: 880, d: 0.07, g: 0.2 }),
  on: (a) => { tone(a, { f: 520, d: 0.06, g: 0.16 }); tone(a, { f: 780, d: 0.09, t: 0.05, g: 0.16 }) },
  off: (a) => { tone(a, { f: 700, d: 0.06, g: 0.14 }); tone(a, { f: 440, d: 0.09, t: 0.05, g: 0.14 }) },
  success: (a) => [523, 659, 784, 1047].forEach((f, i) => tone(a, { f, d: 0.16, t: i * 0.06, g: 0.14 })),
  error: (a) => { tone(a, { f: 220, to: 160, d: 0.14, g: 0.18, type: 'square' }); tone(a, { f: 196, to: 140, d: 0.16, t: 0.11, g: 0.18, type: 'square' }) },
  send: (a) => { noise(a, 0.22, 500, 4200, 0.1); tone(a, { f: 340, to: 1100, d: 0.18, g: 0.1 }) },
  whoosh: (a) => noise(a, 0.3, 2600, 300, 0.12),
  lift: (a) => tone(a, { f: 300, to: 520, d: 0.08, g: 0.12, type: 'triangle' }),
  drop: (a) => tone(a, { f: 260, to: 120, d: 0.1, g: 0.22 }),
}

let hushed = false
// Ejecuta algo sin sonido: los demos que se abren solos no deben sonar.
export function quiet(fn: () => void) { hushed = true; try { fn() } finally { hushed = false } }

export function play(name: SoundName) {
  if (hushed || muted || volume <= 0) return
  // Sin un gesto previo el navegador bloquea el audio: los demos que arrancan solos quedan en silencio.
  if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) return
  try {
    const a = audio()
    if (a) {
      recipes[name](a)
      listeners.forEach((fn) => fn(name))
    }
  } catch { /* sin audio disponible */ }
}

export const soundNames = Object.keys(recipes) as SoundName[]
