import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { FEELS, useFeel } from '../lib/feel'
import { play, soundNames, type SoundName } from '../lib/sound'

// Simula el resorte activo para dibujar su curva real.
export function SpringCurve() {
  const { feel, spring } = useFeel()
  const reduced = useReducedMotion()
  const [run, setRun] = useState(0)
  const { path, settle } = useMemo(() => {
    const { stiffness, damping, mass } = FEELS[feel]
    let x = 0, v = 0, d = '', settle = 0
    const dt = 1 / 240, total = 1.1
    for (let t = 0; t <= total; t += dt) {
      const a = (-stiffness * (x - 1) - damping * v) / mass
      v += a * dt; x += v * dt
      if (Math.abs(x - 1) > 0.01) settle = t
      d += `${t === 0 ? 'M' : 'L'}${((t / total) * 260).toFixed(1)},${(96 - x * 64).toFixed(1)} `
    }
    return { path: d, settle }
  }, [feel])
  useEffect(() => setRun((r) => r + 1), [feel])
  return (
    <div className="curve">
      <svg viewBox="0 0 260 110" preserveAspectRatio="none" aria-hidden>
        <line x1="0" x2="260" y1="32" y2="32" className="curve-target" />
        <motion.path key={feel} d={path} className="curve-line" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }} />
      </svg>
      <div className="curve-track" onClick={() => setRun((r) => r + 1)}>
        <motion.span key={run} className="curve-ball" initial={reduced ? false : { left: '0%' }} animate={{ left: 'calc(100% - 22px)' }} transition={spring} />
      </div>
      <dl className="curve-data">
        <div><dt>rigidez</dt><dd>{FEELS[feel].stiffness}</dd></div>
        <div><dt>amortiguación</dt><dd>{FEELS[feel].damping}</dd></div>
        <div><dt>se asienta en</dt><dd>{Math.round(settle * 1000)} ms</dd></div>
      </dl>
    </div>
  )
}

const padLabels: Record<SoundName, string> = { tick: 'Tic', pop: 'Pop', on: 'Encender', off: 'Apagar', success: 'Éxito', error: 'Error', send: 'Enviar', whoosh: 'Barrido', lift: 'Levantar', drop: 'Soltar' }

export function SoundPads({ names = soundNames }: { names?: SoundName[] }) {
  const [hit, setHit] = useState<string | null>(null)
  return (
    <div className="pads">
      {names.map((n, i) => (
        <motion.button
          key={n} className="pad" data-hit={hit === n} whileTap={{ scale: 0.9 }}
          onClick={() => { play(n); setHit(n); setTimeout(() => setHit((h) => (h === n ? null : h)), 260) }}
        >
          <span className="pad-bars" aria-hidden>
            {Array.from({ length: 7 }, (_, b) => (
              <motion.i key={b} animate={{ scaleY: hit === n ? 0.3 + ((b * 37 + i * 53) % 70) / 100 : 0.18 }} transition={{ type: 'spring', stiffness: 600, damping: 14, delay: b * 0.012 }} />
            ))}
          </span>
          {padLabels[n]}
        </motion.button>
      ))}
    </div>
  )
}

const script = [
  { who: 'tú', text: 'agrega una caja de prompt con aprobación de comandos' },
  { who: 'mcp', text: 'tacto.buscar_bloques("prompt aprobación") → 2 resultados' },
  { who: 'mcp', text: 'tacto.obtener_bloque("prompt-box")' },
  { who: 'mcp', text: 'tacto.obtener_bloque("tool-approval")' },
  { who: 'ok', text: '2 bloques y 5 sonidos agregados en src/blocks' },
]

export function AgentTerminal() {
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setN((v) => (v >= script.length ? 0 : v + 1)), n >= script.length ? 3200 : n === 0 ? 700 : 900)
    return () => clearTimeout(t)
  }, [n])
  return (
    <div className="term" aria-label="Demostración de un agente instalando bloques">
      <div className="term-bar"><i /><i /><i /><span>agente — proyecto</span></div>
      <div className="term-body">
        {script.slice(0, n).map((l, i) => (
          <motion.p key={i} data-who={l.who} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
            <b>{l.who === 'tú' ? '›' : l.who === 'ok' ? '✓' : '·'}</b> {l.text}
          </motion.p>
        ))}
        {n < script.length && <span className="tb-caret" />}
      </div>
    </div>
  )
}
