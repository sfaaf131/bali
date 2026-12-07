import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { lift?: number }
const reasons = ['Incorrecta', 'Muy larga', 'No siguió la instrucción']

export default function FeedbackBar({ lift = 5 }: Props) {
  const { spring } = useFeel()
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [reason, setReason] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [spin, setSpin] = useState(0)
  const choose = (v: 'up' | 'down') => { setVote(vote === v ? null : v); setReason(null); play(vote === v ? 'off' : v === 'up' ? 'success' : 'tick') }
  return (
    <div className="tb-feedback">
      <p>El fallo venía de la caché: conservaba el token anterior después de renovar la sesión.</p>
      <div className="tb-feedback-bar" role="toolbar" aria-label="Acciones de la respuesta">
        <motion.button aria-label="Copiar" whileTap={{ scale: 0.85 }} onClick={() => { setCopied(true); play('pop'); setTimeout(() => setCopied(false), 1400) }}>{copied ? <Check size={15} /> : <Copy size={15} />}</motion.button>
        <motion.button aria-label="Buena respuesta" aria-pressed={vote === 'up'} whileTap={{ scale: 0.85 }} animate={vote === 'up' ? { y: [0, -lift, 0], rotate: [0, -14, 0] } : { y: 0, rotate: 0 }} onClick={() => choose('up')}><ThumbsUp size={15} /></motion.button>
        <motion.button aria-label="Mala respuesta" aria-pressed={vote === 'down'} whileTap={{ scale: 0.85 }} animate={vote === 'down' ? { y: [0, lift, 0], rotate: [0, -14, 0] } : { y: 0, rotate: 0 }} onClick={() => choose('down')}><ThumbsDown size={15} /></motion.button>
        <motion.button aria-label="Regenerar" whileTap={{ scale: 0.85 }} onClick={() => { setSpin((s) => s + 1); play('whoosh') }}><motion.span animate={{ rotate: spin * 360 }} transition={spring}><RefreshCw size={15} /></motion.span></motion.button>
      </div>
      <AnimatePresence initial={false}>
        {vote === 'down' && (
          <motion.div className="tb-feedback-why" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
            <div>
              {reason ? <span role="status">Gracias, lo anotamos.</span> : reasons.map((r, i) => (
                <motion.button key={r} className="tb-btn" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} onClick={() => { setReason(r); play('pop') }}>{r}</motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
