import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy } from 'lucide-react'
import { FEELS, SKINS, useFeel, type FeelName, type SkinName } from '../lib/feel'
import { play } from '../lib/sound'

export function CopyButton({ text, label = 'Copiar', className = 'btn btn-quiet', icon = true }: { text: string; label?: string; className?: string; icon?: boolean }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(text) } catch { /* portapapeles no disponible */ }
    play('pop'); setDone(true); setTimeout(() => setDone(false), 1400)
  }
  return (
    <motion.button className={className} whileTap={{ scale: 0.96 }} onClick={copy} aria-live="polite">
      {icon && (
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={String(done)} className="ico" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
            {done ? <Check size={14} /> : <Copy size={14} />}
          </motion.span>
        </AnimatePresence>
      )}
      {done ? 'Copiado' : label}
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
  const { feel, setFeel } = useFeel()
  return (
    <div className="seg" role="radiogroup" aria-label="Estilo de movimiento">
      {(Object.keys(FEELS) as FeelName[]).map((f) => (
        <button key={f} role="radio" aria-checked={feel === f} className="seg-item" onClick={() => { setFeel(f); play('tick') }}>
          {feel === f && <motion.span layoutId={`${id}-seg`} className="seg-pill" />}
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
        <button key={s} role="radio" aria-checked={skin === s} aria-label={SKINS[s].label} title={SKINS[s].label} onClick={() => { setSkin(s); play('pop') }}>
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
