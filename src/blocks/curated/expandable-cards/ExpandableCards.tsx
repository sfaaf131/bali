// Adaptado de SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './ExpandableCards.css'

const cards = [
  { src: '/lab/mount.jpg', title: 'Cumbres', caption: 'Alpes, al amanecer' },
  { src: '/lab/flower.jpg', title: 'Floración', caption: 'Gotas sobre pétalos' },
  { src: '/lab/scratch-mountain.jpg', title: 'Paso nevado', caption: 'Nubes sobre el puerto' },
  { src: '/lab/butterfly.jpg', title: 'Monarca', caption: 'Alas blancas, vuelo corto' },
]

export function ExpandableCards() {
  const [open, setOpen] = useState(0)
  const reduce = useReducedMotion()
  return (
    <div className="cur-xc" role="group" aria-label="Galería expandible">
      {cards.map((c, i) => (
        <motion.button key={c.title} type="button" className="cur-xc-card" aria-expanded={open === i} onClick={() => setOpen(i)} animate={{ flexGrow: open === i ? 4 : 1 }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 30 }}>
          <img src={c.src} alt="" width="320" height="390" />
          <span className="cur-xc-scrim"><b>{c.title}</b><small>{c.caption}</small></span>
        </motion.button>
      ))}
    </div>
  )
}
