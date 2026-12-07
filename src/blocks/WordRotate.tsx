import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

type Props = { holdMs?: number; rise?: number }
const words = ['chats', 'agentes', 'paneles', 'formularios', 'tableros']

export default function WordRotate({ holdMs = 1800, rise = 26 }: Props) {
  const [i, setI] = useState(0)
  useEffect(() => { const id = setInterval(() => setI((v) => (v + 1) % words.length), holdMs); return () => clearInterval(id) }, [holdMs])
  return (
    <p className="tb-rotate" aria-label={`Construye ${words.join(', ')} con tacto`}>
      <span aria-hidden>Construye</span>
      <motion.span layout className="tb-rotate-slot" aria-hidden>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.b key={i} initial={{ y: rise, opacity: 0, rotateX: -70 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} exit={{ y: -rise, opacity: 0, rotateX: 70 }}>{words[i]}</motion.b>
        </AnimatePresence>
      </motion.span>
      <span aria-hidden>con tacto</span>
    </p>
  )
}
