// Copyright (c) 2024 Eduardo Calvo (MIT)
import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './AppleInvites.css'

const cards = [
  { src: '/lab/scratch-mountain.jpg', title: '2.0 Launch', when: 'Fri 12 · 6:00 PM' },
  { src: '/lab/mount.jpg', title: 'Design session', when: 'Sat 13 · 11:30 AM' },
  { src: '/lab/flower.jpg', title: 'Live demo', when: 'Sun 14 · 5:00 PM' },
]

export function AppleInvites() {
  const [order, setOrder] = useState([0, 1, 2])
  const root = useRef<HTMLDivElement>(null)
  const focusFront = useRef(false)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (!focusFront.current) return
    focusFront.current = false
    root.current?.querySelector<HTMLElement>('.cur-inv-card[tabindex="0"]')?.focus()
  }, [order])
  const cycle = () => {
    focusFront.current = true
    setOrder(([first, ...rest]) => [...rest, first])
  }
  return (
    <div className="cur-inv" ref={root}>
      {cards.map((c, i) => {
        const depth = order.indexOf(i)
        const front = depth === 0
        const fan = [0, 1, 2][depth]
        return (
          <motion.button key={c.title} type="button" className="cur-inv-card" tabIndex={front ? 0 : -1} aria-hidden={!front || undefined} aria-label={front ? `${c.title} ${c.when} — press to see the next invite` : undefined} onClick={front ? cycle : undefined}
            animate={{ rotate: [0, -7, 7][fan], x: [0, -26, 26][fan], y: fan * -6, scale: 1 - fan * 0.04, zIndex: 3 - fan }} transition={reduce ? { duration: 0 } : undefined}>
            <img decoding="async" src={c.src} alt="" width="320" height="390" />
            <span className="cur-inv-glass"><b>{c.title}{' '}</b><small>{c.when}</small></span>
          </motion.button>
        )
      })}
    </div>
  )
}
