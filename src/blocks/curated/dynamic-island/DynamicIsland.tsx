// Basado en SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { SVGProps } from 'react'
import './DynamicIsland.css'

const icon = (d: string) => function Icon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" {...props}><path d={d} /></svg>
}
const Music2 = icon('M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z')
const Pause = icon('M7 4v16M17 4v16')
const Phone = icon('M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z')
const PhoneOff = icon('M8 3h8v18H8ZM11 18h2')
const Play = icon('M7 4v16l13-8Z')
const Timer = icon('M12 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 11v4M9 3h6')

const modes = [['idle', 'Reposo'], ['call', 'Llamada'], ['timer', 'Temporizador'], ['music', 'Música']] as const
type Mode = (typeof modes)[number][0]
const size: Record<Mode, { w: number; h: number }> = { idle: { w: 132, h: 38 }, call: { w: 290, h: 64 }, timer: { w: 220, h: 56 }, music: { w: 330, h: 72 } }
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export function DynamicIsland() {
  const [mode, setMode] = useState<Mode>('music')
  const [seconds, setSeconds] = useState(12)
  const [playing, setPlaying] = useState(true)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (mode !== 'call' && mode !== 'timer') return
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [mode])
  const pick = (m: Mode) => { setMode(m); setSeconds(m === 'timer' ? 272 : 12) }
  return (
    <div className="cur-island">
      <div className="cur-island-stage">
        <motion.div className="cur-island-pill" animate={size[mode]} transition={reduce ? { duration: 0 } : undefined} data-mode={mode}>
          <motion.div key={mode} className="cur-island-body" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduce ? 0 : 0.22, delay: reduce ? 0 : 0.08 }}>
            {mode === 'idle' && <span className="cur-island-dot" aria-hidden />}
            {mode === 'call' && (<>
              <img decoding="async" src="/crowd/four.jpg" alt="" width="36" height="36" className="cur-island-avatar" />
              <span className="cur-island-text"><b>Ines</b><small>Llamada · {clock(seconds)}</small></span>
              <button type="button" className="cur-island-end" aria-label="Colgar" onClick={() => pick('idle')}><PhoneOff size={15} aria-hidden /></button>
            </>)}
            {mode === 'timer' && (<>
              <Timer size={18} aria-hidden className="cur-island-accent" />
              <span className="cur-island-text"><b>{clock(seconds)}</b><small>Temporizador</small></span>
            </>)}
            {mode === 'music' && (<>
              <img decoding="async" src="/lab/mount.jpg" alt="" width="44" height="44" className="cur-island-cover" />
              <span className="cur-island-text"><b>Altos nevados</b><small>Álbum de montaña</small></span>
              <span className="cur-island-eq" data-paused={!playing} aria-hidden><i /><i /><i /><i /></span>
              <button type="button" className="cur-island-play" aria-label={playing ? 'Pausar' : 'Reproducir'} aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}</button>
            </>)}
          </motion.div>
        </motion.div>
      </div>
      <div className="cur-island-modes" role="radiogroup" aria-label="Modo de la isla">
        {modes.map(([m, label]) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => pick(m)}>
            {m === 'call' && <Phone size={13} aria-hidden />}{m === 'timer' && <Timer size={13} aria-hidden />}{m === 'music' && <Music2 size={13} aria-hidden />}{label}
          </button>
        ))}
      </div>
    </div>
  )
}
