// Adapted from Motion Primitives (MIT), © 2024 ibelick: https://github.com/ibelick/motion-primitives
import { useState } from 'react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import './TextMorph.css'

const phrases = ['Install block', 'Ready in your repo', 'Zero dependencies']

function chars(text: string) {
  const seen: Record<string, number> = {}
  return text.split('').map((ch) => { seen[ch] = (seen[ch] ?? 0) + 1; return { ch, id: `${ch}-${seen[ch]}` } })
}

export function TextMorph() {
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  const text = phrases[i]
  return (
    <button type="button" className="cur-morph" onClick={() => setI((i + 1) % phrases.length)} aria-label={`${text}. Press to change the phrase`}>
      <LayoutGroup>
        <span className="cur-morph-text" aria-hidden>
          {chars(text).map(({ ch, id }) => (
            <motion.span key={id} layout="position" layoutId={`cur-morph-${id}`} className="cur-morph-ch" transition={reduce ? { duration: 0 } : undefined}>{ch === ' ' ? '\u00a0' : ch}</motion.span>
          ))}
        </span>
      </LayoutGroup>
      <span className="cur-morph-dots" aria-hidden>{phrases.map((p, k) => <i key={p} data-on={k === i} />)}</span>
    </button>
  )
}
