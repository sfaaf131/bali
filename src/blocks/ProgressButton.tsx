import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Rocket } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { workMs?: number; restMs?: number }
type State = 'idle' | 'busy' | 'done'
const label = { idle: 'Deploy', busy: 'Deploying…', done: 'Deployed' }

export default function ProgressButton({ workMs = 1800, restMs = 1600 }: Props) {
  const { spring } = useFeel()
  const [state, setState] = useState<State>('idle')
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const run = () => {
    if (state !== 'idle') return
    play('send'); setState('busy')
    timers.current = [
      window.setTimeout(() => { setState('done'); play('success') }, workMs),
      window.setTimeout(() => setState('idle'), workMs + restMs),
    ]
  }
  return (
    <motion.button type="button" layout className="tb-pbtn" data-state={state} onClick={run} aria-disabled={state !== 'idle'} aria-live="polite" whileTap={state === 'idle' ? { scale: 0.96 } : undefined} transition={spring}>
      {state === 'busy' && <motion.i className="tb-pbtn-fill" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: workMs / 1000, ease: 'linear' }} />}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={state} layout="position" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={spring}>
          {state === 'idle' && <Rocket size={15} />}
          {state === 'busy' && <i className="tb-spinner" />}
          {state === 'done' && <Check size={16} />}
          {label[state]}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}
