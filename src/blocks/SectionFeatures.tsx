import { motion } from 'motion/react'
import { GitBranch, ShieldCheck, Zap } from 'lucide-react'
import { useFeel } from '../lib/feel'

type Props = { lift?: number }

export default function SectionFeatures({ lift = 4 }: Props) {
  const { spring } = useFeel()
  const hover = { whileHover: { y: -lift }, transition: spring }
  return (
    <section className="tb-sec tb-feat">
      <header><small>Por qué funciona</small><h2>Tres piezas, ningún paso manual.</h2></header>
      <div className="tb-feat-grid">
        <motion.article className="tb-feat-wide" {...hover}>
          <div><GitBranch size={18} /><h3>Ramas aisladas</h3><p>Cada tarea vive en su propia rama. Nada toca tu trabajo hasta que lo apruebas.</p></div>
          <svg viewBox="0 0 200 90" aria-hidden>
            <path d="M10 60 H190" className="tb-feat-base" />
            <motion.path d="M50 60 C70 60 70 24 96 24 H140 C162 24 162 60 178 60" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, ease: 'easeInOut' }} />
            {[50, 96, 140, 178].map((x, i) => <motion.circle key={x} cx={x} cy={i === 0 || i === 3 ? 60 : 24} r="5" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.3 }} />)}
          </svg>
        </motion.article>
        <motion.article {...hover}>
          <Zap size={18} /><h3>Respuesta inmediata</h3><p>Verás el primer cambio en segundos.</p>
          <div className="tb-feat-bars" aria-hidden>{[38, 62, 46, 84, 58, 96].map((h, i) => <motion.i key={i} initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ ...spring, delay: i * 0.05 }} style={{ height: `${h}%` }} />)}</div>
        </motion.article>
        <motion.article {...hover}>
          <ShieldCheck size={18} /><h3>Permisos claros</h3><p>Tú decides qué puede ejecutar.</p>
          <ul className="tb-feat-perms" aria-hidden>{['leer', 'escribir', 'desplegar'].map((p, i) => <li key={p} data-on={i < 2}><i />{p}</li>)}</ul>
        </motion.article>
      </div>
    </section>
  )
}
