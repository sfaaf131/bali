import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Sparkle } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { workMs?: number }
type State = 'idle' | 'working' | 'done'

export default function ActivityPill({ workMs = 2600 }: Props) {
  const [state, setState] = useState<State>('idle')
  useEffect(() => {
    if (state === 'working') { const t = setTimeout(() => { setState('done'); play('success') }, workMs); return () => clearTimeout(t) }
    if (state === 'done') { const t = setTimeout(() => setState('idle'), 2400); return () => clearTimeout(t) }
  }, [state, workMs])
  return (
    <motion.button type="button" layout className="tb-pill" data-state={state} style={{ borderRadius: 26 }} aria-live="polite"
      onClick={() => { if (state === 'idle') { setState('working'); play('send') } else { setState('idle'); play('off') } }}>
      <AnimatePresence mode="popLayout" initial={false}>
        {state === 'idle' && (
          <motion.span key="idle" layout="position" initial={{ opacity: 0, filter: 'blur(4px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(4px)' }} transition={{ duration: 0.2 }}>
            <Sparkle size={14} /> Ask the agent
          </motion.span>
        )}
        {state === 'working' && (
          <motion.span key="working" layout="position" className="tb-pill-work" initial={{ opacity: 0, filter: 'blur(4px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(4px)' }} transition={{ duration: 0.2 }}>
            <span className="tb-pill-bars">{[0, 1, 2, 3].map((n) => <i key={n} style={{ animationDelay: `${n * 0.12}s` }} />)}</span>
            <span><b>Editing 4 files</b><small>payments/client.ts</small></span>
            <span className="tb-pill-prog"><motion.i initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: workMs / 1000, ease: 'linear' }} /></span>
          </motion.span>
        )}
        {state === 'done' && (
          <motion.span key="done" layout="position" initial={{ opacity: 0, filter: 'blur(4px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(4px)' }} transition={{ duration: 0.2 }}>
            <motion.i className="tb-pill-ok" initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={12} /></motion.i> Done in 2.6 s
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}
