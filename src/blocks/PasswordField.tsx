import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Eye, EyeOff } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { min?: number }
const names = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong']

export default function PasswordField({ min = 10 }: Props) {
  const { spring } = useFeel()
  const rulesId = useId()
  const [value, setValue] = useState('tacto2026')
  const [show, setShow] = useState(false)
  const rules = [
    { ok: value.length >= min, text: `${min}+ chars` },
    { ok: /[A-Z]/.test(value) && /[a-z]/.test(value), text: 'Upper & lower' },
    { ok: /\d/.test(value), text: 'One number' },
    { ok: /[^A-Za-z0-9]/.test(value), text: 'One symbol' },
  ]
  const score = rules.filter((r) => r.ok).length
  return (
    <div className="tb-pass" data-score={score}>
      <label>
        <input type={show ? 'text' : 'password'} value={value} aria-label="Password" aria-describedby={rulesId} autoComplete="off" spellCheck={false}
          onChange={(e) => { const next = e.target.value; setValue(next) }} />
        <button type="button" className="tb-icon-btn" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => { setShow(!show); play('tick') }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={String(show)} initial={{ scaleY: 0.2, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }} exit={{ scaleY: 0.2, opacity: 0 }} transition={{ duration: 0.1 }}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</motion.span>
          </AnimatePresence>
        </button>
      </label>
      <div className="tb-pass-bars" aria-hidden>{[1, 2, 3, 4].map((n) => <i key={n}><motion.b animate={{ scaleX: n <= score ? 1 : 0 }} transition={{ ...spring, delay: n <= score ? (n - 1) * 0.04 : 0 }} /></i>)}</div>
      <small aria-live="polite">{names[score]}</small>
      <ul id={rulesId}>
        {rules.map((r) => (
          <li key={r.text} data-ok={r.ok}>
            <span><motion.b animate={{ scale: r.ok ? 1 : 0 }} transition={spring}><Check size={10} strokeWidth={3} /></motion.b></span>{r.text}
          </li>
        ))}
      </ul>
    </div>
  )
}
