import { Suspense } from 'react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { blocks, blurbs, categories, defaults } from '../blocks'
import { play } from '../lib/sound'

export default function Explorer() {
  const [cat, setCat] = useState(0)
  const [pick, setPick] = useState(0)
  const [auto, setAuto] = useState(true)
  const list = blocks.filter((b) => b.category === categories[cat])
  const shown = list.slice(0, 5)
  const block = shown[pick] ?? shown[0]
  const { Component } = block

  useEffect(() => {
    if (!auto) return
    const t = setTimeout(() => { setCat((c) => (c + 1) % categories.length); setPick(0) }, 5200)
    return () => clearTimeout(t)
  }, [auto, cat])

  return (
    <div className="explore" onPointerEnter={() => setAuto(false)} onFocusCapture={() => setAuto(false)}>
      <div className="explore-list" role="tablist" aria-label="Categorías" aria-orientation="vertical">
        {categories.map((c, i) => (
          <button key={c} role="tab" aria-selected={cat === i} className="explore-item" onClick={() => { setCat(i); setPick(0); play('tick') }}>
            {cat === i && <motion.span layoutId="explore-on" className="explore-on">{auto && <motion.i key={i} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 5.2, ease: 'linear' }} />}</motion.span>}
            <span className="explore-n">{String(i + 1).padStart(2, '0')}</span>
            <strong>{c}</strong>
            <small>{blocks.filter((b) => b.category === c).length}</small>
          </button>
        ))}
      </div>
      <div className="explore-stage" role="tabpanel" data-wide={!!block.wide}>
        <div className="explore-head">
          <p>{blurbs[categories[cat]]}</p>
          <Link to={`/bloques?cat=${categories[cat]}`} className="tb-link">Ver los {list.length} <ArrowRight size={13} /></Link>
        </div>
        <div className="explore-demo">
          <AnimatePresence mode="wait">
            <motion.div key={block.slug} initial={{ opacity: 0, y: 14, scale: 0.97, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -8, filter: 'blur(6px)', transition: { duration: 0.14 } }}>
              <Suspense fallback={null}><Component {...defaults(block)} /></Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="explore-picks">
          {shown.map((b, i) => (
            <button key={b.slug} aria-pressed={pick === i} onClick={() => { setPick(i); play('tick') }}>
              {pick === i && <motion.span layoutId="explore-pick" />}<b>{b.name}</b>
            </button>
          ))}
          <Link to={`/b/${block.slug}`} className="explore-open">Abrir ficha <ArrowRight size={13} /></Link>
        </div>
      </div>
    </div>
  )
}
