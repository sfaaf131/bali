// Adaptado de SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './AppleInvites.css'

const cards = [
  { src: '/lab/scratch-mountain.jpg', title: 'Lanzamiento 2.0', when: 'Vie 12 · 18:00' },
  { src: '/lab/mount.jpg', title: 'Sesión de diseño', when: 'Sáb 13 · 11:30' },
  { src: '/lab/flower.jpg', title: 'Demo en vivo', when: 'Dom 14 · 17:00' },
]

export function AppleInvites() {
  const [order, setOrder] = useState([0, 1, 2])
  const reduce = useReducedMotion()
  const cycle = () => setOrder(([first, ...rest]) => [...rest, first])
  return (
    <div className="cur-inv">
      {cards.map((c, i) => {
        const depth = order.indexOf(i)
        const front = depth === 0
        const fan = [0, 1, 2][depth]
        return (
          <motion.button key={c.title} type="button" className="cur-inv-card" tabIndex={front ? 0 : -1} aria-hidden={!front || undefined} aria-label={front ? `${c.title}, ${c.when}. Pulsa para ver la siguiente invitación` : undefined} onClick={front ? cycle : undefined}
            animate={{ rotate: [0, -7, 7][fan], x: [0, -26, 26][fan], y: fan * -6, scale: 1 - fan * 0.04, zIndex: 3 - fan }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 26 }}>
            <img src={c.src} alt="" width="320" height="390" />
            <span className="cur-inv-glass"><b>{c.title}</b><small>{c.when}</small></span>
          </motion.button>
        )
      })}
    </div>
  )
}
