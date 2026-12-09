// Adaptado de Motion Primitives (MIT), © Ibelick: https://github.com/ibelick/motion-primitives
import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { MessageCircle, Search, Settings, User } from 'lucide-react'
import './ToolbarDynamic.css'

const items = [[User, 'Usuario'], [MessageCircle, 'Mensajes'], [Search, 'Buscar'], [Settings, 'Ajustes']] as const

export function ToolbarDynamic() {
  const [active, setActive] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const reduce = useReducedMotion()
  const searching = active === 'Buscar'
  useEffect(() => { if (searching) input.current?.focus() }, [searching])
  return (
    <div className="cur-tb" role="toolbar" aria-label="Barra de herramientas" onKeyDown={(e) => { if (e.key === 'Escape') setActive(null) }}>
      <motion.div className="cur-tb-bar" layout transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}>
        {items.map(([Icon, label]) => {
          if (label === 'Buscar' && searching) {
            return (
              <motion.label key={label} className="cur-tb-search" layout initial={{ width: 40 }} animate={{ width: 190 }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}>
                <Search size={17} aria-hidden />
                <input ref={input} placeholder="Buscar…" aria-label="Buscar" onBlur={() => setActive(null)} />
              </motion.label>
            )
          }
          return (
            <motion.button key={label} type="button" layout className="cur-tb-btn" aria-label={label} aria-pressed={active === label} onClick={() => setActive(active === label ? null : label)}>
              <Icon size={18} aria-hidden />
            </motion.button>
          )
        })}
      </motion.div>
      <p className="cur-tb-note" role="status">{active && !searching ? `${active} activo` : 'Pulsa Buscar para expandir'}</p>
    </div>
  )
}
