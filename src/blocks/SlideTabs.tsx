import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useFeel } from '../lib/feel'
import { onRovingKey } from '../lib/roving'
import { play } from '../lib/sound'

type Props = { travel?: number }
const tabs = [
  { id: 'summary', label: 'Summary', title: '12 files changed', body: 'The agent refactored the payments client and added 9 tests.' },
  { id: 'diff', label: 'Diff', title: '+248 / −91 lines', body: 'Most of the change is in checkout/session.ts.' },
  { id: 'tests', label: 'Tests', title: '86 of 86 passing', body: 'The full suite ran in 41 seconds.' },
]

export default function SlideTabs({ travel = 18 }: Props) {
  const id = useId()
  const { spring } = useFeel()
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const go = (i: number) => { if (i === index) return; setDir(i > index ? 1 : -1); setIndex(i); play('tick') }
  const tab = tabs[index]
  return (
    <div className="tb-tabs">
      <div className="tb-tabs-list" role="tablist">
        {tabs.map((t, i) => (
          <button type="button" key={t.id} id={`${id}-tab-${t.id}`} role="tab" aria-selected={i === index} aria-controls={`${id}-panel`} tabIndex={i === index ? 0 : -1} className="tb-tab" onClick={() => go(i)} onKeyDown={(e) => onRovingKey(e, tabs.map((x) => x.id), tab.id, (next) => go(tabs.findIndex((x) => x.id === next)))}>
            {i === index && <motion.span layoutId={`${id}-pill`} className="tb-tab-pill" />}
            <span>{t.label}</span>
          </button>
        ))}
      </div>
      <div className="tb-tabs-panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${tab.id}`}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={tab.id}
            custom={dir}
            initial={{ opacity: 0, x: dir * travel, filter: 'blur(4px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -dir * travel, filter: 'blur(4px)' }}
            transition={{ ...spring, filter: { duration: 0.2 }, opacity: { duration: 0.2 } }}
          >
            <strong>{tab.title}</strong>
            <p>{tab.body}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
