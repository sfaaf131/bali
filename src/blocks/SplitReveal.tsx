import { useState } from 'react'
import { motion } from 'motion/react'
import { play } from '../lib/sound'

type Props = { stagger?: number; rise?: number }
const text = 'Cada letra llega a su tiempo'
const words = text.split(' ').map((word, w, all) => ({ word, w, start: all.slice(0, w).reduce((n, x) => n + x.length, 0) }))

export default function SplitReveal({ stagger = 28, rise = 34 }: Props) {
  const [run, setRun] = useState(0)
  return (
    <button className="tb-split" aria-label={text} onClick={() => { play('whoosh'); setRun((r) => r + 1) }}>
      <span key={run} aria-hidden>
        {words.map(({ word, w, start }) => (
          <span key={w} className="tb-split-word">
            {word.split('').map((ch, c) => {
              const i = start + c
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
