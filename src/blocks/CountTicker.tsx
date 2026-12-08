import { useState } from 'react'
import { motion } from 'motion/react'
import { Minus, Plus } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { start?: number; step?: number }

function Digit({ char }: { char: string }) {
  if (!/\d/.test(char)) return <span className="tb-ticker-sep">{char}</span>
  return (
    <span className="tb-ticker-col">
      <motion.span className="tb-ticker-reel" animate={{ y: `${-Number(char) * 10}%` }}>
        {Array.from({ length: 10 }, (_, n) => <span key={n}>{n}</span>)}
      </motion.span>
    </span>
  )
}

export default function CountTicker({ start = 48215, step = 1379 }: Props) {
  return <CountTickerInner key={start} start={start} step={step} />
}

function CountTickerInner({ start, step }: Required<Props>) {
  const [delta, setDelta] = useState(0)
  const value = Math.max(0, start + delta)
  const chars = value.toLocaleString('es-CL').split('')
  const bump = (d: number) => { play('tick'); setDelta(value + d < 0 ? -start : delta + d) }
  return (
    <div className="tb-ticker">
      <span className="tb-ticker-label">Tokens usados hoy</span>
      <div className="tb-ticker-value" aria-live="polite" aria-label={String(value)}>
        {chars.map((c, i) => <Digit key={chars.length - i} char={c} />)}
      </div>
      <div className="tb-ticker-actions">
        <motion.button className="tb-icon-btn" whileTap={{ scale: 0.88 }} aria-label="Restar" onClick={() => bump(-step)}><Minus size={15} /></motion.button>
        <motion.button className="tb-icon-btn" whileTap={{ scale: 0.88 }} aria-label="Sumar" onClick={() => bump(step)}><Plus size={15} /></motion.button>
      </div>
    </div>
  )
}
