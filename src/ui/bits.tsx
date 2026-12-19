import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { IcoCheck as Check, IcoAlert as CircleAlert, IcoCopy as Copy } from './icons'
import { FEELS, useFeel, type FeelName } from '../lib/feel'
import { onRovingKey } from '../lib/roving'
import { play } from '../lib/sound'

export function CopyButton({ text, label = 'Copy', className = 'btn btn-quiet', icon = true, disabled, name }: { text: string | (() => Promise<string | null>); label?: string; className?: string; icon?: boolean; disabled?: boolean; name?: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(reset.current), [])
  const message = status === 'copied' ? 'Copied' : status === 'failed' ? 'Failed to copy' : label || (name ? `Copy command for ${name}` : 'Copy command')
  const copy = async () => {
    if (disabled) return
    clearTimeout(reset.current)
    try {
      const value = typeof text === 'function' ? await text() : text
      if (!value) {
        setStatus('failed')
      } else {
        await navigator.clipboard.writeText(value)
        setStatus('copied')
        play('pop')
      }
    } catch {
      setStatus('failed')
    }
    reset.current = setTimeout(() => setStatus('idle'), 1800)
  }
  return (
    <motion.button type="button" disabled={disabled} className={className} whileTap={{ scale: 0.96 }} onClick={copy} aria-live="polite" aria-label={message} title={label ? undefined : message}>
      {icon && (
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={status} className="ico" aria-hidden="true" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
            {status === 'copied' ? <Check size={14} /> : status === 'failed' ? <CircleAlert size={14} /> : <Copy size={14} />}
          </motion.span>
        </AnimatePresence>
      )}
      {label && message}
    </motion.button>
  )
}

export function Command({ children }: { children: string }) {
  return (
    <div className="command">
      <span className="command-prompt">$</span>
      <code>{children}</code>
      <CopyButton text={children} label="" className="command-copy" />
    </div>
  )
}

export function FeelPicker({ id = 'feel' }: { id?: string }) {
  const { feel, setFeel, customSpring } = useFeel()
  return (
    <div className="seg" role="radiogroup" aria-label="Motion preset">
      {(Object.keys(FEELS) as FeelName[]).map((f) => (
        <button type="button" key={f} role="radio" aria-checked={!customSpring && feel === f} tabIndex={feel === f ? 0 : -1} className="seg-item" onClick={() => { setFeel(f); play('tick') }} onKeyDown={(e) => onRovingKey(e, Object.keys(FEELS) as FeelName[], feel, (next) => { setFeel(next); play('tick') })}>
          {!customSpring && feel === f && <motion.span layoutId={`${id}-seg`} className="seg-pill" />}
          <span>{FEELS[f].label}</span>
        </button>
      ))}
    </div>
  )
}
