import { useState } from 'react'
import { motion } from 'motion/react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { drawMs?: number }
const seed = [{ id: 1, text: 'Correr las pruebas', done: true }, { id: 2, text: 'Revisar el diff', done: false }, { id: 3, text: 'Avisar al equipo', done: false }]

export default function Checklist({ drawMs = 220 }: Props) {
  const { spring } = useFeel()
  const [items, setItems] = useState(seed)
  const left = items.filter((i) => !i.done).length
  const toggle = (id: number) => setItems((list) => list.map((i) => {
    if (i.id !== id) return i
    play(i.done ? 'off' : list.filter((x) => !x.done).length === 1 ? 'success' : 'on')
    return { ...i, done: !i.done }
  }))
  return (
    <div className="tb-check">
      <header><strong>Antes de publicar</strong><span aria-live="polite">{left ? `Faltan ${left}` : 'Todo listo'}</span></header>
      {items.map((i) => (
        <label key={i.id} data-done={i.done}>
          <input type="checkbox" checked={i.done} onChange={() => toggle(i.id)} />
          <motion.span className="tb-check-box" animate={{ scale: i.done ? [1, 0.82, 1] : 1 }} transition={{ duration: 0.25 }}>
            <svg viewBox="0 0 16 16" aria-hidden><motion.path d="M3.5 8.5l3 3 6-7" initial={false} animate={{ pathLength: i.done ? 1 : 0, opacity: i.done ? 1 : 0 }} transition={{ duration: drawMs / 1000 }} /></svg>
          </motion.span>
          <span className="tb-check-text">{i.text}<motion.i animate={{ scaleX: i.done ? 1 : 0 }} transition={spring} /></span>
        </label>
      ))}
    </div>
  )
}
