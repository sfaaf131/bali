import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ShieldAlert, Terminal, X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { runMs?: number; command?: string }
type State = 'ask' | 'running' | 'done' | 'denied'

export default function ToolApproval({ runMs = 1800, command = 'npm run migrate -- --env produccion' }: Props) {
  const [state, setState] = useState<State>('ask')
  const allow = () => { play('on'); setState('running'); setTimeout(() => { setState('done'); play('success') }, runMs) }
  const deny = () => { play('error'); setState('denied') }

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
            {state === 'ask' ? 'El agente pide permiso' : state === 'running' ? 'Ejecutando…' : state === 'done' ? 'Comando completado' : 'Permiso denegado'}
          </strong>
          <span>Terminal · afecta a producción</span>
        </div>
      </motion.div>
      <motion.code layout="position" className="tb-approval-cmd"><Terminal size={13} /> {command}</motion.code>
      <AnimatePresence mode="popLayout" initial={false}>
        {state === 'ask' ? (
          <motion.div key="actions" className="tb-approval-actions" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <motion.button className="tb-btn" whileTap={{ scale: 0.96 }} onClick={deny}>Denegar</motion.button>
            <motion.button className="tb-btn tb-btn-solid" whileTap={{ scale: 0.96 }} onClick={allow}>Permitir una vez</motion.button>
          </motion.div>
        ) : state !== 'running' ? (
          <motion.button key="reset" className="tb-link" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setState('ask')}>
            Volver a preguntar
          </motion.button>
        ) : null}
      </AnimatePresence>
    </motion.div>
  )
}
