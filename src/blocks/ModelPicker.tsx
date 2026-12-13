import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Brain, Check, ChevronsUpDown, Gauge, Zap } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { rise?: number }
const models = [
  { id: 'fast', name: 'Fast', note: 'Short answers, low cost', Icon: Zap },
  { id: 'balanced', name: 'Balanced', note: 'Everyday use', Icon: Gauge },
  { id: 'deep', name: 'Deep', note: 'Reasons before answering', Icon: Brain },
]

export default function ModelPicker({ rise = 8 }: Props) {
  const { spring } = useFeel()
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(1)
  const [active, setActive] = useState(1)
  const [auto, setAuto] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const keyboardNav = useRef(false)
  const { Icon, name } = models[value]
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [open])
  useEffect(() => {
    if (!open || auto || !keyboardNav.current) return
    list.current?.querySelectorAll<HTMLElement>('[role="option"]')[active]?.focus()
  }, [open, active, auto])
  const close = (restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus && !auto) trigger.current?.focus()
  }
  const pick = (i: number) => { setValue(i); play('pop'); close(true) }
  const openList = (next: number) => { keyboardNav.current = true; setOpen(true); setActive(next) }
  const key = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openList(e.key === 'ArrowDown' ? value : models.length - 1) }
      return
    }
    if (e.key === 'Escape') { e.preventDefault(); close(true); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); keyboardNav.current = true; setActive((a) => (a + 1) % models.length); play('tick'); return }
    if (e.key === 'ArrowUp') { e.preventDefault(); keyboardNav.current = true; setActive((a) => (a + models.length - 1) % models.length); play('tick'); return }
    if (e.key === 'Home') { e.preventDefault(); keyboardNav.current = true; setActive(0); return }
    if (e.key === 'End') { e.preventDefault(); keyboardNav.current = true; setActive(models.length - 1); return }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(active) }
  }
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- composite listbox key handling; the wrapper itself is not a widget
    <div ref={root} className="tb-model" onKeyDown={key}>
      <button type="button" ref={trigger} data-demo className="tb-model-trigger" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${listId}-list`} onClick={(e) => { setAuto(!e.isTrusted); keyboardNav.current = true; setOpen(!open); setActive(value); play('tick') }}>
        <Icon size={15} /><span>{name}</span><ChevronsUpDown size={13} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul ref={list} id={`${listId}-list`} role="listbox" aria-label="Model" initial={{ opacity: 0, y: rise, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: rise / 2, scale: 0.98, transition: { duration: 0.1 } }} transition={spring}>
            {models.map((m, i) => (
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role, jsx-a11y/click-events-have-key-events -- APG listbox: options are arrow-key driven from the composite container
              <li key={m.id} role="option" tabIndex={-1} aria-selected={value === i} data-active={active === i} onPointerEnter={() => { keyboardNav.current = false; setActive(i) }} onClick={() => pick(i)}>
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
