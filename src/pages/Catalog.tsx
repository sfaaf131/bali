import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search } from 'lucide-react'
import { blocks, blurbs, categories, type Category } from '../blocks'
import { play } from '../lib/sound'
import BlockCard from '../ui/BlockCard'
import { Eyebrow, FeelPicker } from '../ui/bits'

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const cat = (categories.find((c) => c === params.get('cat')) ?? 'Todos') as Category | 'Todos'
  const setCat = (c: Category | 'Todos') => setParams(c === 'Todos' ? {} : { cat: c }, { replace: true, preventScrollReset: true })
  const [tier, setTier] = useState<'todos' | 'gratis' | 'pro'>('todos')
  const [q, setQ] = useState('')
  const shown = blocks.filter((b) => (cat === 'Todos' || b.category === cat) && (tier === 'todos' || b.tier === tier) && `${b.name} ${b.desc}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <section className="wrap page">
      <Eyebrow>Catálogo</Eyebrow>
      <h1 className="h1">{blocks.length} bloques <em>vivos</em> en {categories.length} categorías</h1>
      <p className="lead left">Todos funcionan aquí mismo: tócalos antes de abrir la ficha.</p>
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
        <label className="field"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar…" /></label>
      </div>
      <div className="toolbar-feel solo"><span>Cómo se mueve todo</span><FeelPicker id="catalog" /></div>
      {categories.filter((c) => shown.some((b) => b.category === c)).map((c) => (
        <section key={c} className="group">
          <header className="group-head"><h2>{c}</h2><span>{shown.filter((b) => b.category === c).length} bloques</span><p>{blurbs[c]}</p></header>
          <div className="masonry" data-wide={c === 'Secciones'}>
            <AnimatePresence mode="popLayout">
              {shown.filter((b) => b.category === c).map((b) => (
                <motion.div key={b.slug} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}><BlockCard block={b} /></motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      ))}
      {shown.length === 0 && <p className="center-note">Ningún bloque coincide con ese filtro.</p>}
    </section>
  )
}
