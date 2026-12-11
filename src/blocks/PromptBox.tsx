import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, ChevronDown, Paperclip, Square, X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { replyMs?: number; placeholder?: string }
const models = ['Fast', 'Balanced', 'Deep']

export default function PromptBox({ replyMs = 2200, placeholder = 'Ask the agent anything…' }: Props) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [model, setModel] = useState(models[1])
  const [menu, setMenu] = useState(false)
  const [file, setFile] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const menuList = useRef<HTMLUListElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [text])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!menu) return
    const selected = menuList.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]') ?? menuList.current?.querySelector('button')
    selected?.focus()
  }, [menu])

  const send = () => {
    if (busy) { clearTimeout(timer.current); setBusy(false); play('off'); return }
    if (!text.trim()) return
    play('send'); setText(''); setFile(false); setBusy(true)
    timer.current = window.setTimeout(() => { setBusy(false); play('pop') }, replyMs)
  }
  const ready = busy || text.trim().length > 0
  const closeMenu = (restoreFocus = false) => {
    setMenu(false)
    if (restoreFocus) menuButton.current?.focus()
  }
  const menuKeys = (e: React.KeyboardEvent) => {
    const buttons = [...(menuList.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); return }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || !buttons.length) return
    e.preventDefault()
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (current + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
    buttons[next]?.focus()
  }

  return (
    <motion.div className="tb-prompt" layout data-busy={busy}>
      <AnimatePresence initial={false}>
        {file && (
          <motion.span className="tb-chip" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
            sales-report.csv
            <button type="button" aria-label="Remove file" onClick={() => setFile(false)}><X size={12} /></button>
          </motion.span>
        )}
      </AnimatePresence>
      <textarea
        ref={area}
        rows={1}
        value={text}
        placeholder={busy ? 'Generating response…' : placeholder}
        aria-label="Prompt"
        disabled={busy}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
      />
      <div className="tb-prompt-bar">
        <button type="button" className="tb-icon-btn" aria-label="Attach file" onClick={() => { setFile(true); play('pop') }}><Paperclip size={16} /></button>
        <div className="tb-prompt-model" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeMenu() }}>
          <button type="button" ref={menuButton} className="tb-ghost" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} onKeyDown={(e) => { if (e.key === 'Escape' && menu) { e.stopPropagation(); closeMenu(true) } }}>{model} <ChevronDown size={14} /></button>
          <AnimatePresence>
            {menu && (
              <motion.ul ref={menuList} role="menu" aria-label="Model" className="tb-menu" onKeyDown={menuKeys} initial={{ opacity: 0, y: 6, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.94 }}>
                {models.map((m) => (
                  <li key={m} role="none"><button type="button" role="menuitemradio" aria-checked={m === model} data-on={m === model} onClick={() => { setModel(m); closeMenu(true); play('tick') }}>{m}</button></li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
        <motion.button
          type="button"
          className="tb-send"
          aria-label={busy ? 'Stop' : 'Send'}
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
