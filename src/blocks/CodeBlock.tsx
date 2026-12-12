import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy } from 'lucide-react'
import { play } from '../lib/sound'
import { onRovingKey } from '../lib/roving'

type Props = { holdMs?: number }
const files = [
  { name: 'renew.ts', mark: [3], code: ['export async function renew(s: Session) {', '  const token = await fetchToken(s.id)', '  cache.clear(s.id)', '  return { ...s, token }', '}'] },
  { name: 'renew.test.ts', mark: [2, 3], code: ["test('clears the cache', async () => {", '  const s = await renew(session)', '  expect(cache.has(s.id)).toBe(false)', '})'] },
]
const paint = (line: string) => line.split(/(\b(?:export|async|function|const|await|return|test)\b|'[^']*')/).map((p, i) =>
  /^(export|async|function|const|await|return|test)$/.test(p) ? <b key={i}>{p}</b> : p.startsWith("'") ? <em key={i}>{p}</em> : p)

export default function CodeBlock({ holdMs = 1500 }: Props) {
  const [tab, setTab] = useState(0)
  const id = useId()
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const file = files[tab]
  const copy = async () => {
    if (!navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(file.code.join('\n'))
    } catch {
      return
    }
    play('pop'); setCopied(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => setCopied(false), holdMs)
  }
  return (
    <div className="tb-code">
      <header>
        <div role="tablist" aria-label="Files">
          {files.map((f, i) => (
            <button type="button" key={f.name} id={`${id}-tab-${i}`} role="tab" aria-selected={tab === i} aria-controls={`${id}-panel`} tabIndex={tab === i ? 0 : -1} onClick={() => { setTab(i); play('tick') }} onKeyDown={(e) => onRovingKey(e, files.map((x) => x.name), file.name, (next) => { const index = files.findIndex((x) => x.name === next); setTab(index); play('tick') })}>
              {tab === i && <motion.i layoutId="tb-code-tab" />}<span>{f.name}</span>
            </button>
          ))}
        </div>
        <button type="button" className="tb-code-copy" onClick={copy} aria-label={copied ? 'Copied' : 'Copy code'}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={String(copied)} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.12 }}>{copied ? <Check size={13} /> : <Copy size={13} />}</motion.span>
          </AnimatePresence>
        </button>
      </header>
      <AnimatePresence mode="wait" initial={false}>
        <motion.pre key={tab} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${tab}`} tabIndex={0} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
          {file.code.map((line, i) => <span key={i} data-mark={file.mark.includes(i + 1)}><i>{i + 1}</i>{paint(line)}{'\n'}</span>)}
        </motion.pre>
      </AnimatePresence>
    </div>
  )
}
