import type { CSSProperties } from 'react'

type Props = { seconds?: number; gap?: number }
const rows = [
  ['Resortes', 'Sonido', 'Teclado', 'Tema oscuro', 'Prompts', 'Registro', 'TypeScript'],
  ['Agentes', 'Streaming', 'Gráficos', 'Fondos', 'Formularios', 'Accesible', 'Sin runtime'],
]

export default function Marquee({ seconds = 22, gap = 10 }: Props) {
  return (
    <div className="tb-marquee" style={{ '--tb-dur': `${seconds}s`, '--tb-gap': `${gap}px` } as CSSProperties}>
      {rows.map((row, r) => (
        <div key={r} className="tb-marquee-row" data-reverse={r % 2 === 1}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {row.map((w, i) => <li key={w} data-accent={(i + r) % 4 === 0}>{w}</li>)}
            </ul>
          ))}
        </div>
      ))}
    </div>
  )
}
