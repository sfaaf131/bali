import { Suspense, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { defaults, type Block } from '../blocks'
import { quiet } from '../lib/sound'

const heights = [330, 430, 300, 380, 470, 350]

export default function BlockCard({ block, index = 0 }: { block: Block; index?: number }) {
  const { Component } = block
  const ref = useRef<HTMLElement>(null)
  // El bloque se monta al acercarse a la pantalla: decenas de demos vivos no deben arrancar a la vez.
  const seen = useInView(ref, { once: true, margin: '200px' })
  // Los bloques que solo muestran un botón se abren una vez al entrar en pantalla, sin sonido ni foco.
  const shown = useInView(ref, { once: true, amount: 0.6 })
  useEffect(() => {
    if (!shown) return
    const t = setTimeout(() => { const el = ref.current?.querySelector<HTMLElement>('[data-demo]'); if (el) quiet(() => el.click()) }, 500)
    return () => clearTimeout(t)
  }, [shown])
  return (
    <article className="card" data-slug={block.slug} data-wide={block.wide} ref={ref} style={block.wide ? undefined : { minHeight: heights[index % heights.length] }}>
      <div className="card-stage">{seen && <motion.div initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}><Suspense fallback={null}><Component {...defaults(block)} /></Suspense></motion.div>}</div>
      <div className="card-veil">
        <Link to={`/b/${block.slug}`} className="card-name">{block.name}{block.tier === 'pro' && <small>Pro</small>}</Link>
        <Link to={`/b/${block.slug}`} className="card-open" aria-label={`Abrir ${block.name}`} title="Abrir y ajustar"><ArrowUpRight size={16} /></Link>
      </div>
    </article>
  )
}
