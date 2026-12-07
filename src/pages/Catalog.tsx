import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Search } from 'lucide-react'
import { blocks, categories, type Category } from '../blocks'
import { play } from '../lib/sound'
import BlockCard from '../ui/BlockCard'
import { Eyebrow, FeelPicker } from '../ui/bits'

export default function Catalog() {
  const [cat, setCat] = useState<Category | 'Todos'>('Todos')
  const [tier, setTier] = useState<'todos' | 'gratis' | 'pro'>('todos')
  const [q, setQ] = useState('')
  const shown = blocks.filter((b) => (cat === 'Todos' || b.category === cat) && (tier === 'todos' || b.tier === tier) && `${b.name} ${b.desc}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <section className="wrap page">
      <Eyebrow>Catálogo</Eyebrow>
      <h1 className="h1">{blocks.length} bloques <em>vivos</em></h1>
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
      <div className="masonry">
        <AnimatePresence mode="popLayout">
          {shown.map((b) => (
            <motion.div key={b.slug} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}><BlockCard block={b} /></motion.div>
          ))}
        </AnimatePresence>
      </div>
      {shown.length === 0 && <p className="center-note">Ningún bloque coincide con ese filtro.</p>}
    </section>
  )
}
