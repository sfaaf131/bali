import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Archive, Copy, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { stagger?: number }
const items = [
  { Icon: Pencil, text: 'Rename', keys: 'R', hotkey: 'r' }, { Icon: Copy, text: 'Duplicate', keys: 'D', hotkey: 'd' },
  { Icon: Archive, text: 'Archive', keys: 'A', hotkey: 'a' }, { Icon: Trash2, text: 'Delete', keys: '⌫', hotkey: 'backspace', shortcut: 'Backspace', danger: true },
]

export default function DropdownMenu({ stagger = 30 }: Props) {
  const { spring } = useFeel()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [last, setLast] = useState('Session 14')
  const [auto, setAuto] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLUListElement>(null)
  const keyboardNav = useRef(false)
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [open])
  useEffect(() => {
    if (!open || auto || !keyboardNav.current) return
    menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')[active]?.focus()
  }, [active, open, auto])
  const restore = () => { if (!auto) trigger.current?.focus() }
  const close = (restoreFocus = false) => { setOpen(false); if (restoreFocus) restore() }
  const run = (i: number) => { setLast(items[i].text); play(items[i].danger ? 'error' : 'pop'); close(true) }
  const key = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); keyboardNav.current = true; setAuto(false); setOpen(true); setActive(e.key === 'ArrowDown' ? 0 : items.length - 1) }
      return
    }
    if (e.key === 'Escape') { e.preventDefault(); close(true); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); keyboardNav.current = true; setActive((a) => (a + 1) % items.length); return }
    if (e.key === 'ArrowUp') { e.preventDefault(); keyboardNav.current = true; setActive((a) => (a + items.length - 1) % items.length); return }
    if (e.key === 'Home') { e.preventDefault(); keyboardNav.current = true; setActive(0); return }
    if (e.key === 'End') { e.preventDefault(); keyboardNav.current = true; setActive(items.length - 1); return }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(active); return }
    const hit = items.findIndex((it) => it.hotkey === e.key.toLowerCase())
    if (hit >= 0) run(hit)
  }
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- composite menu key handling; the wrapper itself is not a widget
    <div ref={root} className="tb-dd" onKeyDown={key}>
      <span>{last}</span>
      <button type="button" ref={trigger} data-demo className="tb-icon-btn" aria-haspopup="menu" aria-expanded={open} aria-controls={`${id}-menu`} aria-label="More actions" onClick={(e) => { keyboardNav.current = true; setAuto(!e.isTrusted); setOpen(!open); setActive(0); play('tick') }}><MoreHorizontal size={16} /></button>
      <AnimatePresence>
        {open && (
          <motion.ul ref={menu} id={`${id}-menu`} role="menu" aria-label="Session actions" style={{ originX: 1, originY: 0 }} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.1 } }} transition={spring}>
            {items.map(({ Icon, text, keys, shortcut, danger }, i) => (
              <motion.li key={text} role="menuitem" tabIndex={-1} aria-keyshortcuts={shortcut ?? keys} data-active={active === i} data-danger={danger} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: (i * stagger) / 1000 }} onPointerEnter={() => { keyboardNav.current = false; setActive(i) }} onClick={() => run(i)}>
                <Icon size={14} /><span>{text}</span><kbd>{keys}</kbd>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
