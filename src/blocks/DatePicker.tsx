import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { travel?: number }
const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

export default function DatePicker({ travel = 22 }: Props) {
  const { spring } = useFeel()
  const [today] = useState(() => new Date())
  const [view, setView] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [picked, setPicked] = useState(today)
  const [dir, setDir] = useState(1)
  const move = (d: number) => { setDir(d); setView(new Date(view.getFullYear(), view.getMonth() + d, 1)); play('tick') }
  const lead = (view.getDay() + 6) % 7 // la semana empieza en lunes
  const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  return (
    <div className="tb-date">
      <header>
        <button className="tb-icon-btn" aria-label="Mes anterior" onClick={() => move(-1)}><ChevronLeft size={15} /></button>
        <strong aria-live="polite">{months[view.getMonth()]} {view.getFullYear()}</strong>
        <button className="tb-icon-btn" aria-label="Mes siguiente" onClick={() => move(1)}><ChevronRight size={15} /></button>
      </header>
      <div className="tb-date-week" aria-hidden>{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="tb-date-clip">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={key(view)} className="tb-date-grid" custom={dir} variants={{ in: (d: number) => ({ x: d * travel, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d * -travel, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={spring}>
            {Array.from({ length: lead }, (_, i) => <span key={`p${i}`} />)}
            {Array.from({ length: count }, (_, i) => {
              const d = new Date(view.getFullYear(), view.getMonth(), i + 1), on = key(d) === key(picked)
              return (
                <button key={i} aria-pressed={on} data-today={key(d) === key(today)} aria-label={`${i + 1} de ${months[view.getMonth()]}`} onClick={() => { setPicked(d); play('pop') }}>
                  {on && <motion.i layoutId="tb-date-on" transition={spring} />}<span>{i + 1}</span>
                </button>
              )
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
