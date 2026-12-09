import { useEffect, useRef, useState, type RefObject, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'motion/react'
import { IcoArrowUpRight as ArrowUpRight, IcoCheck as Check, IcoCopy as Copy } from './icons'
import { defaults, type Block } from '../blocks'
import { quiet } from '../lib/sound'
import BlockPreview from './BlockPreview'

const heights = [370, 440, 380, 420, 390, 450]
const heavyBlocks = new Set(['folding-bill', 'particles', 'glass-bubble'])

function CardDemo({ children, shown, opened, fixA11y }: { children: ReactNode; shown: boolean; opened: RefObject<boolean>; fixA11y: boolean }) {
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
  // Corrige en la tarjeta dos problemas de accesibilidad del marcado importado sin tocar los archivos de Bencho.
  useEffect(() => {
    const root = ref.current
    if (!root || !fixA11y) return
    const fix = () => {
      root.querySelectorAll('.stb-num[aria-label]').forEach((el) => el.removeAttribute('aria-label'))
      root.querySelectorAll<HTMLElement>('.swp-coin[aria-label]').forEach((el) => {
        const label = el.getAttribute('aria-label') ?? ''
        const text = (el.textContent ?? '').trim()
        if (text && !label.includes(text)) el.setAttribute('aria-label', `${text}: ${label}`)
      })
    }
    fix()
    const observer = new MutationObserver(fix)
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label'] })
    return () => observer.disconnect()
  }, [fixA11y])
  return <motion.div ref={ref} initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
}

export default function BlockCard({ block, index = 0 }: { block: Block; index?: number }) {
  const ref = useRef<HTMLElement>(null)
  // El bloque se monta al acercarse a la pantalla: más de cien demos vivos no deben correr a la vez.
  // Al alejarse se desmonta, para que sus animaciones no sigan corriendo fuera de pantalla.
  const seen = useInView(ref, { margin: '600px' })
  const isHeavy = heavyBlocks.has(block.slug)
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (!isHeavy) return
    const t = setTimeout(() => setSettled(seen), seen ? 220 : 0)
    return () => clearTimeout(t)
  }, [isHeavy, seen])
  const mountDemo = seen && (!isHeavy || settled)
  const measuredRef = useRef(0)
  const wasSeen = useRef(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (seen) {
      wasSeen.current = true
      const ro = new ResizeObserver(([e]) => { measuredRef.current = (e.target as HTMLElement).offsetHeight })
      ro.observe(el)
      return () => ro.disconnect()
    }
    if (wasSeen.current && measuredRef.current) el.style.minHeight = `${measuredRef.current}px`
  }, [seen])
  // Los bloques que solo muestran un botón se abren una vez al entrar en pantalla, sin sonido ni foco.
  const shown = useInView(ref, { once: true, amount: 0.6 })
  const opened = useRef(false)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(copyTimer.current), [])
  const copy = async () => {
    try { await navigator.clipboard.writeText(`npx shadcn@latest add ${window.location.origin}/r/${block.slug}.json`) } catch { return }
    setCopied(true)
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(false), 1600)
  }
  return (
    <article className="card" data-slug={block.slug} data-own={!block.dir} data-wide={block.wide} ref={ref} style={{ minHeight: seen ? (block.wide ? undefined : heights[index % heights.length]) : (block.wide ? 320 : heights[index % heights.length]) }}>
      <div className="card-stage">{mountDemo && <BlockPreview block={block}>{(Demo) => <CardDemo shown={shown} opened={opened} fixA11y={block.slug === 'stacked-bars' || block.slug === 'asset-swap'}><Demo {...defaults(block)} /></CardDemo>}</BlockPreview>}</div>
      <div className="card-veil">
        <Link to={`/b/${block.slug}`} className="card-name">{block.name}</Link>
        <button type="button" className="card-lab" aria-label={copied ? `Comando CLI de ${block.name} copiado` : `Copiar comando CLI de ${block.name}`} title={copied ? "Copiado" : "Copiar comando CLI"} onClick={copy}>
          {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
        </button>
        <Link to={`/b/${block.slug}`} className="card-open" aria-label={`Abrir ${block.name}`} title="Abrir y ajustar"><ArrowUpRight size={16} /></Link>
      </div>
    </article>
  )
}
