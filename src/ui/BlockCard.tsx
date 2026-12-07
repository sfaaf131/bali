import { useEffect, useRef } from 'react'
import { quiet } from '../lib/sound'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { defaults, type Block } from '../blocks'

export default function BlockCard({ block }: { block: Block }) {
  const { Component } = block
  const ref = useRef<HTMLElement>(null)
  // El bloque se monta al acercarse a la pantalla: 50 demos vivos no deben arrancar a la vez.
  const seen = useInView(ref, { once: true, margin: '200px' })
  // Los bloques que solo muestran un botón se abren una vez al entrar en pantalla, sin sonido ni foco.
  const shown = useInView(ref, { once: true, amount: 0.6 })
  useEffect(() => {
    if (!shown) return
    const t = setTimeout(() => { const el = ref.current?.querySelector<HTMLElement>('[data-demo]'); if (el) quiet(() => el.click()) }, 500)
    return () => clearTimeout(t)
  }, [shown])
  return (
    <article className="card" data-slug={block.slug} data-wide={block.wide} data-cat={block.category} ref={ref}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`) }}>
      <div className="card-stage">{seen && <motion.div initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}><Component {...defaults(block)} /></motion.div>}</div>
      <Link to={`/b/${block.slug}`} className="card-foot">
        <span className="card-name">{block.name}</span>
        <span className="tag" data-tier={block.tier}>{block.tier === 'gratis' ? 'Gratis' : 'Pro'}</span>
        <span className="card-cat">{block.category}</span>
        <ArrowUpRight size={15} className="card-arrow" />
      </Link>
    </article>
  )
}
