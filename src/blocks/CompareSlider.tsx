import { useRef, useState } from 'react'
import { ChevronsLeftRight } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { start?: number }

function Mock({ polished }: { polished?: boolean }) {
  return (
    <div className="tb-compare-mock" data-polished={polished}>
      <b>{polished ? 'Con tacto' : 'Sin tacto'}</b>
      <span /><span /><span />
      <i>Continuar</i>
    </div>
  )
}

export default function CompareSlider({ start = 50 }: Props) {
  const [pos, setPos] = useState(start)
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef(false)
  const at = (clientX: number) => { const r = ref.current!.getBoundingClientRect(); setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100))) }
  return (
    <div ref={ref} className="tb-compare"
      onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e.clientX); play('lift') }}
      onPointerMove={(e) => drag.current && at(e.clientX)}
      onPointerUp={() => { drag.current = false; play('drop') }}>
      <Mock />
      <div className="tb-compare-top" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}><Mock polished /></div>
      <div className="tb-compare-handle" role="slider" tabIndex={0} aria-label="Comparar antes y después" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pos)} style={{ left: `${pos}%` }}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 5)); if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 5)) }}>
        <span><ChevronsLeftRight size={14} /></span>
      </div>
    </div>
  )
}
