import { useState } from 'react'
import { motion } from 'motion/react'
import { play } from '../lib/sound'

type Props = { offset?: number; turn?: number }
const cards = [
  { tag: 'Idea', text: 'Un atajo para repetir el último comando.' },
  { tag: 'Bug', text: 'El aviso se queda abierto al cambiar de pestaña.' },
  { tag: 'Mejora', text: 'Agrupar los cambios del agente por archivo.' },
  { tag: 'Pregunta', text: '¿Mostramos el costo de cada respuesta?' },
]

export default function CardStack({ offset = 10, turn = 4 }: Props) {
  const [order, setOrder] = useState(cards.map((_, i) => i))
  const next = () => { play('whoosh'); setOrder(([first, ...rest]) => [...rest, first]) }
  return (
    <div className="tb-stack" style={{ paddingBottom: offset * (cards.length - 1) }}>
      {order.map((id, depth) => {
        const top = depth === 0
        return (
          <motion.article key={id} className="tb-stack-card" data-top={top}
            animate={{ y: depth * offset, scale: 1 - depth * 0.05, rotate: top ? 0 : (depth % 2 ? turn : -turn), opacity: depth > 2 ? 0 : 1 }}
            style={{ zIndex: cards.length - depth }}
            drag={top ? 'x' : false} dragSnapToOrigin dragElastic={0.6}
            onDragStart={() => play('lift')}
            onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 80) next(); else play('drop') }}
            whileDrag={{ rotate: 6, cursor: 'grabbing' }}>
            <small>{cards[id].tag}</small>
            <p>{cards[id].text}</p>
          </motion.article>
        )
      })}
      <button className="tb-link" onClick={next}>Siguiente tarjeta</button>
    </div>
  )
}
