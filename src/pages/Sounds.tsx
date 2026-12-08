import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Volume2, VolumeX } from 'lucide-react'
import { getPitch, getVolume, onSoundPlay, play, setPitch, setVolume, soundNames, type SoundName } from '../lib/sound'
import { useFeel } from '../lib/feel'
import Code from '../ui/Code'

const labels: Record<SoundName, string> = { tick: 'Tic', pop: 'Pop', on: 'Encender', off: 'Apagar', success: 'Éxito', error: 'Error', send: 'Enviar', whoosh: 'Barrido', lift: 'Levantar', drop: 'Soltar' }
const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const keyOf = (name: SoundName) => keys[soundNames.indexOf(name)]

const recipes: Record<SoundName, { line: string; note: string; cycles: number; ms: number; noisy?: boolean }> = {
  tick: { line: "tone(a, { f: 1900, to: 1200, d: 0.03, g: 0.08, type: 'triangle' })", note: 'Triángulo de 1900 a 1200 Hz en 30 ms.', cycles: 9, ms: 140 },
  pop: { line: 'tone(a, { f: 420, to: 880, d: 0.07, g: 0.2 })', note: 'Seno que sube de 420 a 880 Hz en 70 ms.', cycles: 5, ms: 220 },
  on: { line: 'tone(a, { f: 520, d: 0.06, g: 0.16 })\ntone(a, { f: 780, d: 0.09, t: 0.05, g: 0.16 })', note: 'Dos tonos ascendentes, 520 y 780 Hz.', cycles: 6, ms: 280 },
  off: { line: 'tone(a, { f: 700, d: 0.06, g: 0.14 })\ntone(a, { f: 440, d: 0.09, t: 0.05, g: 0.14 })', note: 'Dos tonos descendentes, 700 y 440 Hz.', cycles: 5, ms: 280 },
  success: { line: '[523, 659, 784, 1047].forEach((f, i) =>\n  tone(a, { f, d: 0.16, t: i * 0.06, g: 0.14 }))', note: 'Arpegio de do mayor en cuatro notas.', cycles: 8, ms: 520 },
  error: { line: "tone(a, { f: 220, to: 160, d: 0.14, g: 0.18, type: 'square' })\ntone(a, { f: 196, to: 140, d: 0.16, t: 0.11, g: 0.18, type: 'square' })", note: 'Dos ondas cuadradas graves y descendentes.', cycles: 4, ms: 480 },
  send: { line: 'noise(a, 0.22, 500, 4200, 0.1)\ntone(a, { f: 340, to: 1100, d: 0.18, g: 0.1 })', note: 'Ruido filtrado de 500 a 4200 Hz y un tono que sube.', cycles: 7, ms: 420, noisy: true },
  whoosh: { line: 'noise(a, 0.3, 2600, 300, 0.12)', note: 'Ruido con filtro de paso de banda que baja de 2600 a 300 Hz.', cycles: 12, ms: 460, noisy: true },
  lift: { line: "tone(a, { f: 300, to: 520, d: 0.08, g: 0.12, type: 'triangle' })", note: 'Triángulo corto que sube de 300 a 520 Hz.', cycles: 4, ms: 200 },
  drop: { line: 'tone(a, { f: 260, to: 120, d: 0.1, g: 0.22 })', note: 'Seno grave que cae de 260 a 120 Hz.', cycles: 3, ms: 260 },
}

type Hit = { name: SoundName; n: number }

function Scope({ hit }: { hit: Hit | null }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx || !hit) return
    const dpr = window.devicePixelRatio || 1
    const w = el.clientWidth, h = el.clientHeight
    el.width = w * dpr; el.height = h * dpr
    ctx.scale(dpr, dpr)
    ctx.strokeStyle = getComputedStyle(el).color
    ctx.lineWidth = 2; ctx.lineJoin = 'round'
    const { cycles, ms, noisy } = recipes[hit.name]
    const draw = (amp: number, phase: number) => {
      ctx.clearRect(0, 0, w, h)
      ctx.beginPath()
      for (let x = 0; x <= w; x += 2) {
        const p = x / w
        const env = Math.exp(-p * 2.4)
        const wave = noisy ? (Math.sin(p * cycles * 40 + phase) + Math.sin(p * 97 + phase * 1.7)) / 2 : Math.sin(p * cycles * Math.PI * 2 + phase)
        const y = h / 2 - wave * env * amp * (h / 2 - 6)
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    if (reduced) { draw(1, 0); return }
    const start = performance.now()
    let raf = 0
    const frame = (now: number) => {
      const t = now - start
      const amp = Math.exp((-t / ms) * 3)
      if (amp < 0.02) { ctx.clearRect(0, 0, w, h); return }
      draw(amp, -t / 28)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [hit, reduced])
  return (
    <div className="sound-scope">
      <canvas ref={canvas} role="img" aria-label="Osciloscopio de la señal del último sonido" />
      <span className="sound-last" role="status">{hit ? `ÚLTIMO: ${hit.name} [${keyOf(hit.name)}]` : 'ÚLTIMO: —'}</span>
    </div>
  )
}

export default function Sounds() {
  const [vol, setVol] = useState(() => Math.round(getVolume() * 100))
  const [pitch, setPitchState] = useState(() => getPitch())
  const { muted, toggleMuted } = useFeel()
  const [hit, setHit] = useState<Hit | null>(null)
  const [flash, setFlash] = useState<SoundName | null>(null)
  const [selected, setSelected] = useState<SoundName>('tick')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const lastFire = useRef({ name: '', at: 0 })
  const fire = useCallback((name: SoundName) => {
    lastFire.current = { name, at: Date.now() }
    setHit((h) => ({ name, n: (h?.n ?? 0) + 1 }))
  }, [])
  const press = useCallback((name: SoundName) => {
    play(name)
    fire(name)
    setSelected(name)
    setFlash(name)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setFlash(null), 260)
  }, [fire])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)) return
      const i = keys.indexOf(e.key)
      if (i >= 0 && soundNames[i]) press(soundNames[i])
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer.current) }
  }, [press])
  useEffect(() => onSoundPlay((name) => {
    if (lastFire.current.name === name && Date.now() - lastFire.current.at < 120) return
    fire(name)
  }), [fire])

  const recipe = recipes[selected]
  return (
    <section className="resource-page">
      <header className="hero hero-sm resource-hero">
        <span className="tag"><Volume2 size={14} /> Sonidos</span>
        <h1 className="display">{soundNames.length} sonidos que pesan cero bytes</h1>
        <p className="lead">Sonidos de interfaz sintetizados en tu navegador con osciladores y ruido filtrado. No necesitas descargar ningún archivo de audio.</p>
      </header>
      <div className="wrap">
        <section className="sound-board" aria-labelledby="sound-board-heading">
          <div className="sound-board-head">
            <div><h2 id="sound-board-heading">Estudio de sonidos</h2><p>Pulsa un pad o las teclas 1 a 0 para escucharlos.</p></div>
            <div className="sound-tools">
              <label className="knob-row" style={{ '--p': `${vol}%` } as React.CSSProperties}>
                <span>Volumen</span><output>{vol}%</output>
                <input type="range" min={0} max={100} value={vol} onChange={(e) => { setVol(+e.target.value); setVolume(+e.target.value / 100) }} />
              </label>
              <button type="button" aria-pressed={muted} className="btn btn-sm" onClick={toggleMuted}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}{muted ? 'Activar sonidos' : 'Silenciar todo'}</button>
            </div>
          </div>
          {muted && <div className="muted-banner" role="status"><span>Los sonidos están silenciados. Actívalos para escuchar cada tecla.</span><button type="button" className="btn btn-sm" onClick={toggleMuted}>Activar sonidos</button></div>}
          <Scope hit={hit} />
          <div className="pitch-row">
            <label className="knob-row" style={{ '--p': `${((pitch - 0.6) / 1) * 100}%` } as React.CSSProperties}>
              <span>Tono</span><output>{pitch.toFixed(2)}×</output>
              <input type="range" min={0.6} max={1.6} step={0.05} value={Math.min(1.6, Math.max(0.6, pitch))} onChange={(e) => { setPitchState(+e.target.value); setPitch(+e.target.value) }} />
            </label>
          </div>
          <div className="pad-matrix">
            {soundNames.map((n, i) => (
              <motion.button key={n} type="button" className="key-pad" data-hit={flash === n} data-selected={selected === n} aria-keyshortcuts={keys[i]} whileTap={{ scale: 0.95 }} onClick={() => press(n)}>
                <kbd aria-hidden>{keys[i]}</kbd>
                <span className="pad-bars" aria-hidden>
                  {Array.from({ length: 7 }, (_, b) => (
                    <motion.i key={b} animate={{ scaleY: flash === n ? 0.3 + ((b * 37 + i * 53) % 70) / 100 : 0.18 }} transition={{ type: 'spring', stiffness: 600, damping: 14, delay: b * 0.012 }} />
                  ))}
                </span>
                <span className="key-label">{labels[n]}</span>
                <code>{n}</code>
              </motion.button>
            ))}
          </div>
        </section>
        <div className="sheet">
          <div className="sheet-col">
            <h2 className="h3">Receta de «{selected}»</h2>
            <Code>{`play('${selected}')\n\n// ${recipe.note}\n${recipe.line}\n\n// Tono ×${pitch.toFixed(2)} · volumen ${vol} %`}</Code>
            <h2 className="h3">Uso</h2>
            <Code>{`import { play } from '@/lib/sound'\n\n<button onClick={() => play('success')}>Guardar</button>`}</Code>
          </div>
          <div className="sheet-col">
            <dl className="facts">
              <div><dt>Cuándo suena</dt><dd>Solo como respuesta a una acción del usuario: pulsar, soltar, confirmar. Nunca al cargar la página ni en bucle.</dd></div>
              <div><dt>Volumen</dt><dd>Los picos se mantienen por debajo de 0.22 de ganancia. Un sonido de interfaz debe oírse menos que una notificación del sistema.</dd></div>
              <div><dt>Silencio</dt><dd>La preferencia se guarda en el navegador y se respeta en todos los bloques. Ofrece siempre el interruptor a tus usuarios.</dd></div>
              <div data-accent><dt>Notas para el agente</dt><dd>Usa un sonido por interacción. "success" y "error" van solo en resultados, no en cada clic.</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}
