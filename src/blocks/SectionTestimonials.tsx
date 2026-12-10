import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Pause, Play as PlayIcon } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { everyMs?: number }
const quotes = [
  { text: 'Sample testimonial text for a customer quote about interface quality.', name: 'A. Example', role: 'Sample attribution', hue: 18 },
  { text: 'Use this space for a real customer quote once permission and attribution are confirmed.', name: 'M. Placeholder', role: 'Sample attribution', hue: 210 },
  { text: 'A short proof point can appear here with a name, role, and company your customers recognize.', name: 'R. Sample', role: 'Sample attribution', hue: 150 },
]

export default function SectionTestimonials({ everyMs = 4200 }: Props) {
  const { spring } = useFeel()
  const [i, setI] = useState(0)
  const [held, setHeld] = useState(false)
  const [stopped, setStopped] = useState(false)
  const paused = held || stopped
  useEffect(() => {
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setI((v) => (v + 1) % quotes.length), everyMs)
    return () => clearTimeout(t)
  }, [i, paused, everyMs])
  const q = quotes[i]
  const choose = (n: number) => { setI(n); setStopped(true); play('tick') }
  return (
    <section className="tb-sec tb-quote" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.figure key={i} initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }} transition={{ duration: 0.28 }}>
          <blockquote>“{q.text}”</blockquote>
          <figcaption><i style={{ background: `oklch(0.72 0.14 ${q.hue})` }}>{q.name.split(' ').map((w) => w[0]).join('')}</i><span><strong>{q.name}</strong><small>{q.role}</small></span></figcaption>
        </motion.figure>
      </AnimatePresence>
      <div className="tb-quote-controls">
        <div className="tb-quote-nav" role="group" aria-label="Choose testimonial">
          {quotes.map((x, n) => (
            <button key={x.name} type="button" aria-current={n === i} aria-label={`Show sample testimonial ${n + 1}`} onClick={() => choose(n)}>
              {n === i && <motion.i key={`${i}-${paused}`} initial={{ scaleX: 0 }} animate={{ scaleX: paused ? 0 : 1 }} transition={paused ? spring : { duration: everyMs / 1000, ease: 'linear' }} />}
            </button>
          ))}
        </div>
        <button type="button" className="tb-quote-toggle" aria-label={stopped ? 'Resume automatic rotation' : 'Pause automatic rotation'} aria-pressed={stopped} onClick={() => { setStopped(!stopped); play('tick') }}>
          {stopped ? <PlayIcon size={12} /> : <Pause size={12} />}
        </button>
      </div>
    </section>
  )
}
