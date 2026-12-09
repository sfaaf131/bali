import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { typeMs?: number; lineMs?: number }
const command = 'npm test'
const output = [
  ['dim', '> vitest run'], ['ok', '✓ payments/client.test.ts (12)'], ['ok', '✓ payments/session.test.ts (9)'],
  ['bad', '✗ ui/Banner.test.tsx (1 failed)'], ['dim', ''], ['', '21 pass · 1 fail · 1.8 s'],
]

export default function Terminal({ typeMs = 45, lineMs = 260 }: Props) {
  const [run, setRun] = useState(0)
  return <TerminalRun key={`${run}-${typeMs}-${lineMs}`} typeMs={typeMs} lineMs={lineMs} onReplay={() => { play('tick'); setRun((r) => r + 1) }} />
}

function TerminalRun({ typeMs, lineMs, onReplay }: Required<Props> & { onReplay: () => void }) {
  const [typed, setTyped] = useState(0)
  const [lines, setLines] = useState(0)
  useEffect(() => {
    let n = 0, l = 0, id2 = 0
    const id = window.setInterval(() => {
      n++; setTyped(n)
      if (n >= command.length) {
        clearInterval(id)
        id2 = window.setInterval(() => { l++; setLines(l); if (l >= output.length) { clearInterval(id2); play('error') } }, lineMs)
      }
    }, typeMs)
    return () => { clearInterval(id); clearInterval(id2) }
  }, [typeMs, lineMs])
  return (
    <div className="tb-term">
      <header><i /><i /><i /><span>zsh — project</span><button aria-label="Replay" onClick={onReplay}><RotateCcw size={12} /></button></header>
      <pre aria-live="polite">
        <span><b>›</b> {command.slice(0, typed)}{typed < command.length && <span className="tb-caret" />}</span>{'\n'}
        {output.slice(0, lines).map(([tone, text], i) => (
          <motion.span key={i} data-tone={tone} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>{text}{'\n'}</motion.span>
        ))}
        {lines >= output.length && <span><b>›</b> <span className="tb-caret" /></span>}
      </pre>
    </div>
  )
}
