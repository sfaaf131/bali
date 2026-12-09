// Adaptado de SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './WalletCard.css'

const cards = [
  { id: 'obsidiana', name: 'Obsidiana', number: '•••• 4821', holder: 'Ines Vidal', tone: 'obsidian' },
  { id: 'zafiro', name: 'Zafiro', number: '•••• 9034', holder: 'Ines Vidal', tone: 'sapphire' },
  { id: 'titanio', name: 'Titanio', number: '•••• 1176', holder: 'Ines Vidal', tone: 'titanium' },
] as const

export function WalletCard() {
  const [order, setOrder] = useState<string[]>(cards.map((c) => c.id))
  const reduce = useReducedMotion()
  const front = order[order.length - 1]
  const bring = (id: string) => setOrder((o) => [...o.filter((x) => x !== id), id])
  return (
    <div className="cur-wallet" role="group" aria-label="Tarjetas de la cartera">
      {cards.map((c) => {
        const depth = order.length - 1 - order.indexOf(c.id)
        return (
          <motion.button
            key={c.id} type="button" className="cur-wallet-card" data-tone={c.tone} aria-pressed={front === c.id}
            onClick={() => bring(c.id)}
            animate={{ y: depth * -42, scale: 1 - depth * 0.04, zIndex: 10 - depth }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
          >
            <span className="cur-wallet-top"><b>{c.name}</b><i aria-hidden /></span>
            <span className="cur-wallet-chip" aria-hidden />
            <span className="cur-wallet-bottom"><span>{c.number}</span><small>{c.holder}</small></span>
          </motion.button>
        )
      })}
    </div>
  )
}
