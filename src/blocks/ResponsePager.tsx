import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { travel?: number }
const versions = [
  'Split the retries into a module and leave the client with only the call.',
  'Keep a single file, but extract the timeout into a named constant.',
  'Use a queue: each retry is a job with its own time limit.',
]

export default function ResponsePager({ travel = 24 }: Props) {
  const { spring } = useFeel()
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const go = (d: number) => { const n = i + d; if (n < 0 || n >= versions.length) return; setDir(d); setI(n); play('tick') }
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- arrow keys arrive bubbled from the focused pager buttons
    <div className="tb-pager" onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) }}>
      <motion.div layout className="tb-pager-body" transition={spring}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.p key={i} custom={dir} variants={{ in: (d: number) => ({ x: d * travel, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d * -travel, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={spring}>{versions[i]}</motion.p>
        </AnimatePresence>
      </motion.div>
      <div className="tb-pager-nav" role="group" aria-label="Response versions">
        <button type="button" aria-label="Previous version" disabled={i === 0} onClick={() => go(-1)}><ChevronLeft size={14} /></button>
        <span aria-live="polite">{i + 1} / {versions.length}</span>
        <button type="button" aria-label="Next version" disabled={i === versions.length - 1} onClick={() => go(1)}><ChevronRight size={14} /></button>
        <span className="tb-pager-dots" aria-hidden>{versions.map((_, n) => <i key={n} data-on={n === i} />)}</span>
      </div>
    </div>
  )
}
