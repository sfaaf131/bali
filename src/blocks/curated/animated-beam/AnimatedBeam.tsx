// Adaptado de Magic UI (MIT), © Magic UI: https://github.com/magicuidesign/magicui
import { useId } from 'react'
import { Bot, FileText, Plug, Terminal } from 'lucide-react'
import './AnimatedBeam.css'

const sources = [[FileText, 'Prompt', 36], [Bot, 'Docs', 96], [Plug, 'MCP', 156], [Terminal, 'Código', 216]] as const

export function AnimatedBeam() {
  const id = useId()
  return (
    <div className="cur-beam" role="img" aria-label="Cuatro fuentes (Prompt, Docs, MCP y Código) fluyen hacia un núcleo y producen una interfaz">
      <svg viewBox="0 0 380 252" aria-hidden>
        <defs>
          <linearGradient id={`${id}-g`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#ff6a35" stopOpacity="0" /><stop offset="0.5" stopColor="#ff6a35" /><stop offset="1" stopColor="#ffd2b8" />
          </linearGradient>
        </defs>
        {sources.map(([, , y], i) => <path key={`b${i}`} d={`M 92 ${y + 18} C 140 ${y + 18}, 150 126, 190 126`} className="cur-beam-base" />)}
        <path d="M 214 126 L 270 126" className="cur-beam-base" />
        {sources.map(([, , y], i) => <path key={`l${i}`} d={`M 92 ${y + 18} C 140 ${y + 18}, 150 126, 190 126`} className="cur-beam-light" stroke={`url(#${id}-g)`} style={{ animationDelay: `${i * -0.45}s` }} />)}
        <path d="M 214 126 L 270 126" className="cur-beam-light" stroke={`url(#${id}-g)`} />
      </svg>
      {sources.map(([Icon, label, y]) => <span key={label} className="cur-beam-pill" style={{ top: y }}><Icon size={14} aria-hidden />{label}</span>)}
      <span className="cur-beam-core" aria-hidden><i /></span>
      <span className="cur-beam-out">UI</span>
    </div>
  )
}
