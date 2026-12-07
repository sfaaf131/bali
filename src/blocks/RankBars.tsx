import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { useFeel } from '../lib/feel'

type Props = { everyMs?: number; rows?: number }
const names = ['agente-web', 'agente-api', 'revisor', 'migrador', 'documentador', 'probador']
const seedValues = [82, 64, 51, 38, 27, 19]

export default function RankBars({ everyMs = 2200, rows = 5 }: Props) {
  const { spring } = useFeel()
  const [values, setValues] = useState(seedValues)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setValues((v) => v.map((n) => Math.max(8, Math.min(99, n + Math.round((Math.random() - 0.45) * 26))))), everyMs)
    return () => clearInterval(t)
  }, [everyMs])
  const data = names.slice(0, rows).map((name, i) => ({ name, value: values[i] })).sort((a, b) => b.value - a.value)
  const top = data[0].value
  return (
    <div className="tb-rank">
      <header><strong>Tareas por agente</strong><small>en vivo</small></header>
      <ol>
        {data.map((d, i) => (
          <motion.li key={d.name} layout transition={spring}>
            <span className="tb-rank-pos">{i + 1}</span>
            <span className="tb-rank-name">{d.name}</span>
            <span className="tb-rank-bar"><motion.i data-top={i === 0} animate={{ width: `${(d.value / top) * 100}%` }} transition={spring} /></span>
            <b>{d.value}</b>
          </motion.li>
        ))}
      </ol>
    </div>
  )
}
