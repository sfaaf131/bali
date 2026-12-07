import { useState } from 'react'
import { motion } from 'motion/react'

type Props = { weeks?: number; stagger?: number }
const level = (w: number, d: number) => Math.floor((((Math.sin(w * 3.7 + d * 9.1) * 43758.5453) % 1) + 1) % 1 * 5)
const names = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

export default function Heatmap({ weeks = 16, stagger = 12 }: Props) {
  const [tip, setTip] = useState('Pasa el cursor por un día')
  return (
    <div className="tb-heat">
      <div className="tb-heat-grid" role="img" aria-label={`Actividad del agente en ${weeks} semanas`} style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }} onPointerLeave={() => setTip('Pasa el cursor por un día')}>
        {Array.from({ length: weeks * 7 }, (_, i) => {
          const d = i % 7, w = Math.floor(i / 7), l = level(w, d)
          return (
            <motion.i key={`${weeks}-${i}`} data-l={l} style={{ gridColumn: w + 1, gridRow: d + 1 }}
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: ((w + d) * stagger) / 1000 }}
              whileHover={{ scale: 1.5 }} onPointerEnter={() => setTip(`${l * 3} tareas · ${names[d]}, semana ${w + 1}`)} />
          )
        })}
      </div>
      <footer><span aria-live="polite">{tip}</span><span className="tb-heat-key">Menos {[0, 1, 2, 3, 4].map((l) => <i key={l} data-l={l} />)} Más</span></footer>
    </div>
  )
}
