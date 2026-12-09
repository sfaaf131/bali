// Adaptado de SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Music2, Pause, Phone, PhoneOff, Play, Timer } from 'lucide-react'
import './DynamicIsland.css'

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
        <motion.div className="cur-island-pill" animate={size[mode]} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 30 }} data-mode={mode}>
          <motion.div key={mode} className="cur-island-body" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduce ? 0 : 0.22, delay: reduce ? 0 : 0.08 }}>
            {mode === 'idle' && <span className="cur-island-dot" aria-hidden />}
            {mode === 'call' && (<>
              <img src="/crowd/four.jpg" alt="" width="36" height="36" className="cur-island-avatar" />
              <span className="cur-island-text"><b>Ines</b><small>Llamada · {clock(seconds)}</small></span>
              <button type="button" className="cur-island-end" aria-label="Colgar" onClick={() => pick('idle')}><PhoneOff size={15} aria-hidden /></button>
            </>)}
            {mode === 'timer' && (<>
              <Timer size={18} aria-hidden className="cur-island-accent" />
              <span className="cur-island-text"><b>{clock(seconds)}</b><small>Temporizador</small></span>
            </>)}
            {mode === 'music' && (<>
              <img src="/lab/mount.jpg" alt="" width="44" height="44" className="cur-island-cover" />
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
