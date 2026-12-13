import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { pages?: number }

export default function Pagination({ pages = 9 }: Props) {
  const { spring } = useFeel()
  pages = Math.max(1, Math.round(Number.isFinite(pages) ? pages : 9))
  const [page, setPage] = useState(1)
  const [prevPages, setPrevPages] = useState(pages)
  if (prevPages !== pages) {
    setPrevPages(pages)
    setPage((cur) => Math.max(1, Math.min(pages, cur)))
  }
  const nav = useRef<HTMLElement>(null)
  const pendingFocus = useRef(false)
  const go = (p: number, focus = false) => {
    const n = Math.max(1, Math.min(pages, p))
    if (n === page) return
    pendingFocus.current = focus
    setPage(n)
    play('tick')
  }
  useEffect(() => {
    if (!pendingFocus.current) return
    nav.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus()
    pendingFocus.current = false
  }, [page])
  // Always five slots: first, last, and a sliding window around the current page.
  const middle = pages <= 5 ? [] : page <= 3 ? [2, 3, 4] : page >= pages - 2 ? [pages - 3, pages - 2, pages - 1] : [page - 1, page, page + 1]
  const shown = pages <= 5 ? Array.from({ length: pages }, (_, i) => i + 1) : [1, ...middle, pages]
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys arrive bubbled from the focused child buttons
    <nav ref={nav} className="tb-pages" aria-label="Pagination" onKeyDown={(e) => {
      const next = e.key === 'ArrowLeft' ? page - 1 : e.key === 'ArrowRight' ? page + 1 : e.key === 'Home' ? 1 : e.key === 'End' ? pages : null
      if (next === null) return
      e.preventDefault()
      go(next, true)
    }}>
      <button type="button" aria-label="Previous" disabled={page === 1} onClick={() => go(page - 1)}><ChevronLeft size={15} /></button>
      {shown.map((p, i) => (
        <span key={i} className="tb-pages-cell">
          {i > 0 && p - shown[i - 1] > 1 && <em aria-hidden>…</em>}
          <button type="button" aria-current={p === page ? 'page' : undefined} aria-label={`Page ${p}`} onClick={() => go(p)}>
            {p === page && <motion.i layoutId="tb-pages-on" transition={spring} />}
            <span>{p}</span>
          </button>
        </span>
      ))}
      <button type="button" aria-label="Next" disabled={page === pages} onClick={() => go(page + 1)}><ChevronRight size={15} /></button>
    </nav>
  )
}
