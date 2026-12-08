import { useState, type KeyboardEvent } from 'react'
import { motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { ArrowLeft, ArrowRight, Shuffle } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { tilt?: number }
type Spring = { type: 'spring'; stiffness: number; damping: number; mass: number }

const cards = [
  { id: '01', title: 'Física', metric: '3 resortes globales', art: 'spring' },
  { id: '02', title: 'Audio', metric: '10 sonidos, 0 archivos', art: 'bars' },
  { id: '03', title: 'Contraste', metric: 'WCAG AA en claro y oscuro', art: 'contrast' },
  { id: '04', title: 'Agentes', metric: 'llms.txt y registro shadcn', art: 'nodes' },
] as const

function Art({ kind }: { kind: (typeof cards)[number]['art'] }) {
  return (
    <svg viewBox="0 0 120 44" className="tb-deck-art" aria-hidden>
      {kind === 'spring' && <path d="M2 38 C 20 38, 24 4, 44 6 S 66 30, 80 24 S 96 10, 118 12" />}
      {kind === 'bars' && [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <line key={i} x1={8 + i * 13} x2={8 + i * 13} y1={22 - [6, 14, 9, 20, 12, 18, 8, 15, 5][i]} y2={22 + [6, 14, 9, 20, 12, 18, 8, 15, 5][i]} />)}
      {kind === 'contrast' && <><circle cx="42" cy="22" r="17" className="tb-deck-fill" /><circle cx="78" cy="22" r="17" /></>}
      {kind === 'nodes' && <><path d="M18 22 H60 M60 22 L96 8 M60 22 L96 36" /><circle cx="18" cy="22" r="5" className="tb-deck-fill" /><circle cx="60" cy="22" r="5" /><circle cx="96" cy="8" r="5" /><circle cx="96" cy="36" r="5" /></>}
    </svg>
  )
}

function DeckCard({ card, depth, tilt, spring, reduced, onFling }: { card: (typeof cards)[number]; depth: number; tilt: number; spring: Spring; reduced: boolean; onFling: (dir: 1 | -1) => void }) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-220, 0, 220], reduced ? [0, 0, 0] : [-tilt, 0, tilt])
  const forward = useTransform(x, [20, 110], [0, 1])
  const back = useTransform(x, [-110, -20], [1, 0])
  const top = depth === 0
  return (
    <motion.article
      className="tb-deck-card" data-top={top} aria-hidden={!top} inert={!top}
      style={{ x, rotate, zIndex: 10 - depth }}
      drag={top ? 'x' : false} dragSnapToOrigin dragElastic={0.7}
      dragTransition={{ bounceStiffness: spring.stiffness, bounceDamping: spring.damping }}
      animate={{ scale: 1 - depth * 0.055, y: depth * 12, opacity: 1 }} transition={spring}
      onDragEnd={(_, info) => {
        const fast = Math.abs(info.velocity.x) > 350
        if (fast || Math.abs(info.offset.x) > 75) onFling((fast ? info.velocity.x : info.offset.x) > 0 ? 1 : -1)
        else play('tick')
      }}
    >
      <header><span>{card.id}</span><Art kind={card.art} /></header>
      <strong className="tb-deck-title">{card.title}</strong>
      <p>{card.metric}</p>
      <motion.b className="tb-deck-hint" data-side="r" style={{ opacity: forward }} aria-hidden>Siguiente →</motion.b>
      <motion.b className="tb-deck-hint" data-side="l" style={{ opacity: back }} aria-hidden>← Volver</motion.b>
    </motion.article>
  )
}

export default function InertiaDeck({ tilt = 14 }: Props) {
  const { spring } = useFeel()
  const reduced = !!useReducedMotion()
  const [order, setOrder] = useState([0, 1, 2, 3])
  const move = (dir: 1 | -1) => {
    setOrder((o) => (dir === 1 ? [...o.slice(1), o[0]] : [o[o.length - 1], ...o.slice(0, -1)]))
    play('whoosh')
  }
  const shuffle = () => {
    setOrder((o) => {
      const next = [...o]
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]]
      }
      return next
    })
    play('whoosh')
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); move(1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1) }
  }
  return (
    <div className="tb-deck">
      <div className="tb-deck-stack" tabIndex={0} role="group" aria-roledescription="mazo de tarjetas" aria-label={`Mazo de tarjetas, tarjeta ${order[0] + 1} de ${cards.length}. Usa las flechas izquierda y derecha.`} onKeyDown={onKey}>
        {[...order].reverse().map((id) => (
          <DeckCard key={id} card={cards[id]} depth={order.indexOf(id)} tilt={tilt} spring={spring} reduced={reduced} onFling={move} />
        ))}
      </div>
      <div className="tb-deck-bar">
        <button type="button" className="tb-icon-btn" aria-label="Tarjeta anterior" onClick={() => move(-1)}><ArrowLeft size={15} aria-hidden /></button>
        <output aria-live="polite">{order[0] + 1} / {cards.length}</output>
        <button type="button" className="tb-icon-btn" aria-label="Tarjeta siguiente" onClick={() => move(1)}><ArrowRight size={15} aria-hidden /></button>
        <button type="button" className="tb-btn" onClick={shuffle}><Shuffle size={14} aria-hidden /> Mezclar</button>
      </div>
    </div>
  )
}
