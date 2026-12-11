import { useState } from 'react'
import { motion } from 'motion/react'
import { play } from '../lib/sound'

type Props = { hue?: number; size?: number }
const states = ['Idle', 'Listening', 'Thinking', 'Speaking'] as const

const moves = [
  { scale: [1, 1.03, 1], duration: 4 },
  { scale: [1, 1.12, 0.98, 1.08, 1], duration: 1.4 },
  { scale: [1, 0.94, 1], duration: 1.1 },
  { scale: [1, 1.16, 1.02, 1.2, 0.98, 1], duration: 0.9 },
]

export default function VoiceOrb({ hue = 18, size = 132 }: Props) {
  const [i, setI] = useState(0)
  const m = moves[i]
  const blob = (h: number, l: number) => `hsl(${(hue + h) % 360} 95% ${l}%)`
  return (
    <div className="tb-orb-wrap">
      <motion.button
        type="button"
        className="tb-orb"
        style={{ width: size, height: size }}
        aria-label={`Voice agent: ${states[i]}. Press to change state`}
        whileTap={{ scale: 0.94 }}
        onClick={() => { play(i === 3 ? 'off' : 'on'); setI((i + 1) % states.length) }}
      >
        <motion.span className="tb-orb-core" animate={{ scale: m.scale }} transition={{ duration: m.duration, repeat: Infinity, ease: 'easeInOut' }}>
          <motion.i style={{ background: blob(0, 58) }} animate={{ x: ['-18%', '14%', '-18%'], y: ['-12%', '16%', '-12%'] }} transition={{ duration: i === 2 ? 1.6 : 5, repeat: Infinity, ease: 'easeInOut' }} />
          <motion.i style={{ background: blob(40, 62) }} animate={{ x: ['20%', '-16%', '20%'], y: ['14%', '-18%', '14%'] }} transition={{ duration: i === 2 ? 1.9 : 6, repeat: Infinity, ease: 'easeInOut' }} />
          <motion.i style={{ background: blob(300, 60) }} animate={{ x: ['-6%', '10%', '-6%'], y: ['22%', '-8%', '22%'] }} transition={{ duration: i === 2 ? 1.3 : 7, repeat: Infinity, ease: 'easeInOut' }} />
        </motion.span>
        {i === 1 && <motion.span className="tb-orb-ring" initial={{ scale: 1, opacity: 0.5 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }} />}
      </motion.button>
      <motion.span key={i} className="tb-orb-label" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{states[i]}</motion.span>
    </div>
  )
}
