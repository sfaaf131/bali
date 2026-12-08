import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Code2, Copy, Pin, Plus, Share2, SlidersHorizontal, Volume2 } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play, type SoundName } from '../lib/sound'

type Props = { radius?: number }

const actions: { label: string; Icon: typeof Copy; sound: SoundName }[] = [
  { label: 'Copiar', Icon: Copy, sound: 'pop' },
  { label: 'Ajustar', Icon: SlidersHorizontal, sound: 'tick' },
  { label: 'Código', Icon: Code2, sound: 'on' },
  { label: 'Sonido', Icon: Volume2, sound: 'tick' },
  { label: 'Compartir', Icon: Share2, sound: 'pop' },
  { label: 'Fijar', Icon: Pin, sound: 'on' },
]
const STEP = 360 / actions.length
const place = (i: number, radius: number) => {
  const a = ((-90 + i * STEP) * Math.PI) / 180
  return { x: Math.cos(a) * radius, y: Math.sin(a) * radius }
}

export default function RadialMenu({ radius = 78 }: Props) {
  const { spring } = useFeel()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<number | null>(null)
  const [last, setLast] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const press = useRef<{ wasOpen: boolean; moved: boolean } | null>(null)
  const viaKeyboard = useRef(false)
  const size = 2 * (radius + 34)

  useEffect(() => {
    if (open && viaKeyboard.current) items.current[0]?.focus()
  }, [open])

  const close = () => { viaKeyboard.current = false; setOpen(false); setActive(null) }
  const select = (i: number) => {
    play(actions[i].sound)
    setLast(actions[i].label)
    close()
    trigger.current?.focus()
  }
  const nearest = (e: PointerEvent) => {
    const box = trigger.current?.getBoundingClientRect()
    if (!box) return null
    const dx = e.clientX - (box.left + box.width / 2), dy = e.clientY - (box.top + box.height / 2)
    if (Math.hypot(dx, dy) < 34) return null
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI
    let best = 0, gap = 360
    actions.forEach((_, i) => {
      const d = Math.abs((((deg - (-90 + i * STEP)) % 360) + 540) % 360 - 180)
      if (d < gap) { gap = d; best = i }
    })
    return best
  }
  const onItemKey = (e: KeyboardEvent, i: number) => {
    const go = (n: number) => { e.preventDefault(); items.current[(n + actions.length) % actions.length]?.focus() }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(i + 1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(i - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(actions.length - 1)
    else if (e.key === 'Escape') { e.preventDefault(); close(); trigger.current?.focus() }
  }

  return (
    <div className="tb-radial-host">
      <div
        className="tb-radial" style={{ width: size, height: size }}
        onBlur={(e) => { if (open && !e.currentTarget.contains(e.relatedTarget)) close() }}
      >
        <AnimatePresence>
          {open && (
            <div className="tb-radial-menu" role="menu" aria-label="Acciones">
              {actions.map(({ label, Icon }, i) => {
                const p = place(i, radius)
                return (
                  <motion.button
                    key={label} ref={(el) => { items.current[i] = el }} type="button" role="menuitem" aria-label={label} title={label}
                    className="tb-radial-item" data-on={active === i}
                    initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }} animate={{ x: p.x, y: p.y, scale: 1, opacity: 1 }} exit={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
                    transition={{ ...spring, delay: i * 0.025 }}
                    onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(i)}
                    onKeyDown={(e) => onItemKey(e, i)} onClick={() => select(i)}
                  >
                    <Icon size={18} aria-hidden />
                  </motion.button>
                )
              })}
            </div>
          )}
        </AnimatePresence>
        <button
          ref={trigger} type="button" className="tb-radial-trigger" aria-haspopup="menu" aria-expanded={open} aria-label={open ? 'Cerrar menú radial' : 'Abrir menú radial'}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            press.current = { wasOpen: open, moved: false }
            if (!open) { setOpen(true); play('tick') }
          }}
          onPointerMove={(e) => {
            if (!press.current) return
            const n = nearest(e)
            if (n !== null) press.current.moved = true
            setActive(n)
          }}
          onPointerUp={() => {
            const p = press.current
            press.current = null
            if (!p) return
            if (p.moved && active !== null) select(active)
            else if (p.wasOpen) close()
          }}
          onPointerCancel={() => { press.current = null }}
          onClick={(e) => {
            if (e.detail !== 0) return
            if (open) close()
            else { viaKeyboard.current = true; setOpen(true); play('tick') }
          }}
          onKeyDown={(e) => { if (e.key === 'Escape' && open) close() }}
        >
          <motion.span animate={{ rotate: open ? 45 : 0 }} transition={spring}><Plus size={22} aria-hidden /></motion.span>
        </button>
      </div>
      <p className="tb-radial-status" aria-live="polite">{last ? <>Última acción: <b>{last}</b></> : 'Pulsa o mantén y arrastra'}</p>
    </div>
  )
}
