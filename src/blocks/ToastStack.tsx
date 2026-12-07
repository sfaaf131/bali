import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { max?: number; gap?: number }
const texts = ['Despliegue listo en producción', 'Rama actualizada con main', '3 pruebas nuevas pasando', 'Copia de seguridad creada', 'Revisión solicitada a Carla']

export default function ToastStack({ max = 3, gap = 10 }: Props) {
  const [items, setItems] = useState([{ id: 1, text: texts[0] }, { id: 2, text: texts[1] }])
  const [open, setOpen] = useState(false)
  const next = useRef(3)
  const add = () => {
    play('pop')
    const id = next.current++
    setItems((l) => [{ id, text: texts[id % texts.length] }, ...l].slice(0, max + 2))
  }
  const remove = (id: number) => { play('whoosh'); setItems((l) => l.filter((t) => t.id !== id)) }

  return (
    <div className="tb-toasts">
      <ol className="tb-toasts-stack" onPointerEnter={() => setOpen(true)} onPointerLeave={() => setOpen(false)} style={{ height: open ? Math.min(items.length, max) * (48 + gap) : 48 + (Math.min(items.length, max) - 1) * 8 }}>
        <AnimatePresence initial={false}>
          {items.slice(0, max).map((t, i) => (
            <motion.li
              key={t.id}
              className="tb-toast"
              style={{ zIndex: max - i }}
              initial={{ opacity: 0, y: -34, scale: 0.9 }}
              animate={{ opacity: open ? 1 : 1 - i * 0.22, y: open ? i * (48 + gap) : i * 9, scale: open ? 1 : 1 - i * 0.05 }}
              exit={{ opacity: 0, x: 60, transition: { duration: 0.18 } }}
            >
              <Bell size={14} />
              <span>{t.text}</span>
              <button aria-label="Cerrar aviso" onClick={() => remove(t.id)}><X size={13} /></button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      <motion.button className="tb-btn tb-btn-solid" whileTap={{ scale: 0.96 }} onClick={add}>Mostrar aviso</motion.button>
    </div>
  )
}
