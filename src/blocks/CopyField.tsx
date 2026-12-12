import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { holdMs?: number }
const command = 'npx shadcn@latest add https://bali-six-ebon.vercel.app/r/copy-field.json'

export default function CopyField({ holdMs = 1600 }: Props) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    if (!navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(command)
    } catch {
      return
    }
    play('pop'); setCopied(true)
    clearTimeout(timer.current); timer.current = window.setTimeout(() => setCopied(false), holdMs)
  }
  return (
    <button type="button" className="tb-copy" data-copied={copied} onClick={copy} aria-label={copied ? 'Copied' : `Copy: ${command}`}>
      <b>$</b><code>{command}</code>
      <span className="tb-copy-ico">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(copied)} initial={{ scale: 0.4, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.14 }}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </motion.span>
        </AnimatePresence>
      </span>
      <AnimatePresence>
        {copied && <motion.em initial={{ opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }}>Copied</motion.em>}
      </AnimatePresence>
    </button>
  )
}
