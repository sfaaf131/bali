import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { bounce?: number; typeMs?: number }
const replies = ['Listo, ya corrí las pruebas.', 'Encontré dos archivos sin usar.', 'Abrí el pull request.']

export default function TypingDots({ bounce = 5, typeMs = 1700 }: Props) {
  const { spring } = useFeel()
  const [n, setN] = useState(0)
  const [typing, setTyping] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => {
      if (typing) { setTyping(false); play('pop') } else { setN((v) => (v + 1) % replies.length); setTyping(true) }
    }, typing ? typeMs : 2200)
    return () => clearTimeout(t)
  }, [typing, typeMs])
  return (
    <div className="tb-typing" aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={`${n}-${typing}`} layout className="tb-bubble" style={{ originX: 0, originY: 1 }} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.1 } }} transition={spring}>
          {typing
            ? <span className="tb-dots" role="status" aria-label="El agente está escribiendo">{[0, 1, 2].map((i) => <motion.i key={i} animate={{ y: [0, -bounce, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.14, ease: 'easeInOut' }} />)}</span>
            : replies[n]}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
