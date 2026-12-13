import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bold, Italic, Link2, Sparkles } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { onToolbarKey } from '../lib/roving'

type Props = { delayMs?: number; offset?: number }
const tools = [
  { Icon: Bold, tip: 'Bold', keys: 'Ctrl B' }, { Icon: Italic, tip: 'Italic', keys: 'Ctrl I' },
  { Icon: Link2, tip: 'Link', keys: 'Ctrl K' }, { Icon: Sparkles, tip: 'Rewrite with AI', keys: 'Ctrl J' },
]

export default function Tooltip({ delayMs = 350, offset = 8 }: Props) {
  const { spring } = useFeel()
  const id = useId()
  const [open, setOpen] = useState<number | null>(null)
  const timer = useRef(0)
  const warm = useRef(false)
  const [focusIndex, setFocusIndex] = useState(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  // After the first tooltip opens, adjacent tooltips appear immediately without delay.
  const enter = (i: number) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => { setOpen(i); warm.current = true }, warm.current ? 0 : delayMs) }
  const leave = () => { clearTimeout(timer.current); setOpen(null); timer.current = window.setTimeout(() => (warm.current = false), 400) }
  return (
    // oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- APG toolbars group focusable controls; the container itself is not tabbable
    <div className="tb-tips" role="toolbar" aria-label="Formatting" onKeyDown={(e) => e.key === 'Escape' && leave()}>
      {tools.map(({ Icon, tip, keys }, i) => (
        <span key={tip} className="tb-tip-anchor">
          <button type="button" tabIndex={focusIndex === i ? 0 : -1} aria-describedby={open === i ? id : undefined} aria-label={tip} onKeyDown={onToolbarKey} onPointerEnter={() => enter(i)} onPointerLeave={leave} onFocus={() => { setFocusIndex(i); enter(i) }} onBlur={leave}><Icon size={16} /></button>
          <AnimatePresence>
            {open === i && (
              <motion.span id={id} role="tooltip" className="tb-tip" style={{ bottom: `calc(100% + ${offset}px)`, x: '-50%' }} initial={{ opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.1 } }} transition={spring}>
                {tip}<kbd>{keys}</kbd>
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      ))}
    </div>
  )
}
