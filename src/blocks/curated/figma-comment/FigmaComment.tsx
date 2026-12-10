// Copyright (c) 2024 Eduardo Calvo (MIT)
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { SVGProps } from 'react'
import './FigmaComment.css'

const icon = (d: string) => function Icon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" {...props}><path d={d} /></svg>
}
const SendHorizontal = icon('M3 11l18-8-8 18-2-8ZM11 13l10-10')

type Message = { who: string; text: string; time: string }

export function FigmaComment() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [thread, setThread] = useState<Message[]>([{ who: 'Tom', text: 'Adjust the spacing of this block before shipping.', time: '2 min ago' }])
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const focusOnOpen = useRef(false)
  const id = useId()
  const reduce = useReducedMotion()
  useEffect(() => {
    if (!open) return
    if (focusOnOpen.current) {
      focusOnOpen.current = false
      requestAnimationFrame(() => root.current?.querySelector<HTMLInputElement>('input')?.focus())
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    const down = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false) }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', down)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', down) }
  }, [open])
  const send = (e: FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setThread((t) => [...t, { who: 'You', text, time: 'now' }])
    setDraft('')
  }
  return (
    <div className="cur-fc" ref={root}>
      <div className="cur-fc-canvas" aria-hidden><span /><span /><span /></div>
      <motion.div className="cur-fc-pin" layout transition={reduce ? { duration: 0 } : undefined} data-open={open}>
        <button ref={trigger} type="button" className="cur-fc-avatar" aria-expanded={open} aria-controls={id} aria-label={open ? 'Close comments' : `Open comments (${thread.length})`} onClick={(e) => { if (!open && e.detail === 0) focusOnOpen.current = true; setOpen(!open) }}>
          <img decoding="async" src="/crowd/one.jpg" alt="" width="34" height="34" />
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div id={id} className="cur-fc-card" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: reduce ? 0 : 0.18 }}>
              <ul>{thread.map((m, i) => <li key={i}><b>{m.who}</b><small>{m.time}</small><p>{m.text}</p></li>)}</ul>
              <form onSubmit={send}>
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Reply…" aria-label="Write a reply" maxLength={140} />
                <button type="submit" aria-label="Send reply" disabled={!draft.trim()}><SendHorizontal size={15} aria-hidden /></button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
