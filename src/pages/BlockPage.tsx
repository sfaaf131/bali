import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Accessibility, ArrowLeft, ArrowRight, Ban, Bot, CircleCheck, Monitor, Moon, RotateCcw, Smartphone, Sun, Tablet, Volume2, Waves } from 'lucide-react'
import { blocks, bySlug, defaults, type Block } from '../blocks'
import { sourceOf } from '../blocks/sources'
import { play } from '../lib/sound'
import Code from '../ui/Code'
import { Command, CopyButton, FeelPicker, Reveal } from '../ui/bits'
import BlockCard from '../ui/BlockCard'
import { FEELS, useFeel } from '../lib/feel'

const prompt = (b: Block) => `Agrega el bloque "${b.name}" de Tacto a este proyecto.

Qué es: ${b.desc}
Cuándo usarlo: ${b.use}
Cuándo no: ${b.avoid}
Reglas: ${b.ai}

Dependencias: npm install motion lucide-react
Copia también src/lib/feel.tsx (resorte global) y src/lib/sound.ts (sonidos), y envuelve la app en <FeelProvider>.
Guarda el archivo como src/blocks/${b.file}.tsx sin cambiar nombres de clases (prefijo tb-).

\`\`\`tsx
${sourceOf(b).trim()}
\`\`\``

const tabs = [['vista', 'Vista previa'], ['codigo', 'Código'], ['agente', 'Lo que lee el agente']] as const
const sizes = [['movil', 390, Smartphone, 'Móvil'], ['tableta', 720, Tablet, 'Tableta'], ['todo', 0, Monitor, 'Completo']] as const

export default function BlockPage() {
  const { slug } = useParams()
  const block = bySlug(slug)
  const { feel, theme } = useFeel()
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('vista')
  const [size, setSize] = useState<(typeof sizes)[number][0]>('todo')
  const [dark, setDark] = useState(false)
  const [props, setProps] = useState<Record<string, number>>({})
  const [run, setRun] = useState(0)
  useEffect(() => { if (block) { setProps(defaults(block)); setTab('vista'); setRun(0) } }, [block])
  if (!block) return <section className="wrap page"><h1 className="h1">Ese bloque no existe</h1><Link to="/bloques" className="btn">Volver al catálogo</Link></section>

  const i = blocks.indexOf(block)
  const prev = blocks[(i - 1 + blocks.length) % blocks.length], next = blocks[(i + 1) % blocks.length]
  const { Component } = block
  const usage = `<${block.file}${block.controls.map((c) => ` ${c.key}={${props[c.key] ?? c.value}}`).join('')} />`
  const source = sourceOf(block)
  const related = blocks.filter((b) => b.category === block.category && b !== block).slice(0, 3)
  const width = sizes.find((z) => z[0] === size)![1]
  const changed = block.controls.some((c) => (props[c.key] ?? c.value) !== c.value)

  return (
    <section className="wrap page block-page">
      <div className="crumbs">
        <Link to="/bloques"><ArrowLeft size={14} /> Bloques</Link>
        <Link to={`/bloques?cat=${block.category}`}>{block.category}</Link>
        <span>N.º {String(i + 1).padStart(2, '0')} de {blocks.length}</span>
        <span className="crumbs-nav"><Link to={`/b/${prev.slug}`} aria-label="Anterior"><ArrowLeft size={15} /></Link><Link to={`/b/${next.slug}`} aria-label="Siguiente"><ArrowRight size={15} /></Link></span>
      </div>
      <div className="block-head">
        <div>
          <motion.h1 key={block.slug} className="h1" initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.45 }}>{block.name}</motion.h1>
          <p className="lead left">{block.desc}</p>
        </div>
        <div className="meta">
          <span className="tag" data-tier={block.tier}>{block.tier === 'gratis' ? 'Gratis · MIT' : 'Pro'}</span>
          <span className="tag">React 19</span><span className="tag">motion</span>
          <span className="tag">{source.trim().split('\n').length} líneas</span>
        </div>
      </div>

      <div className="bench" data-tab={tab}>
        <div className="bench-main">
          <div className="bench-bar">
            <div className="seg">
              {tabs.map(([t, label]) => (
                <button key={t} className="seg-item" aria-pressed={tab === t} onClick={() => { setTab(t); play('tick') }}>
                  {tab === t && <motion.span layoutId="bench-seg" className="seg-pill" />}<span>{label}</span>
                </button>
              ))}
            </div>
            <div className="bench-actions">
              {tab === 'vista' && (
                <>
                  <div className="seg bench-sizes" role="radiogroup" aria-label="Ancho de la vista previa">
                    {sizes.map(([z, , Icon, label]) => (
                      <button key={z} className="seg-item" role="radio" aria-checked={size === z} aria-label={label} title={label} onClick={() => { setSize(z); play('tick') }}>
                        {size === z && <motion.span layoutId="bench-size" className="seg-pill" />}<span><Icon size={14} /></span>
                      </button>
                    ))}
                  </div>
                  {theme === 'claro' && <button className="tool" aria-pressed={dark} aria-label="Probar sobre fondo oscuro" title="Probar sobre fondo oscuro" onClick={() => { setDark(!dark); play(dark ? 'off' : 'on') }}>{dark ? <Sun size={15} /> : <Moon size={15} />}</button>}
                  <button className="tool" aria-label="Repetir la animación" title="Repetir" onClick={() => { setRun((r) => r + 1); play('tick') }}><RotateCcw size={15} /></button>
                </>
              )}
              <CopyButton text={prompt(block)} label="Copiar prompt" className="btn btn-solid btn-sm" />
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {tab === 'vista' ? (
              <motion.div key="vista" className={`stage${dark ? ' dark-scope' : ''}`} data-dark={dark} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <motion.div className="stage-frame" data-slug={block.slug} data-sized={width > 0} animate={{ maxWidth: width || 1400 }}>
                  <motion.div key={run} initial={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}><Component {...props} /></motion.div>
                </motion.div>
                {width > 0 && <span className="stage-size">{width} px</span>}
              </motion.div>
            ) : (
              <motion.div key={tab} className="bench-code" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <div className="bench-file">
                  <span>{tab === 'codigo' ? `src/blocks/${block.file}.tsx` : 'prompt.md'}</span>
                  <small>{tab === 'codigo' ? 'Un archivo. Es tuyo: cámbialo.' : 'Esto es exactamente lo que copia el botón "Copiar prompt".'}</small>
                  <CopyButton text={tab === 'codigo' ? source : prompt(block)} label="Copiar" className="btn btn-sm bench-copy" />
                </div>
                <Code max={560} lines>{tab === 'codigo' ? source : prompt(block)}</Code>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <aside className="inspector">
          <h3>Ajustes en vivo {changed && <button className="tb-link" onClick={() => { setProps(defaults(block)); setRun((r) => r + 1); play('off') }}>Restablecer</button>}</h3>
          {block.controls.map((c) => (
            <label key={c.key} className="knob">
              <span>{c.label}<output>{props[c.key] ?? c.value}{c.unit ? ` ${c.unit}` : ''}</output></span>
              <input type="range" min={c.min} max={c.max} step={c.step} value={props[c.key] ?? c.value}
                style={{ '--p': `${(((props[c.key] ?? c.value) - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties}
                onChange={(e) => setProps((p) => ({ ...p, [c.key]: Number(e.target.value) }))} />
            </label>
          ))}
          <div className="knob">
            <span>Resorte global</span><FeelPicker id="inspector" />
            <dl className="spring"><div><dt>rigidez</dt><dd>{FEELS[feel].stiffness}</dd></div><div><dt>amortig.</dt><dd>{FEELS[feel].damping}</dd></div><div><dt>masa</dt><dd>{FEELS[feel].mass}</dd></div></dl>
          </div>
          {block.sounds.length > 0 && (
            <div className="knob">
              <span>Sonidos del bloque</span>
              <div className="sound-chips">
                {block.sounds.map((s) => <button key={s} className="sound-chip" onClick={() => play(s)}><Volume2 size={12} /> {s}</button>)}
              </div>
            </div>
          )}
          <code className="inspector-usage">{usage}</code>
        </aside>
      </div>

      <div className="facts-grid">
        {([['Cuándo usarlo', block.use, CircleCheck, 'ok'], ['Cuándo no', block.avoid, Ban, 'bad'], ['Movimiento', block.motion, Waves, ''], ['Accesibilidad', block.a11y, Accessibility, '']] as const).map(([t, d, Icon, tone], n) => (
          <Reveal key={t} delay={n * 0.05}><article className="fact" data-tone={tone}><span><Icon size={16} /></span><h2>{t}</h2><p>{d}</p></article></Reveal>
        ))}
        <Reveal className="fact-wide"><article className="fact" data-tone="agent"><span><Bot size={16} /></span><h2>Notas para el agente</h2><p>{block.ai}</p></article></Reveal>
      </div>

      <div className="sheet">
        <div className="sheet-col">
          <h2 className="h3">Instalación</h2>
          <Command>{`npx shadcn@latest add @tacto/${block.slug}`}</Command>
          <p className="muted">O copia el archivo y sus dependencias:</p>
          <Command>npm install motion lucide-react</Command>
        </div>
        <div className="sheet-col">
          <h2 className="h3">Uso</h2>
          <Code>{`import ${block.file} from '@/blocks/${block.file}'\n\n${usage}`}</Code>
        </div>
      </div>
      {block.controls.length > 0 && (
        <>
          <h2 className="h3">Propiedades</h2>
          <table className="props">
            <thead><tr><th>Propiedad</th><th>Qué controla</th><th>Tipo</th><th>Por defecto</th><th>Rango</th></tr></thead>
            <tbody>{block.controls.map((c) => <tr key={c.key}><td><code>{c.key}</code></td><td>{c.label}</td><td>number</td><td>{c.value}{c.unit ? ` ${c.unit}` : ''}</td><td>{c.min}–{c.max}</td></tr>)}</tbody>
          </table>
        </>
      )}

      {related.length > 0 && (
        <>
          <h2 className="h3 related-title">Más en {block.category}</h2>
          <div className="related" data-wide={!!block.wide}>{related.map((b) => <BlockCard key={b.slug} block={b} />)}</div>
        </>
      )}

      <div className="pager">
        <Link to={`/b/${prev.slug}`}><span>Anterior</span>{prev.name}</Link>
        <Link to={`/b/${next.slug}`}><span>Siguiente</span>{next.name}</Link>
      </div>
    </section>
  )
}
