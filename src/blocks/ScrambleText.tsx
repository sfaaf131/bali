import { useEffect, useState } from 'react'
import { play } from '../lib/sound'

type Props = { speed?: number; trail?: number }
const lines = ['Deploying to production', 'Compiling 214 modules', 'All tests passing']
const glyphs = '▚▞▙▟▛▜01<>/=+*#'

export default function ScrambleText({ speed = 34, trail = 7 }: Props) {
  const [line, setLine] = useState(0)
  return <ScrambleLine key={`${line}-${speed}-${trail}`} target={lines[line]} speed={speed} trail={trail} onNext={() => { play('tick'); setLine((l) => (l + 1) % lines.length) }} />
}

function ScrambleLine({ target, speed, trail, onNext }: Required<Props> & { target: string; onNext: () => void }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setN((v) => { if (v >= target.length + trail) { clearInterval(id); return v } return v + 1 }), speed)
    return () => clearInterval(id)
  }, [target, speed, trail])
  const text = target.split('').map((ch, i) => {
    if (i < n - trail || ch === ' ') return ch
    if (i < n) return glyphs[(i * 7 + n * 3) % glyphs.length]
    return '\u00a0'
  })
  return (
    <button type="button" className="tb-scramble" aria-label={`${target} Click for the next line`} onClick={onNext}>
      <span aria-hidden>{text.map((ch, i) => <i key={i} data-done={i < n - trail}>{ch}</i>)}</span>{' '}
      <small>Click for the next line</small>
    </button>
  )
}
