import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Archive, Copy, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { stagger?: number }
const items = [
  { Icon: Pencil, text: 'Renombrar', keys: 'R' }, { Icon: Copy, text: 'Duplicar', keys: 'D' },
  { Icon: Archive, text: 'Archivar', keys: 'A' }, { Icon: Trash2, text: 'Borrar', keys: '⌫', danger: true },
]

export default function DropdownMenu({ stagger = 30 }: Props) {
  const { spring } = useFeel()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [last, setLast] = useState('Sesión 14')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [open])
  const run = (i: number) => { setLast(items[i].text); setOpen(false); play(items[i].danger ? 'error' : 'pop'); trigger.current?.focus() }
  const key = (e: React.KeyboardEvent) => {
    if (!open) return
    if (e.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % items.length) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a + items.length - 1) % items.length) }
    if (e.key === 'Enter') { e.preventDefault(); run(active) }
    const hit = items.findIndex((it) => it.keys.toLowerCase() === e.key.toLowerCase())
    if (hit >= 0) run(hit)
  }
  return (
    <div ref={root} className="tb-dd" onKeyDown={key}>
      <span>{last}</span>
      <button ref={trigger} data-demo className="tb-icon-btn" aria-haspopup="menu" aria-expanded={open} aria-label="Más acciones" onClick={() => { setOpen(!open); setActive(0); play('tick') }}><MoreHorizontal size={16} /></button>
      <AnimatePresence>
        {open && (
          <motion.ul role="menu" style={{ originX: 1, originY: 0 }} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.1 } }} transition={spring}>
            {items.map(({ Icon, text, keys, danger }, i) => (
              <motion.li key={text} role="menuitem" data-active={active === i} data-danger={danger} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: (i * stagger) / 1000 }} onPointerEnter={() => setActive(i)} onClick={() => run(i)}>
                <Icon size={14} /><span>{text}</span><kbd>{keys}</kbd>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
