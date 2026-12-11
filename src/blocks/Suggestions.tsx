import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CornerDownLeft, X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { stagger?: number }
const ideas = ['Explain this error', 'Write the tests', 'Summarize the pull request', 'Find duplicated code', 'Improve the naming']

export default function Suggestions({ stagger = 60 }: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  return (
    <div className="tb-suggest">
      <AnimatePresence mode="popLayout" initial={false}>
        {picked ? (
          <motion.div key="picked" layoutId={picked} className="tb-suggest-picked">
            <span>{picked}</span>
            <button type="button" aria-label="Quitar" onClick={() => { setPicked(null); play('off') }}><X size={13} /></button>
            <CornerDownLeft size={14} />
          </motion.div>
        ) : (
          <motion.ul key="list">
            {ideas.map((t, i) => (
              <motion.li key={t} layoutId={t} initial={{ opacity: 0, y: 10, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: (i * stagger) / 1000 }}>
                <motion.button type="button" whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} onClick={() => { setPicked(t); play('pop') }}>{t}</motion.button>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
