import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, RotateCcw, X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { collapseMs?: number }
const hunks = [
  { id: 1, file: 'payments/client.ts', lines: [['-', 'const timeout = 30_000'], ['+', 'const timeout = 90_000'], [' ', 'const retries = 3']] },
  { id: 2, file: 'payments/session.ts', lines: [[' ', 'export function renew(s) {'], ['-', '  return s'], ['+', '  return { ...s, expires: now() + timeout }'], [' ', '}']] },
]

export default function DiffView({ collapseMs = 260 }: Props) {
  const [done, setDone] = useState<Record<number, 'ok' | 'no'>>({})
  const left = hunks.filter((h) => !done[h.id])
  return (
    <div className="tb-diff">
      <header>
        <strong>{left.length ? `${left.length} changes to review` : 'Review complete'}</strong>
        {!left.length && <button type="button" className="tb-icon-btn" aria-label="Restart" onClick={() => { setDone({}); play('tick') }}><RotateCcw size={14} /></button>}
      </header>
      <AnimatePresence initial={false}>
        {left.map((h) => (
          <motion.section key={h.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0, x: done[h.id] === 'ok' ? 40 : -40 }} transition={{ duration: collapseMs / 1000 }}>
            <div className="tb-diff-file">
              <code>{h.file}</code>
              <button type="button" aria-label={`Reject change in ${h.file}`} onClick={() => { play('off'); setDone((d) => ({ ...d, [h.id]: 'no' })) }}><X size={13} /></button>
              <button type="button" data-ok aria-label={`Accept change in ${h.file}`} onClick={() => { play('success'); setDone((d) => ({ ...d, [h.id]: 'ok' })) }}><Check size={13} /></button>
            </div>
            <pre>{h.lines.map(([sign, text], i) => <span key={i} data-sign={sign}><b>{sign}</b>{text}{'\n'}</span>)}</pre>
          </motion.section>
        ))}
      </AnimatePresence>
      {!left.length && <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{Object.values(done).filter((v) => v === 'ok').length} accepted · {Object.values(done).filter((v) => v === 'no').length} rejected</motion.p>}
    </div>
  )
}
