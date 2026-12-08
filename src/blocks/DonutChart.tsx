import { useState } from 'react'
import { motion } from 'motion/react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { thickness?: number; gap?: number }
const parts = [{ name: 'Entrada', value: 46 }, { name: 'Salida', value: 31 }, { name: 'Caché', value: 15 }, { name: 'Herramientas', value: 8 }]
const total = parts.reduce((s, p) => s + p.value, 0)
const R = 42, C = 2 * Math.PI * R
const segments = parts.reduce<{ name: string; value: number; len: number; offset: number }[]>((acc, p) => {
  const offset = acc.length ? acc[acc.length - 1].offset + acc[acc.length - 1].len : 0
  return [...acc, { ...p, len: (p.value / total) * C, offset }]
}, [])

export default function DonutChart({ thickness = 14, gap = 3 }: Props) {
  const { spring } = useFeel()
  const [hover, setHover] = useState<number | null>(null)
  const shown = hover === null ? { name: 'Tokens', value: total } : parts[hover]
  return (
    <div className="tb-donut">
      <div className="tb-donut-ring">
        <svg viewBox="0 0 100 100" role="img" aria-label={`Uso de tokens: ${parts.map((p) => `${p.name} ${p.value} %`).join(', ')}`}>
          {segments.map(({ name, len, offset }, i) => {
            return (
              <motion.circle key={name} cx="50" cy="50" r={R} fill="none" data-i={i} strokeLinecap="butt" transform="rotate(-90 50 50)"
                strokeDashoffset={-offset} initial={{ strokeDasharray: `0 ${C}`, strokeWidth: thickness }} animate={{ strokeDasharray: `${Math.max(0, len - gap)} ${C}`, strokeWidth: hover === i ? thickness + 4 : thickness, opacity: hover === null || hover === i ? 1 : 0.35 }}
                transition={{ ...spring, strokeDasharray: { duration: 0.7, delay: i * 0.08, ease: [0.2, 0.8, 0.2, 1] } }}
                onPointerEnter={() => { setHover(i); play('tick') }} onPointerLeave={() => setHover(null)} />
            )
          })}
        </svg>
        <div aria-live="polite"><strong>{shown.value}{hover === null ? 'k' : ' %'}</strong><small>{shown.name}</small></div>
      </div>
      <ul>
        {parts.map((p, i) => (
          <li key={p.name} data-i={i} data-dim={hover !== null && hover !== i} tabIndex={0} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
            <i />{p.name}<b>{p.value} %</b>
          </li>
        ))}
      </ul>
    </div>
  )
}
