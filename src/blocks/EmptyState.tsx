import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FileText, Plus, Trash2 } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { float?: number; seconds?: number }

export default function EmptyState({ float = 6, seconds = 3.2 }: Props) {
  const { spring } = useFeel()
  const [items, setItems] = useState<number[]>([])
  return (
    <div className="tb-empty">
      <AnimatePresence mode="popLayout" initial={false}>
        {items.length === 0 ? (
          <motion.div key="empty" className="tb-empty-body" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={spring}>
            <div className="tb-empty-art" aria-hidden>
              {[-1, 0, 1].map((n) => (
                <motion.i key={n} style={{ rotate: n * 9, x: n * 20, zIndex: n === 0 ? 1 : 0 }} animate={{ y: [0, -float * (n === 0 ? 1 : 0.5), 0] }} transition={{ duration: seconds, repeat: Infinity, ease: 'easeInOut', delay: (n + 1) * 0.25 }}>
                  <FileText size={18} />
                </motion.i>
              ))}
            </div>
            <strong>No tasks yet</strong>
            <p>Create the first one and the agent will pick it up.</p>
            <button type="button" className="tb-btn tb-btn-solid" onClick={() => { setItems([1]); play('pop') }}><Plus size={14} /> New task</button>
          </motion.div>
        ) : (
          <motion.ul key="list" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring}>
            <AnimatePresence initial={false}>
              {items.map((n) => (
                <motion.li key={n} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring}>
                  <span><FileText size={14} /> Task {n}</span>
                  <button type="button" className="tb-icon-btn" aria-label={`Delete task ${n}`} onClick={() => { setItems(items.filter((x) => x !== n)); play('off') }}><Trash2 size={14} /></button>
                </motion.li>
              ))}
            </AnimatePresence>
            {items.length < 3 && <li><button type="button" className="tb-link" onClick={() => { setItems([...items, Math.max(...items) + 1]); play('pop') }}>Add another</button></li>}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
