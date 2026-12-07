import { useState } from 'react'
import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { pages?: number }

export default function Pagination({ pages = 9 }: Props) {
  const { spring } = useFeel()
  const [page, setPage] = useState(1)
  const go = (p: number) => { const n = Math.max(1, Math.min(pages, p)); if (n !== page) { setPage(n); play('tick') } }
  // Siempre cinco casillas: primera, última y una ventana alrededor de la actual.
  const middle = pages <= 5 ? [] : page <= 3 ? [2, 3, 4] : page >= pages - 2 ? [pages - 3, pages - 2, pages - 1] : [page - 1, page, page + 1]
  const shown = pages <= 5 ? Array.from({ length: pages }, (_, i) => i + 1) : [1, ...middle, pages]
  return (
    <nav className="tb-pages" aria-label="Paginación" onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(page - 1); if (e.key === 'ArrowRight') go(page + 1) }}>
      <button aria-label="Anterior" disabled={page === 1} onClick={() => go(page - 1)}><ChevronLeft size={15} /></button>
      {shown.map((p, i) => (
        <span key={i} className="tb-pages-cell">
          {i > 0 && p - shown[i - 1] > 1 && <em aria-hidden>…</em>}
          <button aria-current={p === page ? 'page' : undefined} aria-label={`Página ${p}`} onClick={() => go(p)}>
            {p === page && <motion.i layoutId="tb-pages-on" transition={spring} />}
            <span>{p}</span>
          </button>
        </span>
      ))}
      <button aria-label="Siguiente" disabled={page === pages} onClick={() => go(page + 1)}><ChevronRight size={15} /></button>
    </nav>
  )
}
