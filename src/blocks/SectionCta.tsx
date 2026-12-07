import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { seconds?: number }

export default function SectionCta({ seconds = 9 }: Props) {
  const { spring } = useFeel()
  const [mail, setMail] = useState('')
  const [state, setState] = useState<'idle' | 'bad' | 'ok'>('idle')
  const send = (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(mail)) { setState('bad'); play('error'); return }
    setState('ok'); play('success')
  }
  return (
    <section className="tb-sec tb-cta" style={{ ['--tb-dur' as string]: `${seconds}s` }}>
      <i aria-hidden /><i aria-hidden />
      <h2>Tu próximo lanzamiento, <em>antes</em>.</h2>
      <p>Déjanos tu correo y te avisamos cuando abramos más cupos.</p>
      <AnimatePresence mode="wait" initial={false}>
        {state === 'ok' ? (
          <motion.p key="ok" className="tb-cta-ok" role="status" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={spring}>
            <span><Check size={14} strokeWidth={3} /></span> Anotado. <button className="tb-link" onClick={() => { setState('idle'); setMail('') }}>Usar otro correo</button>
          </motion.p>
        ) : (
          <motion.form key="form" noValidate onSubmit={send} exit={{ opacity: 0, scale: 0.96 }} animate={state === 'bad' ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.3 }}>
            <input type="email" value={mail} placeholder="tu@correo.com" aria-label="Correo" aria-invalid={state === 'bad'} aria-describedby="tb-cta-err" onChange={(e) => { setMail(e.target.value); setState('idle') }} />
            <motion.button type="submit" whileTap={{ scale: 0.95 }}>Avísame <ArrowRight size={14} /></motion.button>
            <small id="tb-cta-err" role="alert">{state === 'bad' ? 'Escribe un correo válido.' : ''}</small>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  )
}
