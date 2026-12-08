import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, Plus, Search, X } from 'lucide-react'
import { blocks, categories, type Block, type Category } from '../blocks'
import { useLabSlugs } from '../lib/lab'
import { play } from '../lib/sound'
import BlockCard from '../ui/BlockCard'
import { CopyButton, FeelPicker } from '../ui/bits'

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type Origin = 'tacto' | 'bencho' | null
type View = 'galeria' | 'compacto' | 'indice'
const views: [View, string][] = [['galeria', 'Galería'], ['compacto', 'Compacto'], ['indice', 'Índice']]
const ownCount = blocks.filter((b) => !b.origin).length
const benchoCount = blocks.length - ownCount
const isOrigin = (b: Block, origin: Origin) => origin === null || (origin === 'bencho') === !!b.origin

function IndexTable({ items }: { items: Block[] }) {
  const [labSlugs, lab] = useLabSlugs()
  return (
    <div className="index-wrap">
      <table className="index-table">
        <thead><tr><th scope="col">N.º</th><th scope="col">Bloque</th><th scope="col">Categoría</th><th scope="col">Origen</th><th scope="col"><span className="tb-sr">Acciones</span></th></tr></thead>
        <tbody>
          {items.map((b, i) => {
            const inLab = labSlugs.includes(b.slug)
            return (
              <tr key={b.slug}>
                <td className="index-n">{String(i + 1).padStart(2, '0')}</td>
                <td className="index-name">
                  <Link to={`/b/${b.slug}`}>{b.name}</Link>
                  {b.flagship && <span className="index-flag" title="Insignia de Tacto"><span aria-hidden>●</span><span className="tb-sr">Insignia</span></span>}
                </td>
                <td><span className="tag">{b.category}</span></td>
                <td><span className="card-origin" data-origin={b.origin ? 'bencho' : 'tacto'}>{b.origin ?? 'Tacto'}</span></td>
                <td className="index-actions">
                  <CopyButton text={`npx shadcn@latest add ${window.location.origin}/r/${b.slug}.json`} label="" name={b.name} className="card-lab index-copy" />
                  <button type="button" className="card-lab" aria-pressed={inLab} aria-label={inLab ? `Quitar ${b.name} del Lab` : `Añadir ${b.name} al Lab`} onClick={() => { lab.toggle(b.slug); play(inLab ? 'off' : 'pop') }}>
                    {inLab ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}<span>Lab</span>
                  </button>
                  <Link to={`/b/${b.slug}`} className="card-lab index-open" aria-label={`Abrir ${b.name}`}>Abrir ↗</Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const [labSlugs] = useLabSlugs()
  const search = useRef<HTMLInputElement>(null)
  const cat = (categories.find((c) => c === params.get('cat')) ?? 'Todos') as Category | 'Todos'
  const q = params.get('q') ?? ''
  const origin: Origin = params.get('origen') === 'tacto' || params.get('origen') === 'bencho' ? (params.get('origen') as Origin) : null
  const view: View = views.find(([v]) => v === params.get('vista'))?.[0] ?? 'galeria'

  const set = (patch: Partial<{ cat: Category | 'Todos'; q: string; origen: Origin; vista: View }>) => {
    const next = { cat, q, origen: origin, vista: view, ...patch }
    const out: Record<string, string> = {}
    if (next.cat !== 'Todos') out.cat = next.cat
    if (next.q) out.q = next.q
    if (next.origen) out.origen = next.origen
    if (next.vista !== 'galeria') out.vista = next.vista
    setParams(out, { replace: true, preventScrollReset: true })
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const el = document.activeElement as HTMLElement | null
      if (el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)) return
      e.preventDefault()
      search.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const needle = fold(q.trim())
  const byOrigin = blocks.filter((b) => isOrigin(b, origin))
  const shown = byOrigin.filter((b) => (cat === 'Todos' || b.category === cat) && fold(`${b.name} ${b.desc} ${b.slug} ${b.category} ${b.origin ?? 'tacto'}`).includes(needle))
  const count = (c: Category | 'Todos') => (c === 'Todos' ? byOrigin.length : byOrigin.filter((b) => b.category === c).length)
  const reset = () => set({ cat: 'Todos', q: '', origen: null })
  const origins: [Origin, string][] = [[null, `Todos (${blocks.length})`], ['tacto', `Tacto (${ownCount})`], ['bencho', `Bencho MIT (${benchoCount})`]]

  return (
    <>
      <section className="wrap-wide cat-head">
        <div>
          <span className="section-index">CATÁLOGO · {blocks.length} INSTRUMENTOS</span>
          <h1>Bloques interactivos</h1>
          <p>Componentes React vivos y ajustables. Abre cualquiera para afinarlo, probarlo en el Lab y copiar su código.</p>
        </div>
        <Link to="/lab" className="btn cat-tray">Lab: {labSlugs.length} {labSlugs.length === 1 ? 'bloque' : 'bloques'} <ArrowRight size={14} aria-hidden /></Link>
      </section>
      <section className="wrap-wide cat-body">
        <div className="console">
          <div className="console-row">
            <div className="seg" role="group" aria-label="Filtrar por origen">
              {origins.map(([o, label]) => (
                <button type="button" key={label} className="seg-item" aria-pressed={origin === o} onClick={() => { set({ origen: o }); play('tick') }}>
                  {origin === o && <motion.span layoutId="origin-on" className="seg-pill" />}<span>{label}</span>
                </button>
              ))}
            </div>
            <div className="seg" role="radiogroup" aria-label="Modo de vista">
              {views.map(([v, label]) => (
                <button type="button" key={v} className="seg-item" role="radio" aria-checked={view === v} onClick={() => { set({ vista: v }); play('tick') }}>
                  {view === v && <motion.span layoutId="view-on" className="seg-pill" />}<span>{label}</span>
                </button>
              ))}
            </div>
            <div className="console-end">
              <FeelPicker id="catalog" />
              <label className="field"><Search size={14} aria-hidden />
                <input ref={search} value={q} onChange={(e) => set({ q: e.target.value })} placeholder="Filtrar…" aria-label="Filtrar bloques" aria-keyshortcuts="/" />
                {q ? <button type="button" className="field-clear" aria-label="Limpiar búsqueda" onClick={() => set({ q: '' })}><X size={13} /></button> : <kbd aria-hidden>/</kbd>}
              </label>
            </div>
          </div>
          <div className="chips">
            {(['Todos', ...categories] as const).map((c) => (
              <button type="button" key={c} className="chip" aria-pressed={cat === c} data-on={cat === c} onClick={() => { set({ cat: c }); play('tick') }}>
                {cat === c && <motion.span layoutId="cat-on" className="chip-on" />}<span>{c} <small>{count(c)}</small></span>
              </button>
            ))}
          </div>
        </div>
        <p className="catalog-status" aria-live="polite">Mostrando {shown.length} de {blocks.length} bloques</p>
        {view === 'indice' ? (
          shown.length > 0 && <IndexTable items={shown} />
        ) : (
          <div className="specimen-grid masonry" data-view={view}>
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((b, i) => (
                <motion.div key={b.slug} data-wide={!!b.wide} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}><BlockCard block={b} index={i} compact /></motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
        {shown.length === 0 && <div className="empty-state"><p className="center-note">Ningún bloque coincide con ese filtro.</p><button type="button" className="btn btn-sm" onClick={reset}>Limpiar filtros</button></div>}
      </section>
    </>
  )
}
