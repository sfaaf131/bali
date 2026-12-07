import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { rise?: number }
const items = [
  ['¿Qué puede ejecutar el agente?', 'Solo los comandos de la lista permitida. Todo lo demás pide aprobación.'],
  ['¿Dónde se guardan los cambios?', 'En una rama aparte. Nada llega a main sin un pull request.'],
  ['¿Puedo detenerlo a mitad de tarea?', 'Sí. Detener conserva lo hecho y deja el plan donde quedó.'],
]

export default function Accordion({ rise = 8 }: Props) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="tb-acc">
      {items.map(([q, a], i) => (
        <div key={q} data-open={open === i}>
          <button aria-expanded={open === i} onClick={() => { setOpen(open === i ? null : i); play(open === i ? 'off' : 'on') }}>
            {q}<motion.span animate={{ rotate: open === i ? 45 : 0 }}><Plus size={15} /></motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                <motion.p initial={{ y: rise }} animate={{ y: 0 }} exit={{ y: rise }}>{a}</motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  )
}
