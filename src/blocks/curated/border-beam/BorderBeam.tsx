// Adaptado de Magic UI y Motion Primitives (MIT): https://github.com/magicuidesign/magicui · https://github.com/ibelick/motion-primitives
import { useState } from 'react'
import { Plug } from 'lucide-react'
import './BorderBeam.css'

export function BorderBeam() {
  const [fast, setFast] = useState(false)
  return (
    <button type="button" className="cur-bb" data-fast={fast} aria-pressed={fast} aria-label={`Tacto MCP, 9 herramientas, 0 ms. Haz orbital ${fast ? 'rápido' : 'lento'}: pulsa para cambiar`} onClick={() => setFast(!fast)}>
      <span className="cur-bb-beam" aria-hidden />
      <span className="cur-bb-body">
        <span className="cur-bb-icon" aria-hidden><Plug size={18} /></span>
        <span className="cur-bb-text"><b>Tacto MCP</b><small>9 herramientas · 0 ms</small></span>
        <span className="cur-bb-live"><i aria-hidden />En línea</span>
      </span>
    </button>
  )
}
