import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, ChevronDown, Paperclip, Square, X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { replyMs?: number; placeholder?: string }
const models = ['Rápido', 'Equilibrado', 'Profundo']

export default function PromptBox({ replyMs = 2200, placeholder = 'Pídele algo al agente…' }: Props) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [model, setModel] = useState(models[1])
  const [menu, setMenu] = useState(false)
  const [file, setFile] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [text])
  useEffect(() => () => clearTimeout(timer.current), [])

  const send = () => {
    if (busy) { clearTimeout(timer.current); setBusy(false); play('off'); return }
    if (!text.trim()) return
    play('send'); setText(''); setFile(false); setBusy(true)
    timer.current = window.setTimeout(() => { setBusy(false); play('pop') }, replyMs)
  }
  const ready = busy || text.trim().length > 0

  return (
    <motion.div className="tb-prompt" layout data-busy={busy}>
      <AnimatePresence initial={false}>
        {file && (
          <motion.span className="tb-chip" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
            informe-ventas.csv
            <button aria-label="Quitar archivo" onClick={() => setFile(false)}><X size={12} /></button>
          </motion.span>
        )}
      </AnimatePresence>
      <textarea
        ref={area}
        rows={1}
        value={text}
        placeholder={busy ? 'Generando respuesta…' : placeholder}
        disabled={busy}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
      />
      <div className="tb-prompt-bar">
        <button className="tb-icon-btn" aria-label="Adjuntar archivo" onClick={() => { setFile(true); play('pop') }}><Paperclip size={16} /></button>
        <div className="tb-prompt-model">
          <button className="tb-ghost" aria-expanded={menu} onClick={() => setMenu(!menu)}>{model} <ChevronDown size={14} /></button>
          <AnimatePresence>
            {menu && (
              <motion.ul className="tb-menu" initial={{ opacity: 0, y: 6, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.94 }}>
                {models.map((m) => (
                  <li key={m}><button data-on={m === model} onClick={() => { setModel(m); setMenu(false); play('tick') }}>{m}</button></li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
        <motion.button
          className="tb-send"
          aria-label={busy ? 'Detener' : 'Enviar'}
          disabled={!ready}
          animate={{ scale: ready ? 1 : 0.86, opacity: ready ? 1 : 0.4 }}
          whileTap={{ scale: 0.9 }}
          onClick={send}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={busy ? 'stop' : 'send'} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }}>
              {busy ? <Square size={13} fill="currentColor" /> : <ArrowUp size={17} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
      {busy && <motion.span className="tb-prompt-progress" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: replyMs / 1000, ease: 'linear' }} />}
    </motion.div>
  )
}
