import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { GitBranch, Share2, Star } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { closeAt?: number }
const actions = [{ Icon: Share2, text: 'Share session' }, { Icon: GitBranch, text: 'Create branch' }, { Icon: Star, text: 'Save as favorite' }]

export default function Drawer({ closeAt = 70 }: Props) {
  const { spring } = useFeel()
  const [open, setOpen] = useState(false)
  const [auto, setAuto] = useState(false)
  const drag = useDragControls()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const close = (restoreFocus = true) => {
    setOpen(false)
    play('off')
    if (restoreFocus && !auto) trigger.current?.focus()
  }
  useEffect(() => {
    if (open && !auto) panel.current?.querySelector<HTMLElement>('ul button')?.focus()
  }, [open, auto])
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return }
    if (e.key !== 'Tab') return
    const focusable = [...(panel.current?.querySelectorAll<HTMLElement>('button') ?? [])]
    if (!focusable.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (!panel.current?.contains(document.activeElement)) { e.preventDefault(); first.focus(); return }
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  return (
    <div className="tb-drawer-host">
      <button type="button" ref={trigger} data-demo className="tb-btn" aria-expanded={open} onClick={(e) => { setAuto(!e.isTrusted); setOpen(true); play('on') }}>Open sheet</button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="tb-drawer-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => close()} />
            <motion.div ref={panel} className="tb-drawer" role="dialog" aria-modal="true" aria-label="Session actions" onKeyDown={keys} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={spring}
              drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.04, bottom: 0.8 }}
              onDragEnd={(_, info) => (info.offset.y > closeAt || info.velocity.y > 500) && close()}>
              <button type="button" className="tb-drawer-grip" aria-label="Close sheet" onPointerDown={(e) => drag.start(e)} onClick={() => close()}><i /></button>
              <ul>{actions.map(({ Icon, text }, i) => (
                <motion.li key={text} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
                  <button type="button" onClick={() => close()}><Icon size={15} />{text}</button>
                </motion.li>
              ))}</ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
