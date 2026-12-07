import { useEffect, useRef, useState } from 'react'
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
  const close = (msg: string, sound: 'off' | 'success') => { setOpen(false); setResult(msg); play(sound); if (!auto.current) trigger.current?.focus() }
  const auto = useRef(false)
  useEffect(() => { if (open && !auto.current) panel.current?.querySelector<HTMLElement>('[data-first]')?.focus() }, [open])
  // El foco no sale del diálogo: Tab da la vuelta entre el primer y el último botón.
  const trap = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return close('Cancelado', 'off')
    if (e.key !== 'Tab') return
    const f = [...panel.current!.querySelectorAll<HTMLElement>('button')]
    const first = f[0], last = f[f.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  return (
    <div className="tb-dialog-host">
      <button ref={trigger} data-demo className="tb-btn" onClick={(e) => { auto.current = !e.isTrusted; setOpen(true); play('on') }}>Borrar rama</button>
      <small aria-live="polite">{result || 'Abre el diálogo'}</small>
      <AnimatePresence>
        {open && (
          <motion.div className="tb-dialog-veil" initial={{ opacity: 0, backdropFilter: 'blur(0px)' }} animate={{ opacity: 1, backdropFilter: `blur(${blur}px)` }} exit={{ opacity: 0, backdropFilter: 'blur(0px)' }} transition={{ duration: 0.18 }} onPointerDown={(e) => e.target === e.currentTarget && close('Cancelado', 'off')}>
            <motion.div ref={panel} className="tb-dialog" role="alertdialog" aria-modal="true" aria-labelledby="tb-dialog-t" aria-describedby="tb-dialog-d" onKeyDown={trap}
              initial={{ opacity: 0, scale: scale / 100, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: scale / 100, y: 8, transition: { duration: 0.12 } }} transition={spring}>
              <span className="tb-dialog-ico"><TriangleAlert size={17} /></span>
              <strong id="tb-dialog-t">¿Borrar la rama?</strong>
              <p id="tb-dialog-d">Se eliminará <code>arreglo/sesion</code> con sus 4 commits. No se puede deshacer.</p>
              <footer>
                <button className="tb-btn" data-first onClick={() => close('Cancelado', 'off')}>Cancelar</button>
                <button className="tb-btn tb-btn-danger" onClick={() => close('Rama borrada', 'success')}>Borrar</button>
              </footer>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
