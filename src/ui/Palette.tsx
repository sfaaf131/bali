import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { IcoReturn as CornerDownLeft, IcoSearch as Search } from './icons'
import { blocks } from '../blocks'
import { play } from '../lib/sound'

// Pliega acentos y diéresis para buscar sin tildes: "codigo" encuentra "Código".
const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const pages = [
  { to: '/bloques', name: 'Todos los bloques', hint: 'Página' },
  { to: '/docs', name: 'Documentación', hint: 'Página' }, { to: '/docs#privacidad', name: 'Privacidad y seguridad', hint: 'Página' },
  { to: '/novedades', name: 'Novedades', hint: 'Página' },
]

export default function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const returnFocus = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      play('pop')
    } else {
      returnFocus.current?.focus()
      returnFocus.current = null
    }
  }, [open])
  return <AnimatePresence>{open && <PaletteDialog onClose={onClose} />}</AnimatePresence>
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const go = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const items = useMemo(() => {
    const all = [...blocks.map((b) => ({ to: `/b/${b.slug}`, name: b.name, hint: b.category, slug: b.slug, desc: b.desc })), ...pages.map((p) => ({ ...p, slug: p.name, desc: '' }))]
    const s = fold(q.trim())
    return s ? all.filter((i) => fold(`${i.name} ${i.hint} ${i.slug} ${i.desc}`).includes(s)) : all
  }, [q])
  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), 30)
    return () => clearTimeout(t)
  }, [])
  const pick = (to: string) => { go(to); onClose() }

  return (
    <motion.div className="palette-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="palette" role="dialog" aria-modal="true" aria-label="Buscar" ref={dialog}
        initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose()
          if (e.key === 'Tab') {
            const focusable = [...(dialog.current?.querySelectorAll<HTMLElement>('input, button') ?? [])].filter((el) => !el.hasAttribute('disabled'))
            const first = focusable[0], last = focusable[focusable.length - 1]
            if (first && last) {
              if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
              else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
            }
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!items.length) return
            e.preventDefault()
            const next = e.key === 'ArrowDown' ? Math.min(items.length - 1, at + 1) : Math.max(0, at - 1)
            setAt(next)
            play('tick')
            dialog.current?.querySelector(`#${CSS.escape(`palette-option-${items[next]?.to ?? ''}`)}`)?.scrollIntoView({ block: 'nearest' })
          }
          if (e.key === 'Enter' && items[at]) pick(items[at].to)
        }}
      >
        <div className="palette-input">
          <Search size={16} />
          <input ref={input} role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" aria-activedescendant={items[at] ? `palette-option-${items[at].to}` : undefined} value={q} onChange={(e) => { setQ(e.target.value); setAt(0) }} placeholder="Busca un bloque o una página…" aria-label="Buscar bloques y páginas" />
          <kbd>Esc</kbd>
        </div>
        <ul id="palette-list" role="listbox" data-lenis-prevent>
          {items.map((it, i) => (
            <li key={it.to} role="presentation">
              <button type="button" id={`palette-option-${it.to}`} role="option" aria-selected={i === at} tabIndex={-1} data-on={i === at} onPointerEnter={() => setAt(i)} onClick={() => pick(it.to)}>
                {i === at && <motion.span layoutId="palette-on" className="palette-on" transition={{ type: 'spring', stiffness: 700, damping: 45 }} />}
                <span>{it.name}</span><em>{it.hint}</em>{i === at && <CornerDownLeft size={13} />}
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="palette-empty">Nada coincide con “{q}”.</li>}
        </ul>
      </motion.div>
    </motion.div>
  )
}
