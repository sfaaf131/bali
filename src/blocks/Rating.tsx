import { useState } from 'react'
import { motion } from 'motion/react'
import { Star } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { stars?: number; stagger?: number }
const words = ['Sin calificar', 'Mala', 'Regular', 'Buena', 'Muy buena', 'Excelente']

export default function Rating({ stars = 5, stagger = 45 }: Props) {
  const [value, setValue] = useState(3)
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="tb-rating">
      <div role="radiogroup" aria-label="Califica la respuesta" onPointerLeave={() => setHover(0)}>
        {Array.from({ length: stars }, (_, i) => {
          const n = i + 1, on = n <= shown
          return (
            <motion.button key={n} role="radio" aria-checked={value === n} aria-label={`${n} de ${stars}`} data-on={on}
              onPointerEnter={() => setHover(n)} onClick={() => { setValue(n === value ? 0 : n); play(n === stars ? 'success' : 'pop') }}
              animate={{ scale: on ? 1 : 0.86, rotate: on ? 0 : -12 }} whileHover={{ scale: 1.18 }} whileTap={{ scale: 0.8 }} transition={{ type: 'spring', stiffness: 500, damping: 16, delay: on ? (i * stagger) / 1000 : 0 }}>
              <Star size={26} fill={on ? 'currentColor' : 'none'} />
            </motion.button>
          )
        })}
      </div>
      <small aria-live="polite">{words[Math.round((shown / stars) * 5)]}</small>
    </div>
  )
}
