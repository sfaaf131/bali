import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search } from 'lucide-react'
import { blocks, categories, type Category } from '../blocks'
import { play } from '../lib/sound'
import BlockCard from '../ui/BlockCard'
import { FeelPicker } from '../ui/bits'

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const cat = (categories.find((c) => c === params.get('cat')) ?? 'Todos') as Category | 'Todos'
  const setCat = (c: Category | 'Todos') => setParams(c === 'Todos' ? {} : { cat: c }, { replace: true, preventScrollReset: true })
  const [tier, setTier] = useState<'todos' | 'gratis' | 'pro'>('todos')
  const [q, setQ] = useState('')
  const shown = blocks.filter((b) => (cat === 'Todos' || b.category === cat) && (tier === 'todos' || b.tier === tier) && `${b.name} ${b.desc}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <section className="hero hero-sm">
        <i className="hero-dots" data-side="r" aria-hidden />
        <h1 className="display">Bloques interactivos</h1>
        <p className="lead"><b>{blocks.length} componentes React interactivos</b>, vivos y ajustables. Abre cualquiera para afinarlo y <b>copiar su código</b>.</p>
      </section>
      <section className="bleed">
        <div className="toolbar">
          <div className="chips">
            {(['Todos', ...categories] as const).map((c) => (
              <button key={c} className="chip" data-on={cat === c} onClick={() => { setCat(c); play('tick') }}>
                {cat === c && <motion.span layoutId="cat-on" className="chip-on" />}<span>{c}</span>
              </button>
            ))}
            <i className="divider" />
            {(['todos', 'gratis', 'pro'] as const).map((t) => (
              <button key={t} className="chip" data-on={tier === t} onClick={() => { setTier(t); play('tick') }}>
                {tier === t && <motion.span layoutId="tier-on" className="chip-on" />}<span>{t === 'todos' ? 'Cualquier plan' : t === 'gratis' ? 'Gratis' : 'Pro'}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-end">
            <FeelPicker id="catalog" />
            <label className="field"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar…" aria-label="Filtrar bloques" /></label>
          </div>
        </div>
        <div className="masonry" data-wide={shown.length > 0 && shown.every((b) => b.wide)}>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((b, i) => (
              <motion.div key={b.slug} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}><BlockCard block={b} index={i} /></motion.div>
            ))}
          </AnimatePresence>
        </div>
        {shown.length === 0 && <p className="center-note">Ningún bloque coincide con ese filtro.</p>}
      </section>
    </>
  )
}
