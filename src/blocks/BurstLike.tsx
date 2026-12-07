import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Heart } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { particles?: number; spread?: number }

export default function BurstLike({ particles = 10, spread = 44 }: Props) {
  const [on, setOn] = useState(false)
  const [count, setCount] = useState(128)
  const [burst, setBurst] = useState(0)
  const toggle = () => {
    if (!on) { play('pop'); setBurst((b) => b + 1) } else play('tick')
    setCount((c) => c + (on ? -1 : 1))
    setOn(!on)
  }
  return (
    <motion.button className="tb-like" data-on={on} aria-pressed={on} whileTap={{ scale: 0.92 }} onClick={toggle}>
      <span className="tb-like-icon">
        <motion.span key={String(on)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} style={{ display: 'inline-flex' }}>
          <Heart size={18} fill={on ? 'currentColor' : 'none'} />
        </motion.span>
        <AnimatePresence>
          {on && Array.from({ length: particles }, (_, i) => {
            const a = (i / particles) * Math.PI * 2
            return (
              <motion.i
                key={`${burst}-${i}`}
                initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                animate={{ x: Math.cos(a) * spread, y: Math.sin(a) * spread, scale: 0, opacity: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            )
          })}
        </AnimatePresence>
      </span>
      <span className="tb-like-count">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={count} initial={{ y: on ? 12 : -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: on ? -12 : 12, opacity: 0 }}>{count}</motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  )
}
