import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { TriangleAlert } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { scale?: number; blur?: number }

export default function Dialog({ scale = 92, blur = 3 }: Props) {
  const { spring } = useFeel()
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [auto, setAuto] = useState(false)
  const id = useId()
  const close = (msg: string, sound: 'off' | 'success') => { setOpen(false); setResult(msg); play(sound); if (!auto) trigger.current?.focus() }
  useEffect(() => { if (open && !auto) panel.current?.querySelector<HTMLElement>('[data-first]')?.focus() }, [open, auto])
  // Keep focus inside the dialog: Tab wraps between the first and last focusable element.
  const trap = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close('Cancelled', 'off'); return }
    if (e.key !== 'Tab') return
    const f = [...panel.current!.querySelectorAll<HTMLElement>('button')]
    const first = f[0], last = f[f.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  return (
    <div className="tb-dialog-host">
      <button type="button" ref={trigger} data-demo className="tb-btn" onClick={(e) => { setAuto(!e.isTrusted); setOpen(true); play('on') }}>Delete branch</button>
      <small aria-live="polite">{result || 'Open the dialog'}</small>
      <AnimatePresence>
        {open && (
          <motion.div className="tb-dialog-veil" initial={{ opacity: 0, backdropFilter: 'blur(0px)' }} animate={{ opacity: 1, backdropFilter: `blur(${blur}px)` }} exit={{ opacity: 0, backdropFilter: 'blur(0px)' }} transition={{ duration: 0.18 }} onPointerDown={(e) => e.target === e.currentTarget && close('Cancelled', 'off')}>
            <motion.div ref={panel} className="tb-dialog" role="alertdialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-desc`} onKeyDown={trap}
              initial={{ opacity: 0, scale: scale / 100, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: scale / 100, y: 8, transition: { duration: 0.12 } }} transition={spring}>
              <span className="tb-dialog-ico"><TriangleAlert size={17} /></span>
              <strong id={`${id}-title`}>Delete this branch?</strong>
              <p id={`${id}-desc`}>This will delete <code>fix/session</code> with its 4 commits. It cannot be undone.</p>
              <footer>
                <button type="button" className="tb-btn" data-first onClick={() => close('Cancelled', 'off')}>Cancel</button>
                <button type="button" className="tb-btn tb-btn-danger" onClick={() => close('Branch deleted', 'success')}>Delete</button>
              </footer>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
