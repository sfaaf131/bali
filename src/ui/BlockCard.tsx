import { useEffect, useRef, type RefObject, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { defaults, type Block } from '../blocks'
import { quiet } from '../lib/sound'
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

export default function BlockCard({ block, index = 0 }: { block: Block; index?: number }) {
  const ref = useRef<HTMLElement>(null)
  // El bloque se monta al acercarse a la pantalla: más de cien demos vivos no deben correr a la vez.
  // Al alejarse se desmonta, para que sus animaciones no sigan corriendo fuera de pantalla.
  const seen = useInView(ref, { margin: '500px' })
  const height = useRef(0)
  useEffect(() => {
    if (!seen || !ref.current) return
    const ro = new ResizeObserver(([e]) => { height.current = (e.target as HTMLElement).offsetHeight })
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [seen])
  // Los bloques que solo muestran un botón se abren una vez al entrar en pantalla, sin sonido ni foco.
  const shown = useInView(ref, { once: true, amount: 0.6 })
  const opened = useRef(false)
  return (
    <article className="card" data-slug={block.slug} data-own={!block.dir} data-wide={block.wide} ref={ref} style={{ minHeight: seen ? (block.wide ? undefined : heights[index % heights.length]) : height.current || (block.wide ? 320 : heights[index % heights.length]) }}>
      <div className="card-stage">{seen && <BlockPreview block={block}>{(Demo) => <CardDemo shown={shown} opened={opened}><Demo {...defaults(block)} /></CardDemo>}</BlockPreview>}</div>
      <div className="card-veil">
        <Link to={`/b/${block.slug}`} className="card-name">{block.name}{block.tier === 'pro' && <small>Pro</small>}</Link>
        <Link to={`/b/${block.slug}`} className="card-open" aria-label={`Abrir ${block.name}`} title="Abrir y ajustar"><ArrowUpRight size={16} /></Link>
      </div>
    </article>
  )
}
