import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search, X } from 'lucide-react'
import { blocks, categories, type Block, type Category } from '../blocks'
import { play } from '../lib/sound'
import BlockCard from '../ui/BlockCard'
import { FeelPicker } from '../ui/bits'

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type Origin = 'tacto' | 'bencho' | null
const origins: [Origin, string][] = [[null, 'Todos'], ['tacto', 'Tacto'], ['bencho', 'Bencho']]
const isOrigin = (b: Block, origin: Origin) => origin === null || (origin === 'bencho') === !!b.origin

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const cat = (categories.find((c) => c === params.get('cat')) ?? 'Todos') as Category | 'Todos'
  const q = params.get('q') ?? ''
  const origin: Origin = params.get('origen') === 'tacto' || params.get('origen') === 'bencho' ? (params.get('origen') as Origin) : null
  const update = (next: { cat?: Category | 'Todos'; q?: string; origen?: Origin }) => {
    const c = next.cat ?? cat, query = next.q ?? q, o = next.origen === undefined ? origin : next.origen
    const out: Record<string, string> = {}
    if (c !== 'Todos') out.cat = c
    if (query) out.q = query
    if (o) out.origen = o
    setParams(out, { replace: true, preventScrollReset: true })
  }
  const setCat = (c: Category | 'Todos') => update({ cat: c })
  const setQ = (v: string) => update({ q: v })
  const filtered = cat !== 'Todos' || q.trim() !== '' || origin !== null
  const needle = fold(q.trim())
  const shown = blocks.filter((b) => isOrigin(b, origin) && (cat === 'Todos' || b.category === cat) && fold(`${b.name} ${b.desc} ${b.slug} ${b.category} ${b.origin ?? 'tacto'}`).includes(needle))
  return (
    <>
      <section className="hero hero-sm">
        <i className="hero-dots" data-side="r" aria-hidden />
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
            <div className="seg" role="group" aria-label="Filtrar por origen">
              {origins.map(([o, label]) => (
                <button type="button" key={label} className="seg-item" aria-pressed={origin === o} onClick={() => { update({ origen: o }); play('tick') }}>
                  {origin === o && <motion.span layoutId="origin-on" className="seg-pill" />}<span>{label}</span>
                </button>
              ))}
            </div>
            <label className="field"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar…" aria-label="Filtrar bloques" />{q && <button type="button" className="field-clear" aria-label="Limpiar búsqueda" onClick={() => setQ('')}><X size={13} /></button>}</label>
          </div>
        </div>
        {filtered && <p className="catalog-status" aria-live="polite">Mostrando {shown.length} de {blocks.length} bloques</p>}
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
