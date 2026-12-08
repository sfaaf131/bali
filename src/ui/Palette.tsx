import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { CornerDownLeft, Search } from 'lucide-react'
import { blocks } from '../blocks'
import { play } from '../lib/sound'

const pages = [
  { to: '/bloques', name: 'Todos los bloques', hint: 'Página' }, { to: '/sonidos', name: 'Sonidos', hint: 'Página' },
  { to: '/docs', name: 'Documentación', hint: 'Página' }, { to: '/open-source', name: 'Open source', hint: 'Página' },
  { to: '/novedades', name: 'Novedades', hint: 'Página' },
]

export default function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const go = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const items = useMemo(() => {
    const all = [...blocks.map((b) => ({ to: `/b/${b.slug}`, name: b.name, hint: b.category })), ...pages]
    const s = q.trim().toLowerCase()
    return s ? all.filter((i) => `${i.name} ${i.hint}`.toLowerCase().includes(s)) : all
  }, [q])
  useEffect(() => { if (open) { setQ(''); setAt(0); play('pop'); setTimeout(() => input.current?.focus(), 30) } }, [open])
  useEffect(() => setAt(0), [q])
  const pick = (to: string) => { go(to); onClose() }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="palette-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="palette" role="dialog" aria-label="Buscar"
            initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(items.length - 1, a + 1)); play('tick') }
              if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); play('tick') }
              if (e.key === 'Enter' && items[at]) pick(items[at].to)
            }}
          >
            <div className="palette-input">
              <Search size={16} />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un bloque o una página…" />
              <kbd>Esc</kbd>
            </div>
            <ul>
              {items.map((it, i) => (
                <li key={it.to}>
                  <button data-on={i === at} onPointerEnter={() => setAt(i)} onClick={() => pick(it.to)}>
                    {i === at && <motion.span layoutId="palette-on" className="palette-on" transition={{ type: 'spring', stiffness: 700, damping: 45 }} />}
                    <span>{it.name}</span><em>{it.hint}</em>{i === at && <CornerDownLeft size={13} />}
                  </button>
                </li>
              ))}
              {items.length === 0 && <li className="palette-empty">Nada coincide con “{q}”.</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
