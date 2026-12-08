import { useEffect, useRef, useState, type RefObject, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'motion/react'
import { ArrowUpRight, Check, Plus } from 'lucide-react'
import { defaults, type Block } from '../blocks'
import { play, quiet } from '../lib/sound'
import { useLabSlugs } from '../lib/lab'
import BlockPreview from './BlockPreview'

const heights = [330, 430, 300, 380, 470, 350]

function CardDemo({ children, shown, opened }: { children: ReactNode; shown: boolean; opened: RefObject<boolean> }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!shown || opened.current) return
    const trigger = ref.current?.querySelector<HTMLElement>('[data-demo]')
    if (!trigger) return
    const t = setTimeout(() => {
      opened.current = true
      quiet(() => trigger.click())
    }, 500)
    return () => clearTimeout(t)
  }, [shown, opened])
  return <motion.div ref={ref} initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}>{children}</motion.div>
}

export default function BlockCard({ block, index = 0, compact = false }: { block: Block; index?: number; compact?: boolean }) {
  const ref = useRef<HTMLElement>(null)
  // El bloque se monta al acercarse a la pantalla: más de cien demos vivos no deben correr a la vez.
  // Al alejarse se desmonta, para que sus animaciones no sigan corriendo fuera de pantalla.
  const seen = useInView(ref, { margin: '260px' })
  const [measured, setMeasured] = useState(0)
  useEffect(() => {
    if (!seen || !ref.current) return
    const ro = new ResizeObserver(([e]) => { setMeasured((e.target as HTMLElement).offsetHeight) })
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [seen])
  // Los bloques que solo muestran un botón se abren una vez al entrar en pantalla, sin sonido ni foco.
  const shown = useInView(ref, { once: true, amount: 0.6 })
  const opened = useRef(false)
  const [labSlugs, lab] = useLabSlugs()
  const inLab = labSlugs.includes(block.slug)
  return (
    <article className="card" data-slug={block.slug} data-own={!block.dir} data-wide={block.wide} ref={ref} style={{ minHeight: compact ? 300 : seen ? (block.wide ? undefined : heights[index % heights.length]) : measured || (block.wide ? 320 : heights[index % heights.length]) }}>
      <div className="card-stage">{seen ? <BlockPreview block={block}>{(Demo) => <CardDemo shown={shown} opened={opened}><Demo {...defaults(block)} /></CardDemo>}</BlockPreview> : <span className="card-idle" aria-hidden />}</div>
      <div className="card-plate">
        <span className="card-index">{String(index + 1).padStart(2, '0')}</span>
        <Link to={`/b/${block.slug}`} className="card-name">{block.name}</Link>
        <span className="card-origin" data-origin={block.origin ? 'bencho' : 'tacto'}>{block.origin ?? 'Tacto'}</span>
        <button
          type="button" className="card-lab" aria-pressed={inLab}
          aria-label={inLab ? `Quitar ${block.name} del Lab` : `Añadir ${block.name} al Lab`} title={inLab ? 'Quitar del Lab' : 'Añadir al Lab'}
          onClick={() => { lab.toggle(block.slug); play(inLab ? 'off' : 'pop') }}
        >{inLab ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}<span>Lab</span></button>
        <Link to={`/b/${block.slug}`} className="card-open" aria-label={`Abrir ${block.name}`} title="Abrir y ajustar"><ArrowUpRight size={15} aria-hidden /></Link>
      </div>
    </article>
  )
}
