import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Play } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { stagger?: number; rise?: number }

export default function SectionHero({ stagger = 70, rise = 22 }: Props) {
  const { spring } = useFeel()
  const [run, setRun] = useState(0)
  const item = (i: number) => ({ initial: { opacity: 0, y: rise, filter: 'blur(6px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, transition: { duration: 0.55, delay: (i * stagger) / 1000, ease: [0.2, 0.8, 0.2, 1] as const } })
  return (
    <section className="tb-sec tb-hero" key={run}>
      <i className="tb-hero-glow" aria-hidden />
      <motion.span className="tb-hero-pill" {...item(0)}><b>Nuevo</b> Agentes en segundo plano</motion.span>
      <h2>{['Entrega', 'software', 'mientras'].map((w, i) => <motion.span key={w} {...item(1 + i)}>{w} </motion.span>)}<motion.em {...item(4)}>duermes.</motion.em></h2>
      <motion.p {...item(5)}>Asigna la tarea, revisa el diff por la mañana. Tu agente trabaja en una rama aislada y te avisa cuando termina.</motion.p>
      <motion.div className="tb-hero-actions" {...item(6)}>
        <motion.button className="tb-btn tb-btn-accent" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} transition={spring} onClick={() => play('success')}>Empezar gratis <ArrowRight size={14} /></motion.button>
        <motion.button className="tb-btn" whileTap={{ scale: 0.96 }} onClick={() => { setRun((r) => r + 1); play('whoosh') }}><Play size={13} /> Repetir entrada</motion.button>
      </motion.div>
      <motion.ul className="tb-hero-proof" {...item(7)}><li><b>12 min</b> tarea promedio</li><li><b>94 %</b> diffs aceptados</li><li><b>0</b> configuración</li></motion.ul>
    </section>
  )
}
