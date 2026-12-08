import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search, X } from 'lucide-react'
import { blocks, categories, type Category } from '../blocks'
import { play } from '../lib/sound'
import BlockCard from '../ui/BlockCard'
import { FeelPicker } from '../ui/bits'

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const cat = (categories.find((c) => c === params.get('cat')) ?? 'Todos') as Category | 'Todos'
  const q = params.get('q') ?? ''
  const origin = params.get('origen') === 'tacto' || params.get('origen') === 'bencho' ? params.get('origen') : null
  const update = (next: { cat?: Category | 'Todos'; q?: string }) => {
    const c = next.cat ?? cat, query = next.q ?? q
    const out: Record<string, string> = {}
    if (c !== 'Todos') out.cat = c
    if (query) out.q = query
    if (origin) out.origen = origin
    setParams(out, { replace: true, preventScrollReset: true })
  }
  const setCat = (c: Category | 'Todos') => update({ cat: c })
  const setQ = (v: string) => update({ q: v })
  const filtered = cat !== 'Todos' || q.trim() !== '' || origin !== null
  const needle = fold(q.trim())
  const shown = blocks.filter((b) => (cat === 'Todos' || b.category === cat) && (origin === null || (origin === 'bencho') === !!b.origin) && fold(`${b.name} ${b.desc} ${b.slug} ${b.category} ${b.origin ?? 'tacto'}`).includes(needle))
  return (
    <>
      <section className="hero hero-sm">
        <h1 className="display">Bloques interactivos</h1>
        <p className="lead"><b>{blocks.length} componentes React open source</b>, vivos y ajustables. Abre cualquiera para afinarlo y <b>copiar su código</b>.</p>
      </section>
      <section className="bleed">
        <div className="toolbar">
          <div className="chips">
            {(['Todos', ...categories] as const).map((c) => (
              <button type="button" key={c} className="chip" aria-pressed={cat === c} data-on={cat === c} onClick={() => { setCat(c); play('tick') }}>
                {cat === c && <motion.span layoutId="cat-on" className="chip-on" />}<span>{c}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-end">
            <FeelPicker id="catalog" />
            <label className="field"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar…" aria-label="Filtrar bloques" />{q && <button type="button" className="field-clear" aria-label="Limpiar búsqueda" onClick={() => setQ('')}><X size={13} /></button>}</label>
          </div>
        </div>
        {filtered && <p className="catalog-status" aria-live="polite">Mostrando {shown.length} de {blocks.length} bloques{origin && <> · origen {origin === 'tacto' ? 'Tacto' : 'Bencho (MIT)'} <button type="button" className="tb-link" onClick={() => setParams({ ...(cat !== 'Todos' ? { cat } : {}), ...(q ? { q } : {}) }, { replace: true, preventScrollReset: true })}>Quitar</button></>}</p>}
        <div className="masonry" data-wide={shown.length > 0 && shown.every((b) => b.wide)}>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((b, i) => (
              <motion.div key={b.slug} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}><BlockCard block={b} index={i} /></motion.div>
            ))}
          </AnimatePresence>
        </div>
        {shown.length === 0 && <div className="empty-state"><p className="center-note">Ningún bloque coincide con ese filtro.</p><button type="button" className="btn btn-sm" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>Limpiar filtros</button></div>}
      </section>
    </>
  )
}
