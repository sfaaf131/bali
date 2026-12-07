import { useState } from 'react'
import { motion } from 'motion/react'
import { play } from '../lib/sound'

type Props = { stagger?: number; rise?: number }
const text = 'Cada letra llega a su tiempo'

export default function SplitReveal({ stagger = 28, rise = 34 }: Props) {
  const [run, setRun] = useState(0)
  let k = 0
  return (
    <button className="tb-split" aria-label={text} onClick={() => { play('whoosh'); setRun((r) => r + 1) }}>
      <span key={run} aria-hidden>
        {text.split(' ').map((word, w) => (
          <span key={w} className="tb-split-word">
            {word.split('').map((ch) => {
              const i = k++
              return (
                <motion.i key={i} initial={{ y: rise, opacity: 0, rotate: 8 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 20, delay: (i * stagger) / 1000 }}>{ch}</motion.i>
              )
            })}
          </span>
        ))}
      </span>
      <small>Pulsa para repetir</small>
    </button>
  )
}
