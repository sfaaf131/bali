import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'
import { onToolbarKey } from '../lib/roving'

type Props = { lift?: number }
const reasons = ['Incorrect', 'Too long', 'Ignored the instruction']

export default function FeedbackBar({ lift = 5 }: Props) {
  const { spring } = useFeel()
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [reason, setReason] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [spin, setSpin] = useState(0)
  const [focusIndex, setFocusIndex] = useState(0)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const choose = (v: 'up' | 'down') => { setVote(vote === v ? null : v); setReason(null); play(vote === v ? 'off' : v === 'up' ? 'success' : 'tick') }
  return (
    <div className="tb-feedback">
      <p>The bug was in the cache: it kept the old token after the session was renewed.</p>
      <div className="tb-feedback-bar" role="toolbar" aria-label="Response actions">
        <motion.button type="button" tabIndex={focusIndex === 0 ? 0 : -1} onFocus={() => setFocusIndex(0)} onKeyDown={onToolbarKey} aria-label="Copy" whileTap={{ scale: 0.85 }} onClick={() => { setCopied(true); play('pop'); clearTimeout(timer.current); timer.current = window.setTimeout(() => setCopied(false), 1400) }}>{copied ? <Check size={15} /> : <Copy size={15} />}</motion.button>
        <motion.button type="button" tabIndex={focusIndex === 1 ? 0 : -1} onFocus={() => setFocusIndex(1)} onKeyDown={onToolbarKey} aria-label="Good response" aria-pressed={vote === 'up'} whileTap={{ scale: 0.85 }} animate={vote === 'up' ? { y: [0, -lift, 0], rotate: [0, -14, 0] } : { y: 0, rotate: 0 }} onClick={() => choose('up')}><ThumbsUp size={15} /></motion.button>
        <motion.button type="button" tabIndex={focusIndex === 2 ? 0 : -1} onFocus={() => setFocusIndex(2)} onKeyDown={onToolbarKey} aria-label="Bad response" aria-pressed={vote === 'down'} whileTap={{ scale: 0.85 }} animate={vote === 'down' ? { y: [0, lift, 0], rotate: [0, -14, 0] } : { y: 0, rotate: 0 }} onClick={() => choose('down')}><ThumbsDown size={15} /></motion.button>
        <motion.button type="button" tabIndex={focusIndex === 3 ? 0 : -1} onFocus={() => setFocusIndex(3)} onKeyDown={onToolbarKey} aria-label="Regenerate" whileTap={{ scale: 0.85 }} onClick={() => { setSpin((s) => s + 1); play('whoosh') }}><motion.span animate={{ rotate: spin * 360 }} transition={spring}><RefreshCw size={15} /></motion.span></motion.button>
      </div>
      <AnimatePresence initial={false}>
        {vote === 'down' && (
          <motion.div className="tb-feedback-why" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
            <div>
              {reason ? <span role="status">Thanks, we noted it.</span> : reasons.map((r, i) => (
                <motion.button type="button" key={r} className="tb-btn" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} onClick={() => { setReason(r); play('pop') }}>{r}</motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
