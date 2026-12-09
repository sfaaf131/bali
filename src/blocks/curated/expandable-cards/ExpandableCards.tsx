// Adapted from SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './ExpandableCards.css'

const cards = [
  { src: '/lab/mount.jpg', title: 'Summits', caption: 'Alps at dawn' },
  { src: '/lab/flower.jpg', title: 'Bloom', caption: 'Drops on petals' },
  { src: '/lab/scratch-mountain.jpg', title: 'Snowy Pass', caption: 'Clouds over the pass' },
  { src: '/lab/butterfly.jpg', title: 'Monarch', caption: 'White wings, short flight' },
]

export function ExpandableCards() {
  const [open, setOpen] = useState(0)
  const reduce = useReducedMotion()
  return (
    <div className="cur-xc" role="group" aria-label="Expandable gallery">
      {cards.map((c, i) => (
        <motion.button key={c.title} type="button" className="cur-xc-card" initial={false} aria-expanded={open === i} onClick={() => setOpen(i)} animate={{ flexGrow: open === i ? 4 : 1 }} transition={reduce ? { duration: 0 } : undefined}>
          <img decoding="async" src={c.src} alt="" width="320" height="390" />
          <span className="cur-xc-scrim"><b>{c.title}</b><small>{c.caption}</small></span>
        </motion.button>
      ))}
    </div>
  )
}
