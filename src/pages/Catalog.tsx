import { useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { IcoSearch as Search, IcoClose as X } from '../ui/icons'
import { blocks, categories, type Category } from '../blocks'
import { play } from '../lib/sound'
import BlockCard from '../ui/BlockCard'
import Masonry from '../ui/Masonry'

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function useShown(cat: Category | 'All', q: string) {
  return useMemo(() => {
    const needle = fold(q.trim())
    return blocks.filter((b) => (cat === 'All' || b.category === cat) && fold(`${b.name} ${b.desc} ${b.slug} ${b.category} ${b.origin ?? 'tacto'}`).includes(needle))
  }, [cat, q])
}

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const cat = (categories.find((c) => c === params.get('cat')) ?? 'All') as Category | 'All'
  const q = params.get('q') ?? ''
  const update = (next: { cat?: Category | 'All'; q?: string }) => {
    const c = next.cat ?? cat, query = next.q ?? q
    const out: Record<string, string> = {}
    if (c !== 'All') out.cat = c
    if (query) out.q = query
    setParams(out, { replace: true, preventScrollReset: true })
  }
  const setCat = (c: Category | 'All') => update({ cat: c })
  const setQ = (v: string) => update({ q: v })
  const filtered = cat !== 'All' || q.trim() !== ''
  const shown = useShown(cat, q)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const el = document.activeElement
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable)) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <>
      <section className="hero hero-sm">
        <h1 className="display">Interactive blocks</h1>
        <p className="lead"><b>{blocks.length} open-source React components</b>, live and customizable. Open any block to tune it and <b>copy its code</b>.</p>
      </section>
      <section className="bleed">
        <div className="toolbar">
          <div className="chips">
            {(['All', ...categories] as const).map((c) => (
              <button type="button" key={c} className="chip" aria-pressed={cat === c} data-on={cat === c} onClick={() => { setCat(c); play('tick') }}>
                {cat === c && <motion.span layoutId="cat-on" className="chip-on" />}<span>{c}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-end">
            <label className="field"><Search size={14} /><input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { if (q) setQ(''); e.currentTarget.blur() } }} placeholder="Filter…" aria-label="Filter blocks" />{q && <button type="button" className="field-clear" aria-label="Clear search" onClick={() => setQ('')}><X size={13} /></button>}</label>
          </div>
        </div>
        {filtered && <p className="catalog-status" aria-live="polite">Showing {shown.length} of {blocks.length} blocks</p>}
        <Masonry>
          {shown.map((b) => <BlockCard key={b.slug} block={b} />)}
        </Masonry>
        {shown.length === 0 && <div className="empty-state"><p className="center-note">No blocks match that filter.</p><button type="button" className="btn btn-sm" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>Clear filters</button></div>}
      </section>
    </>
  )
}
