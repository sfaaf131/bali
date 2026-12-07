import { useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { Check } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { length?: number; code?: string }
type Status = 'idle' | 'checking' | 'ok' | 'bad'

export default function OtpField({ length = 6, code = '246810' }: Props) {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [focused, setFocused] = useState(false)
  const shake = useAnimationControls()
  const input = useRef<HTMLInputElement>(null)
  const expected = code.slice(0, length).padEnd(length, '0')

  const change = (raw: string) => {
    if (status === 'checking' || status === 'ok') return
    const next = raw.replace(/\D/g, '').slice(0, length)
    if (next.length > value.length) play('tick')
    setValue(next)
    setStatus('idle')
    if (next.length === length) {
      setStatus('checking')
      setTimeout(() => {
        if (next === expected) { setStatus('ok'); play('success') }
        else {
          setStatus('bad'); play('error')
          void shake.start({ x: [0, -9, 8, -6, 4, 0], transition: { duration: 0.36 } })
          setTimeout(() => { setValue(''); setStatus('idle'); input.current?.focus() }, 900)
        }
      }, 650)
    }
  }

  return (
    <div className="tb-otp">
      <motion.div className="tb-otp-boxes" data-status={status} animate={shake} onClick={() => input.current?.focus()}>
        <input
          ref={input}
          className="tb-otp-input"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label={`Código de ${length} dígitos`}
          value={value}
          onChange={(e) => change(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {Array.from({ length }, (_, i) => (
          <span key={i} className="tb-otp-box" data-active={focused && i === Math.min(value.length, length - 1) && status === 'idle'}>
            <AnimatePresence mode="popLayout">
              {value[i] && (
                <motion.span key={value[i] + i} initial={{ y: 12, opacity: 0, scale: 0.6 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -10, opacity: 0 }}>
                  {value[i]}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        ))}
      </motion.div>
      <p className="tb-otp-hint" aria-live="polite">
        {status === 'ok' ? <><Check size={14} /> Código verificado</>
          : status === 'bad' ? 'Ese código no coincide'
          : status === 'checking' ? 'Verificando…'
          : <>Prueba con <code>{expected}</code></>}
      </p>
      {status === 'ok' && <button className="tb-link" onClick={() => { setValue(''); setStatus('idle') }}>Reiniciar</button>}
    </div>
  )
}
