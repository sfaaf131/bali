import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useFeel } from '../lib/feel'

// Simulates the active spring physics to plot its real response curve.
export function SpringCurve() {
  const { spring, springConfig } = useFeel()
  const { stiffness, damping, mass } = springConfig
  const reduced = useReducedMotion()
  const [run, setRun] = useState(0)
  const { path, settle } = useMemo(() => {
    let x = 0, v = 0, d = '', settle = 0
    const dt = 1 / 240, total = 1.1
    for (let t = 0; t <= total; t += dt) {
      const a = (-stiffness * (x - 1) - damping * v) / mass
      v += a * dt; x += v * dt
      if (Math.abs(x - 1) > 0.01) settle = t
      d += `${t === 0 ? 'M' : 'L'}${((t / total) * 260).toFixed(1)},${(96 - x * 64).toFixed(1)} `
    }
    return { path: d, settle }
  }, [stiffness, damping, mass])
  const shape = `${stiffness}-${damping}-${mass}`
  return (
    <div className="curve">
      <svg viewBox="0 0 260 110" preserveAspectRatio="none" aria-hidden>
        <line x1="0" x2="260" y1="32" y2="32" className="curve-target" />
        <motion.path key={shape} d={path} className="curve-line" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }} />
      </svg>
      <button type="button" className="curve-track" aria-label="Replay spring animation" onClick={() => setRun((r) => r + 1)}>
        <motion.span key={`${shape}-${run}`} className="curve-ball" initial={reduced ? false : { left: '0%' }} animate={{ left: 'calc(100% - 22px)' }} transition={spring} />
      </button>
      <dl className="curve-data">
        <div><dt>stiffness</dt><dd>{Math.round(stiffness)}</dd></div>
        <div><dt>damping</dt><dd>{Math.round(damping)}</dd></div>
        <div><dt>settles in</dt><dd>{Math.round(settle * 1000)} ms</dd></div>
      </dl>
    </div>
  )
}

