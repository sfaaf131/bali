import { useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { Check, ChevronsRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { threshold?: number }

export default function SlideConfirm({ threshold = 85 }: Props) {
  const { spring } = useFeel()
  const track = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const [done, setDone] = useState(false)
  const max = () => (track.current?.offsetWidth ?? 260) - 52
  const fill = useTransform(x, (v) => `${v + 48}px`)
  const fade = useTransform(x, [0, 120], [1, 0])
  const finish = (ok: boolean) => {
    if (ok) { setDone(true); play('success'); animate(x, max(), spring); setTimeout(() => { setDone(false); animate(x, 0, spring) }, 1800) }
    else { play('drop'); animate(x, 0, spring) }
  }
  return (
    <div ref={track} className="tb-slide" data-done={done}>
      <motion.span className="tb-slide-fill" style={{ width: fill }} />
      <motion.span className="tb-slide-label" style={{ opacity: fade }}>{done ? '' : 'Desliza para desplegar'}</motion.span>
      {done && <motion.span className="tb-slide-label" data-done initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>Despliegue confirmado</motion.span>}
      <motion.button className="tb-slide-thumb" style={{ x }} drag={done ? false : 'x'} dragConstraints={track} dragElastic={0.04} dragMomentum={false}
        aria-label="Desliza para desplegar. Con teclado: Enter" onDragStart={() => play('lift')}
        onDragEnd={() => finish(x.get() >= (max() * threshold) / 100)} onKeyDown={(e) => e.key === 'Enter' && !done && finish(true)} whileTap={{ scale: 0.95 }}>
        {done ? <Check size={18} /> : <ChevronsRight size={18} />}
      </motion.button>
    </div>
  )
}
