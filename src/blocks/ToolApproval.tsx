import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ShieldAlert, Terminal, X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { runMs?: number; command?: string }
type State = 'ask' | 'running' | 'done' | 'denied'

export default function ToolApproval({ runMs = 1800, command = 'npm run migrate -- --env production' }: Props) {
  const [state, setState] = useState<State>('ask')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const allow = () => { play('on'); setState('running'); clearTimeout(timer.current); timer.current = window.setTimeout(() => { setState('done'); play('success') }, runMs) }
  const deny = () => { clearTimeout(timer.current); play('error'); setState('denied') }

  return (
    <motion.div className="tb-approval" layout data-state={state}>
      <motion.div layout="position" className="tb-approval-head">
        <span className="tb-approval-icon">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={state} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
              {state === 'ask' ? <ShieldAlert size={16} /> : state === 'running' ? <span className="tb-spinner" /> : state === 'done' ? <Check size={16} /> : <X size={16} />}
            </motion.span>
          </AnimatePresence>
        </span>
        <div>
          <strong>
            {state === 'ask' ? 'The agent asks for permission' : state === 'running' ? 'Running…' : state === 'done' ? 'Command completed' : 'Permission denied'}
          </strong>
          <span>Terminal · affects production</span>
        </div>
      </motion.div>
      <motion.code layout="position" className="tb-approval-cmd" tabIndex={0}><Terminal size={13} /> {command}</motion.code>
      <AnimatePresence mode="popLayout" initial={false}>
        {state === 'ask' ? (
          <motion.div key="actions" className="tb-approval-actions" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <motion.button type="button" className="tb-btn" whileTap={{ scale: 0.96 }} onClick={deny}>Deny</motion.button>
            <motion.button type="button" className="tb-btn tb-btn-solid" whileTap={{ scale: 0.96 }} onClick={allow}>Allow once</motion.button>
          </motion.div>
        ) : state !== 'running' ? (
          <motion.button type="button" key="reset" className="tb-link" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setState('ask')}>
            Ask again
          </motion.button>
        ) : null}
      </AnimatePresence>
    </motion.div>
  )
}
