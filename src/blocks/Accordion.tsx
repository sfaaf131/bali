import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { rise?: number }
const items = [
  ['What can the agent run?', 'Only the commands on the allow list. Everything else asks for approval.'],
  ['Where are the changes saved?', 'On a separate branch. Nothing reaches main without a pull request.'],
  ['Can I stop it mid-task?', 'Yes. Stopping keeps what is done and leaves the plan where it stopped.'],
]

export default function Accordion({ rise = 8 }: Props) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="tb-acc">
      {items.map(([q, a], i) => (
        <div key={q} data-open={open === i}>
          <button aria-expanded={open === i} onClick={() => { setOpen(open === i ? null : i); play(open === i ? 'off' : 'on') }}>
            {q}<motion.span animate={{ rotate: open === i ? 45 : 0 }}><Plus size={15} /></motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                <motion.p initial={{ y: rise }} animate={{ y: 0 }} exit={{ y: rise }}>{a}</motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  )
}
