import { useState } from 'react'
import { motion } from 'motion/react'
import { play } from '../lib/sound'

type Props = { squash?: number }
const rows = ['Auto-approve commands', 'Haptic feedback', 'Reduced motion']

function Switch({ squash, label, initial }: { squash: number; label: string; initial: boolean }) {
  const [on, setOn] = useState(initial)
  const [pressed, setPressed] = useState(false)
  return (
    <label className="tb-switch-row">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={on}
        className="tb-switch"
        data-on={on}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onClick={() => { play(on ? 'off' : 'on'); setOn(!on) }}
      >
        <motion.span className="tb-switch-knob" layout animate={{ width: pressed ? 20 + squash : 20 }} />
      </button>
    </label>
  )
}

export default function SpringSwitch({ squash = 8 }: Props) {
  return (
    <div className="tb-switches">
      {rows.map((r, i) => <Switch key={r} label={r} squash={squash} initial={i === 1} />)}
    </div>
  )
}
