// Adaptado de SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import './PriceFlow.css'

function Digit({ value, direction }: { value: string; direction: number }) {
  const reduce = useReducedMotion()
  return (
    <span className="cur-pf-digit" aria-hidden>
      <AnimatePresence initial={false}>
        <motion.span key={value} initial={{ y: reduce ? 0 : direction * 100 + '%', opacity: reduce ? 0 : 1 }} animate={{ y: '0%', opacity: 1 }} exit={{ y: reduce ? 0 : direction * -100 + '%', opacity: reduce ? 0 : 1, position: 'absolute' }} transition={{ type: 'spring', stiffness: 360, damping: 32 }}>{value}</motion.span>
      </AnimatePresence>
    </span>
  )
}

export function PriceFlow() {
  const [yearly, setYearly] = useState(false)
  const [dir, setDir] = useState(1)
  const price = yearly ? 24 : 29
  const text = String(price).padStart(2, '0')
  const toggle = () => { setDir(yearly ? 1 : -1); setYearly(!yearly) }
  return (
    <div className="cur-pf">
      <div className="cur-pf-switch">
        <span data-on={!yearly}>Mensual</span>
        <button type="button" role="switch" aria-checked={yearly} aria-label="Facturación anual" onClick={toggle}><i /></button>
        <span data-on={yearly}>Anual</span>
      </div>
      <p className="cur-pf-price" aria-live="polite"><span className="cur-pf-cur" aria-hidden>$</span><Digit value={text[0]} direction={dir} /><Digit value={text[1]} direction={dir} /><small>/mes</small><span className="cur-pf-sr">{`${price} dólares al mes`}</span></p>
      <span className="cur-pf-badge" data-show={yearly}>Ahorras 17 %</span>
    </div>
  )
}
