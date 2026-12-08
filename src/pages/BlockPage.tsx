import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Accessibility, ArrowLeft, ArrowRight, Ban, Bot, CircleCheck, Monitor, Moon, RotateCcw, Smartphone, Sun, Tablet, Volume2, Waves } from 'lucide-react'
import { blocks, bySlug, defaults, type Block } from '../blocks'
import { loadSource, type Source } from '../blocks/sources'
import { play } from '../lib/sound'
import Code from '../ui/Code'
import { Command, CopyButton, FeelPicker } from '../ui/bits'
import BlockCard from '../ui/BlockCard'
import BlockPreview from '../ui/BlockPreview'
import { FEELS, useFeel } from '../lib/feel'
import benchoLicense from '../vendor/bencho/LICENSE?raw'

const install = (b: Block) => `npx shadcn@latest add ${window.location.origin}/r/${b.slug}.json`
const licensed = (source: string) => `/*\n${benchoLicense.trim()}\n*/\n\n${source}`

const prompt = (b: Block, src: Source) => b.dir ? `Agrega el bloque "${b.name}" a este proyecto.

Qué es: ${b.desc}
Origen: ${b.origin}, licencia MIT. Conserva el aviso de licencia junto al código.

Instalación (incluye las dependencias y los recursos): ${install(b)}
Si copias a mano, guarda el .tsx y el .css en src/vendor/bencho/${b.dir}/ junto con bencho-tokens.css en la carpeta superior. Conserva este aviso en src/vendor/bencho/LICENSE:

${benchoLicense.trim()}

Uso: import { ${b.exportName} } from '@/vendor/bencho/${b.dir}/${b.file}'

\`\`\`tsx
${src.code.trim()}
\`\`\`

\`\`\`css
${src.css?.trim()}
\`\`\`` : `Agrega el bloque "${b.name}" de Tacto a este proyecto.

Qué es: ${b.desc}
Cuándo usarlo: ${b.use}
Cuándo no: ${b.avoid}
Reglas: ${b.ai}

Dependencias: npm install motion lucide-react
Copia también src/lib/feel.tsx (resorte global) y src/lib/sound.ts (sonidos), y envuelve la app en <FeelProvider>.
Guarda el archivo como src/blocks/${b.file}.tsx sin cambiar nombres de clases (prefijo tb-).

\`\`\`tsx
${src.code.trim()}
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
  const [src, setSrc] = useState<Source>({ code: '' })
  useEffect(() => { if (block) { setProps(defaults(block)); setTab('vista'); setRun(0) } }, [block])
  useEffect(() => {
    let live = true
    setSrc({ code: '' })
    if (block) loadSource(block).then((r) => { if (live) setSrc(r) })
    return () => { live = false }
  }, [block])
  if (!block) return <section className="wrap page"><h1 className="h1">Ese bloque no existe</h1><Link to="/bloques" className="btn">Volver al catálogo</Link></section>

  const i = blocks.indexOf(block)
  const prev = blocks[(i - 1 + blocks.length) % blocks.length], next = blocks[(i + 1) % blocks.length]
  const usage = block.dir ? `<${block.exportName} />` : `<${block.file}${block.controls.map((c) => ` ${c.key}={${props[c.key] ?? c.value}}`).join('')} />`
  const source = src.code
  const related = blocks.filter((b) => b.category === block.category && b !== block).slice(0, 3)
  const width = sizes.find((z) => z[0] === size)![1]
  const changed = block.controls.some((c) => (props[c.key] ?? c.value) !== c.value)

  return (
    <section className="block-page">
      <div className="bench" data-tab={tab}>
        <div className="bench-main">
          <div className="bench-bar">
            <Link to="/bloques" className="round" aria-label="Volver a los bloques"><ArrowLeft size={16} /></Link>
            <div className="seg">
              {tabs.map(([t, label]) => (
                <button key={t} className="seg-item" aria-pressed={tab === t} onClick={() => { setTab(t); play('tick') }}>
                  {tab === t && <motion.span layoutId="bench-seg" className="seg-pill" />}<span>{label}</span>
                </button>
              ))}
            </div>
            <span className="bench-count">{String(i + 1).padStart(2, '0')} / {blocks.length}</span>
            <Link to={`/b/${prev.slug}`} className="round" aria-label={`Anterior: ${prev.name}`}><ArrowLeft size={16} /></Link>
            <Link to={`/b/${next.slug}`} className="round" aria-label={`Siguiente: ${next.name}`}><ArrowRight size={16} /></Link>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {tab === 'vista' ? (
              <motion.div key="vista" className={`stage${dark ? ' dark-scope dark' : ''}`} data-dark={dark} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <motion.div className="stage-frame" data-slug={block.slug} data-own={!block.dir} data-sized={width > 0} animate={{ maxWidth: width || 1400 }}>
                  <motion.div key={run} initial={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}><BlockPreview key={block.slug} block={block}>{(Demo) => <Demo {...props} />}</BlockPreview></motion.div>
                </motion.div>
                {width > 0 && <span className="stage-size">{width} px</span>}
              </motion.div>
            ) : (
              <motion.div key={tab} className="bench-code" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <div className="bench-file">
                  <span>{tab === 'codigo' ? block.dir ? `${block.dir}/${block.file}.tsx` : `src/blocks/${block.file}.tsx` : 'prompt.md'}</span>
                  <small>{tab === 'codigo' ? 'Un archivo. Es tuyo: cámbialo.' : 'Lo mismo que copia el botón "Copiar prompt".'}</small>
                  <CopyButton text={tab === 'codigo' ? block.dir ? licensed(source) : source : prompt(block, src)} label="Copiar" className="btn btn-sm bench-copy" />
                </div>
                <Code max={520} lines>{tab === 'codigo' ? source : prompt(block, src)}</Code>
                {tab === 'codigo' && src.css && <><div className="bench-file"><span>{block.dir}/{block.file}.css</span><CopyButton text={licensed(src.css)} label="Copiar" className="btn btn-sm bench-copy" /></div><Code max={320} lines>{src.css}</Code></>}
              </motion.div>
            )}
          </AnimatePresence>
          {tab === 'vista' && (
            <div className="bench-tools">
              <div className="seg bench-sizes" role="radiogroup" aria-label="Ancho de la vista previa">
                {sizes.map(([z, , Icon, label]) => (
                  <button key={z} className="seg-item" role="radio" aria-checked={size === z} aria-label={label} title={label} onClick={() => { setSize(z); play('tick') }}>
                    {size === z && <motion.span layoutId="bench-size" className="seg-pill" />}<span><Icon size={14} /></span>
                  </button>
                ))}
              </div>
              {theme === 'claro' && <button className="round" aria-pressed={dark} aria-label="Probar sobre fondo oscuro" title="Probar sobre fondo oscuro" onClick={() => { setDark(!dark); play(dark ? 'off' : 'on') }}>{dark ? <Sun size={15} /> : <Moon size={15} />}</button>}
              <button className="round" aria-label="Repetir la animación" title="Repetir" onClick={() => { setRun((r) => r + 1); play('tick') }}><RotateCcw size={15} /></button>
            </div>
          )}
        </div>
        <aside className="inspector">
          <h3>{block.name}<span className="tag" data-tier={block.tier}>{block.tier === 'gratis' ? 'Gratis' : 'Pro'}</span></h3>
          {block.dir && <p className="inspector-note">Bloque de {block.origin}, sin cambios. Sus opciones se pasan como propiedades; están en el código.</p>}
          {!block.dir && block.controls.map((c) => (
            <label key={c.key} className="knob-row" style={{ '--p': `${(((props[c.key] ?? c.value) - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties}>
              <span>{c.label}</span><output>{props[c.key] ?? c.value}{c.unit ? ` ${c.unit}` : ''}</output>
              <input type="range" min={c.min} max={c.max} step={c.step} value={props[c.key] ?? c.value} onChange={(e) => setProps((p) => ({ ...p, [c.key]: Number(e.target.value) }))} />
            </label>
          ))}
          <div className="knob-row knob-static"><span>Resorte</span><FeelPicker id="inspector" /></div>
          <dl className="spring"><div><dt>rigidez</dt><dd>{FEELS[feel].stiffness}</dd></div><div><dt>amortig.</dt><dd>{FEELS[feel].damping}</dd></div><div><dt>masa</dt><dd>{FEELS[feel].mass}</dd></div></dl>
          {block.sounds.length > 0 && (
            <div className="knob-row knob-static">
              <span>Sonidos</span>
              <div className="sound-chips">{block.sounds.map((s) => <button key={s} className="sound-chip" onClick={() => play(s)}><Volume2 size={12} /> {s}</button>)}</div>
            </div>
          )}
          {changed && <button className="tb-link inspector-reset" onClick={() => { setProps(defaults(block)); setRun((r) => r + 1); play('off') }}>Restablecer ajustes</button>}
          <CopyButton text={prompt(block, src)} label="Copiar prompt" className="btn btn-solid full inspector-cta" />
        </aside>
      </div>

      <div className="panel">
        <motion.h1 key={block.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{block.name}</motion.h1>
        <p className="panel-desc">{block.desc}</p>
        <div className="meta"><Link to={`/bloques?cat=${block.category}`} className="tag">{block.category}</Link><span className="tag">React 19</span>{block.origin ? <a className="tag" href="/licencias.txt">{block.origin} · MIT</a> : <span className="tag">motion</span>}<span className="tag">{source.trim().split('\n').length} líneas</span></div>
        <div className="facts-grid">
          {([['Cuándo usarlo', block.use, CircleCheck, 'ok'], ['Cuándo no', block.avoid, Ban, 'bad'], ['Movimiento', block.motion, Waves, ''], ['Accesibilidad', block.a11y, Accessibility, ''], ['Notas para el agente', block.ai, Bot, 'agent']] as const).filter(([, d]) => d).map(([t, d, Icon, tone]) => (
            <article key={t} className="fact" data-tone={tone}><h2><Icon size={14} /> {t}</h2><p>{d}</p></article>
          ))}
        </div>
      </div>

      <div className="panel">
      <div className="sheet">
        <div className="sheet-col">
          <h2 className="h3">Instalación</h2>
          <Command>{install(block)}</Command>
          <p className="muted">{block.dir ? 'Incluye las dependencias, los estilos y el aviso MIT de Bencho.' : 'Incluye los archivos del núcleo. Importa blocks.css y envuelve la app en FeelProvider.'}</p>
        </div>
        <div className="sheet-col">
          <h2 className="h3">Uso</h2>
          <Code>{block.dir ? `import { ${block.exportName} } from '@/vendor/bencho/${block.dir}/${block.file}'\n\n${usage}` : `import ${block.file} from '@/blocks/${block.file}'\n\n${usage}`}</Code>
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

      </div>

      {related.length > 0 && (
        <>
          <h2 className="related-title">Más en {block.category}</h2>
          <div className="masonry" data-wide={!!block.wide}>{related.map((b, n) => <div key={b.slug}><BlockCard block={b} index={n + 2} /></div>)}</div>
        </>
      )}
    </section>
  )
}
