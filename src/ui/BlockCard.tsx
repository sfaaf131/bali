import { memo, useEffect, useRef, useState, type RefObject, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'motion/react'
import { IcoArrowUpRight as ArrowUpRight } from './icons'
import { defaults, type Block } from '../blocks'
import { quiet } from '../lib/sound'
import { CopyButton } from './bits'
import BlockPreview, { useVendoredA11yFixes } from './BlockPreview'

const heavyBlocks = new Set(['folding-bill', 'particles', 'glass-bubble'])

function CardDemo({ children, shown, opened, block }: { children: ReactNode; shown: boolean; opened: RefObject<boolean>; block: Block }) {
  const ref = useRef<HTMLDivElement>(null)
  useVendoredA11yFixes(block, ref)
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
  return <motion.div ref={ref} initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
}

function BlockCard({ block }: { block: Block }) {
  const ref = useRef<HTMLElement>(null)
  // Mount each demo near the viewport so over a hundred live animations never run simultaneously.
  // Unmounts when scrolled out of range to keep idle CPU and GPU usage near zero. Hysteresis and
  // persistent mounting were measured and rejected: a full catalog scroll pass costs only ~2
  // longtasks with this design and zero longtasks at idle, so remount cost is already marginal.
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
  // Blocks that start collapsed to a single button open once on entry, silently and without stealing focus.
  const shown = useInView(ref, { once: true, amount: 0.6 })
  const opened = useRef(false)
  const command = `npx shadcn@latest add ${window.location.origin}/r/${block.slug}.json`
  return (
    <article className="card" data-slug={block.slug} data-own={!block.dir} ref={ref}>
      <div className="card-stage" aria-hidden="true" inert>{mountDemo && <BlockPreview block={block}>{(Demo) => <CardDemo shown={shown} opened={opened} block={block}><Demo {...defaults(block)} /></CardDemo>}</BlockPreview>}</div>
      <Link to={`/b/${block.slug}`} className="card-stage-link" tabIndex={-1} aria-hidden="true" />
      <div className="card-veil">
        <Link to={`/b/${block.slug}`} className="card-name">{block.name}</Link>
        <CopyButton text={command} label="" className="card-lab" name={block.name} />
        <Link to={`/b/${block.slug}`} className="card-open" aria-label={`Open ${block.name}`} title="Open & customize"><ArrowUpRight size={16} /></Link>
      </div>
    </article>
  )
}

// Cards receive stable block references, so parent keystrokes never re-render them.
export default memo(BlockCard)
