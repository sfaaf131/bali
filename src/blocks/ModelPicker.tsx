import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Brain, Check, ChevronsUpDown, Gauge, Zap } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { rise?: number }
const models = [
  { id: 'rapido', name: 'Rápido', note: 'Respuestas cortas, bajo costo', Icon: Zap },
  { id: 'equilibrado', name: 'Equilibrado', note: 'Uso diario', Icon: Gauge },
  { id: 'profundo', name: 'Profundo', note: 'Razona antes de responder', Icon: Brain },
]

export default function ModelPicker({ rise = 8 }: Props) {
  const { spring } = useFeel()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(1)
  const [active, setActive] = useState(1)
  const root = useRef<HTMLDivElement>(null)
  const { Icon, name } = models[value]
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [open])
  const pick = (i: number) => { setValue(i); setOpen(false); play('pop') }
  const key = (e: React.KeyboardEvent) => {
    if (!open) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); setActive(value) } return }
    if (e.key === 'Escape') setOpen(false)
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % models.length); play('tick') }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a + models.length - 1) % models.length); play('tick') }
    if (e.key === 'Enter') { e.preventDefault(); pick(active) }
  }
  return (
    <div ref={root} className="tb-model" onKeyDown={key}>
      <button data-demo className="tb-model-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => { setOpen(!open); setActive(value); play('tick') }}>
        <Icon size={15} /><span>{name}</span><ChevronsUpDown size={13} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul role="listbox" aria-label="Modelo" initial={{ opacity: 0, y: rise, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: rise / 2, scale: 0.98, transition: { duration: 0.1 } }} transition={spring}>
            {models.map((m, i) => (
              <li key={m.id} role="option" aria-selected={value === i} data-active={active === i} onPointerEnter={() => setActive(i)} onClick={() => pick(i)}>
                {active === i && <motion.i layoutId="tb-model-hl" transition={{ type: 'spring', stiffness: 700, damping: 45 }} />}
                <m.Icon size={15} />
                <span><strong>{m.name}</strong><small>{m.note}</small></span>
                {value === i && <Check size={14} />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
