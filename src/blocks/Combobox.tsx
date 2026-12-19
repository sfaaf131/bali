import { useId, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Search } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { rows?: number }
const repos = ['store-web', 'store-api', 'payments', 'admin-panel', 'docs', 'infra', 'mobile-app', 'analytics']

export default function Combobox({ rows = 4 }: Props) {
  const { spring } = useFeel()
  const listId = useId()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [value, setValue] = useState('payments')
  const listRef = useRef<HTMLUListElement>(null)
  const found = repos.filter((r) => r.includes(text.trim().toLowerCase()))
  useLayoutEffect(() => {
    const list = listRef.current
    if (!open || !list) return
    const row = list.querySelector<HTMLElement>('[data-active="true"]')
    if (!row) return
    const bottom = row.offsetTop + row.offsetHeight
    if (row.offsetTop < list.scrollTop + 1) list.scrollTop = row.offsetTop
    else if (bottom > list.scrollTop + list.clientHeight - 1) list.scrollTop = bottom - list.clientHeight
  }, [open, active, text, rows])
  const pick = (r: string) => { setValue(r); setText(''); setOpen(false); setActive(0); play('pop') }
  const openAtSelection = () => { setOpen(true); const selected = repos.indexOf(value); setActive(selected >= 0 ? selected : 0) }
  return (
    <div className="tb-combo" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <label>
        <Search size={14} />
        <input role="combobox" aria-expanded={open} aria-controls={listId} aria-activedescendant={open && found[active] ? `${listId}-opt-${active}` : undefined} aria-autocomplete="list" aria-label="Repository" placeholder={value} value={text}
          onFocus={openAtSelection} onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(Math.max(0, found.length - 1), a + 1)); play('tick') }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); play('tick') }
            if (e.key === 'Enter' && open && found[active]) { e.preventDefault(); pick(found[active]) }
            if (e.key === 'Escape') setOpen(false)
          }} />
      </label>
      <AnimatePresence>
        {open && (
          <motion.ul ref={listRef} id={listId} role="listbox" aria-label="Repositories" style={{ maxHeight: rows * 34 + 10 }} initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.1 } }} transition={spring}>
            {found.length === 0 && <li className="tb-combo-none">No results for “{text}”</li>}
            {found.map((r, i) => (
              <motion.li key={r} id={`${listId}-opt-${i}`} layout="position" role="option" aria-selected={r === value} data-active={i === active} onPointerEnter={() => setActive(i)} onPointerDown={(e) => { e.preventDefault(); pick(r) }}>
                <span>{r}</span>{r === value && <Check size={13} />}
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
