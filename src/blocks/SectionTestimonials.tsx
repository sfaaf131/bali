import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { everyMs?: number }
const quotes = [
  { text: 'Dejamos de revisar interfaces a medio terminar. Ahora llegan con el detalle puesto.', name: 'Camila Soto', role: 'Líder de producto', hue: 18 },
  { text: 'El agente dejó de inventar animaciones: usa las que ya definimos y se nota.', name: 'Diego Paredes', role: 'Ingeniero de interfaz', hue: 210 },
  { text: 'Pasamos de tres días a una tarde para tener un panel presentable.', name: 'Laura Muñoz', role: 'Fundadora', hue: 150 },
]

export default function SectionTestimonials({ everyMs = 4200 }: Props) {
  const { spring } = useFeel()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setI((v) => (v + 1) % quotes.length), everyMs)
    return () => clearTimeout(t)
  }, [i, paused, everyMs])
  const q = quotes[i]
  return (
    <section className="tb-sec tb-quote" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.figure key={i} initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }} transition={{ duration: 0.28 }}>
          <blockquote>“{q.text}”</blockquote>
          <figcaption><i style={{ background: `oklch(0.72 0.14 ${q.hue})` }}>{q.name.split(' ').map((w) => w[0]).join('')}</i><span><strong>{q.name}</strong><small>{q.role}</small></span></figcaption>
        </motion.figure>
      </AnimatePresence>
      <div className="tb-quote-nav" role="tablist" aria-label="Testimonios">
        {quotes.map((x, n) => (
          <button key={x.name} role="tab" aria-selected={n === i} aria-label={`Testimonio de ${x.name}`} onClick={() => { setI(n); play('tick') }}>
            {n === i && <motion.i key={`${i}-${paused}`} initial={{ scaleX: 0 }} animate={{ scaleX: paused ? 0 : 1 }} transition={paused ? spring : { duration: everyMs / 1000, ease: 'linear' }} />}
          </button>
        ))}
      </div>
    </section>
  )
}
