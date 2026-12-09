import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { IcoCheck as Check, IcoAlert as CircleAlert, IcoCopy as Copy } from './icons'
import { FEELS, SKINS, useFeel, type FeelName, type SkinName } from '../lib/feel'
import { play } from '../lib/sound'

export function CopyButton({ text, label = 'Copiar', className = 'btn btn-quiet', icon = true, disabled, name }: { text: string; label?: string; className?: string; icon?: boolean; disabled?: boolean; name?: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(reset.current), [])
  const message = status === 'copied' ? 'Copiado' : status === 'failed' ? 'No se pudo copiar' : label || (name ? `Copiar comando de ${name}` : 'Copiar comando')
  const copy = async () => {
    if (disabled) return
    clearTimeout(reset.current)
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
      play('pop')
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
    <div className="seg" role="radiogroup" aria-label="Estilo de movimiento">
      {(Object.keys(FEELS) as FeelName[]).map((f) => (
        <button type="button" key={f} role="radio" aria-checked={!customSpring && feel === f} className="seg-item" onClick={() => { setFeel(f); play('tick') }}>
          {!customSpring && feel === f && <motion.span layoutId={`${id}-seg`} className="seg-pill" />}
          <span>{FEELS[f].label}</span>
        </button>
      ))}
    </div>
  )
}

export function SkinPicker({ labels = false, id = 'skin' }: { labels?: boolean; id?: string }) {
  const { skin, setSkin } = useFeel()
  return (
    <div className="skins" data-labels={labels} role="radiogroup" aria-label="Piel del sitio">
      {(Object.keys(SKINS) as SkinName[]).map((s) => (
        <button type="button" key={s} role="radio" aria-checked={skin === s} aria-label={SKINS[s].label} title={SKINS[s].label} onClick={() => { setSkin(s); play('pop') }}>
          <i style={{ background: SKINS[s].swatch }}>{skin === s && <motion.b layoutId={`${id}-ring`} />}</i>
          {labels && <span>{SKINS[s].label}</span>}
        </button>
      ))}
    </div>
  )
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, delay, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  )
}

export const Eyebrow = ({ children }: { children: ReactNode }) => <span className="eyebrow">{children}</span>
