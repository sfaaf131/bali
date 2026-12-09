// Adapted from Magic UI and Motion Primitives (MIT): https://github.com/magicuidesign/magicui · https://github.com/ibelick/motion-primitives
import { useState } from 'react'
import type { SVGProps } from 'react'
import './BorderBeam.css'

const icon = (d: string) => function Icon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" {...props}><path d={d} /></svg>
}
const Plug = icon('M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0ZM12 18v3')

export function BorderBeam() {
  const [fast, setFast] = useState(false)
  return (
    <button type="button" className="cur-bb" data-fast={fast} aria-pressed={fast} aria-label={`Tacto MCP 9 tools · 0 ms Online — orbiting ${fast ? 'fast' : 'slow'}, press to change speed`} onClick={() => setFast(!fast)}>
      <span className="cur-bb-beam" aria-hidden />
      <span className="cur-bb-body">
        <span className="cur-bb-icon" aria-hidden><Plug size={18} /></span>
        <span className="cur-bb-text"><b>Tacto MCP{' '}</b><small>9 tools · 0 ms{' '}</small></span>
        <span className="cur-bb-live"><i aria-hidden />Online</span>
      </span>
    </button>
  )
}
