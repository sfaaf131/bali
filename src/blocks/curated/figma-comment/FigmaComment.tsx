// Adaptado de SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { SendHorizontal } from 'lucide-react'
import './FigmaComment.css'

type Message = { who: string; text: string; time: string }

export function FigmaComment() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [thread, setThread] = useState<Message[]>([{ who: 'Tom', text: 'Ajusta el espaciado de este bloque antes de publicar.', time: 'hace 2 min' }])
  const root = useRef<HTMLDivElement>(null)
  const id = useId()
  const reduce = useReducedMotion()
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const down = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false) }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', down)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', down) }
  }, [open])
  const send = (e: FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setThread((t) => [...t, { who: 'Tú', text, time: 'ahora' }])
    setDraft('')
  }
  return (
    <div className="cur-fc" ref={root}>
      <div className="cur-fc-canvas" aria-hidden><span /><span /><span /></div>
      <motion.div className="cur-fc-pin" layout transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }} data-open={open}>
        <button type="button" className="cur-fc-avatar" aria-expanded={open} aria-controls={id} aria-label={open ? 'Cerrar comentarios' : `Abrir comentarios (${thread.length})`} onClick={() => setOpen(!open)}>
          <img src="/crowd/one.jpg" alt="" width="34" height="34" />
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div id={id} className="cur-fc-card" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: reduce ? 0 : 0.18 }}>
              <ul>{thread.map((m, i) => <li key={i}><b>{m.who}</b><small>{m.time}</small><p>{m.text}</p></li>)}</ul>
              <form onSubmit={send}>
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Responder…" aria-label="Escribe una respuesta" maxLength={140} />
                <button type="submit" aria-label="Enviar respuesta" disabled={!draft.trim()}><SendHorizontal size={15} aria-hidden /></button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
