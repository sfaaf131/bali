import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Sparkle } from 'lucide-react'

type Props = { seconds?: number; holdMs?: number }
const phases = ['Leyendo el repositorio', 'Buscando la causa', 'Escribiendo el parche', 'Corriendo las pruebas']

export default function ShimmerText({ seconds = 1.6, holdMs = 2200 }: Props) {
  const [i, setI] = useState(0)
  useEffect(() => { const id = setInterval(() => setI((v) => (v + 1) % phases.length), holdMs); return () => clearInterval(id) }, [holdMs])
  return (
    <div className="tb-think" role="status" aria-live="polite">
      <motion.span className="tb-think-ico" animate={{ rotate: 360 }} transition={{ duration: 4, ease: 'linear', repeat: Infinity }}><Sparkle size={15} /></motion.span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={i} className="tb-think-text" style={{ animationDuration: `${seconds}s` }}
          initial={{ y: 12, opacity: 0, filter: 'blur(4px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }} exit={{ y: -12, opacity: 0, filter: 'blur(4px)' }}
          transition={{ duration: 0.28 }}>
          {phases[i]}…
        </motion.span>
      </AnimatePresence>
    </div>
  )
}
