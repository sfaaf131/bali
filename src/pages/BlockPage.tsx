import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Accessibility, ArrowLeft, ArrowRight, Ban, Bot, Check, CircleCheck, FlaskConical, Grid3x3, Monitor, Moon, Plus, RotateCcw, Smartphone, Sun, Tablet, Volume2, Waves } from 'lucide-react'
import { blocks, bySlug, defaults, type Block } from '../blocks'
import { loadSource, type Source } from '../blocks/sources'
import { play } from '../lib/sound'
import Code from '../ui/Code'
import { Command, CopyButton, FeelPicker } from '../ui/bits'
import BlockCard from '../ui/BlockCard'
import BlockPreview from '../ui/BlockPreview'
import { useFeel, type SpringConfig } from '../lib/feel'
import { useLabSlugs } from '../lib/lab'
import benchoLicense from '../vendor/bencho/LICENSE?raw'

const install = (b: Block) => `npx shadcn@latest add ${window.location.origin}/r/${b.slug}.json`
const licensed = (source: string) => `/*\n${benchoLicense.trim()}\n*/\n\n${source}`

const ownDependencies = (code: string) => {
  const found = new Set(['motion'])
  for (const m of code.matchAll(/^import\s+(?:["']([^"']+)["']|[\s\S]*?\sfrom\s+["']([^"']+)["'])/gm)) {
    const spec = m[1] ?? m[2]
    if (!spec || spec.startsWith('.') || spec === 'react') continue
    const parts = spec.split('/')
    found.add(spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0])
  }
  return [...found].sort()
}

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

Instalación (incluye el núcleo y las dependencias): ${install(b)}
Dependencias: npm install ${ownDependencies(src.code).join(' ')}
Si copias a mano, copia también src/lib/feel.tsx (resorte global), src/lib/sound.ts (sonidos), src/blocks/blocks.css (estilos)${src.code.includes('../lib/canvas') ? ' y src/lib/canvas.ts (lienzo)' : ''}, y envuelve la app en <FeelProvider>.
Licencia: MIT.
Guarda el archivo como src/blocks/${b.file}.tsx sin cambiar nombres de clases (prefijo tb-).

\`\`\`tsx
${src.code.trim()}
\`\`\``

const tabs = [['vista', 'Vista previa'], ['codigo', 'Código'], ['agente', 'Contexto agente']] as const

const withSettings = (base: string, b: Block, props: Record<string, number> | null, spring: SpringConfig | null) => {
  const extra = [
    spring && `- Resorte personalizado (useFeel().setCustomSpring): { stiffness: ${Math.round(spring.stiffness)}, damping: ${Math.round(spring.damping)}, mass: ${+spring.mass.toFixed(1)} }`,
    props && `- Propiedades ajustadas: ${b.controls.map((c) => `${c.key}={${props[c.key] ?? c.value}}`).join(' ')}`,
  ].filter(Boolean)
  return extra.length ? `${base}\n\nAjustes activos en el banco de pruebas:\n${extra.join('\n')}` : base
}
const sizes = [['movil', 390, Smartphone, 'Móvil'], ['tableta', 720, Tablet, 'Tableta'], ['todo', 0, Monitor, 'Completo']] as const

export default function BlockPage() {
  const { slug } = useParams()
  const block = bySlug(slug)
  if (!block) return (
    <section className="wrap page not-found">
      <h1 className="h1">Ese bloque no existe</h1>
      <p className="muted">El enlace puede estar mal escrito o el bloque cambió de nombre. Explora el catálogo completo o vuelve al inicio.</p>
      <div className="open-actions"><Link to="/bloques" className="btn btn-solid">Ver todos los bloques</Link><Link to="/" className="btn">Ir al inicio</Link></div>
    </section>
  )
  return <BlockBench key={block.slug} block={block} />
}

function BlockBench({ block }: { block: Block }) {
  const { theme, springConfig, customSpring, setCustomSpring } = useFeel()
  const [labSlugs, lab] = useLabSlugs()
  const go = useNavigate()
  const [grid, setGrid] = useState(false)
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('vista')
  const [size, setSize] = useState<(typeof sizes)[number][0]>('todo')
  const [dark, setDark] = useState(false)
  const [props, setProps] = useState<Record<string, number>>(() => defaults(block))
  const [run, setRun] = useState(0)
  const [src, setSrc] = useState<Source>({ code: '' })
  useEffect(() => {
    let live = true
    loadSource(block).then((r) => { if (live) setSrc(r) })
    return () => { live = false }
  }, [block])

  const i = blocks.indexOf(block)
  const prev = blocks[(i - 1 + blocks.length) % blocks.length], next = blocks[(i + 1) % blocks.length]
  const usage = block.dir ? `<${block.exportName} />` : `<${block.file}${block.controls.map((c) => ` ${c.key}={${props[c.key] ?? c.value}}`).join('')} />`
  const source = src.code
  const ready = source.length > 0
  const related = blocks.filter((b) => b.category === block.category && b !== block).slice(0, 3)
  const width = sizes.find((z) => z[0] === size)![1]
  const changed = block.controls.some((c) => (props[c.key] ?? c.value) !== c.value)
  const inLab = labSlugs.includes(block.slug)
  const agentText = withSettings(prompt(block, src), block, changed ? props : null, customSpring)
  const setSpring = (patch: Partial<SpringConfig>) => setCustomSpring({ ...springConfig, ...patch })

  return (
    <section className="block-page">
      <div className="bench" data-tab={tab}>
        <div className="bench-main">
          <div className="bench-bar">
            <Link to="/bloques" className="round" aria-label="Volver a los bloques"><ArrowLeft size={16} /></Link>
            <div className="seg" role="tablist" aria-label="Vista del bloque">
              {tabs.map(([t, label]) => (
                <button type="button" key={t} role="tab" aria-selected={tab === t} className="seg-item" onClick={() => { setTab(t); play('tick') }}>
                  {tab === t && <motion.span layoutId="bench-seg" className="seg-pill" />}<span>{label}</span>
                </button>
              ))}
            </div>
            <span className="bench-count">{String(i + 1).padStart(2, '0')} / {blocks.length}</span>
            <Link to={`/b/${prev.slug}`} className="round" aria-label={`Anterior: ${prev.name}`}><ArrowLeft size={16} /></Link>
            <Link to={`/b/${next.slug}`} className="round" aria-label={`Siguiente: ${next.name}`}><ArrowRight size={16} /></Link>
            <button type="button" className="bench-lab" aria-pressed={inLab} onClick={() => { lab.toggle(block.slug); play(inLab ? 'off' : 'pop') }}>
              {inLab ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}{inLab ? 'En Lab' : 'Lab'}
            </button>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {tab === 'vista' ? (
              <motion.div key="vista" className={`stage${dark ? ' dark-scope dark' : ''}`} data-dark={dark} data-grid={grid} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <motion.div className="stage-frame" data-slug={block.slug} data-own={!block.dir} data-sized={width > 0} animate={{ maxWidth: width || 1400 }}>
                  <motion.div key={run} initial={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}><BlockPreview key={block.slug} block={block}>{(Demo) => <Demo {...props} />}</BlockPreview></motion.div>
                </motion.div>
                {width > 0 && <span className="stage-size">{width} px</span>}
              </motion.div>
            ) : (
              <motion.div key={tab} className="bench-code" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <div className="bench-file">
                  <span>{tab === 'codigo' ? block.dir ? `${block.dir}/${block.file}.tsx` : `src/blocks/${block.file}.tsx` : 'prompt.md'}</span>
                  <small>{tab === 'codigo' ? 'Un archivo. Es tuyo: cámbialo.' : 'Lo mismo que copia el botón "Copiar para agente".'}</small>
                  <CopyButton text={tab === 'codigo' ? block.dir ? licensed(source) : source : agentText} label="Copiar" className="btn btn-sm bench-copy" disabled={!ready} />
                </div>
                <Code max={520} lines>{tab === 'codigo' ? source : agentText}</Code>
                {tab === 'codigo' && src.css && <><div className="bench-file"><span>{block.dir}/{block.file}.css</span><CopyButton text={licensed(src.css)} label="Copiar" className="btn btn-sm bench-copy" disabled={!ready} /></div><Code max={320} lines>{src.css}</Code></>}
              </motion.div>
            )}
          </AnimatePresence>
          {tab === 'vista' && (
            <div className="bench-tools">
              <div className="seg bench-sizes" role="radiogroup" aria-label="Ancho de la vista previa">
                {sizes.map(([z, , Icon, label]) => (
                  <button type="button" key={z} className="seg-item" role="radio" aria-checked={size === z} aria-label={label} title={label} onClick={() => { setSize(z); play('tick') }}>
                    {size === z && <motion.span layoutId="bench-size" className="seg-pill" />}<span><Icon size={14} /></span>
                  </button>
                ))}
              </div>
              <button type="button" className="round" aria-pressed={grid} aria-label="Mostrar cuadrícula técnica" title="Cuadrícula técnica" onClick={() => { setGrid(!grid); play('tick') }}><Grid3x3 size={15} aria-hidden /></button>
              {theme === 'claro' && <button type="button" className="round" aria-pressed={dark} aria-label="Probar sobre fondo oscuro" title="Probar sobre fondo oscuro" onClick={() => { setDark(!dark); play(dark ? 'off' : 'on') }}>{dark ? <Sun size={15} /> : <Moon size={15} />}</button>}
              <button type="button" className="round" aria-label="Repetir la animación" title="Repetir" onClick={() => { setRun((r) => r + 1); play('tick') }}><RotateCcw size={15} /></button>
            </div>
          )}
        </div>
        <aside className="inspector">
          <div className="inspector-head">{block.name}<span className="tag" data-tier="gratis">{block.origin ?? 'Tacto'} · MIT</span></div>
          {block.dir && <p className="inspector-note">Bloque de {block.origin} (MIT). Sus opciones se pasan como propiedades; están en el código.</p>}
          {!block.dir && block.controls.map((c) => (
            <label key={c.key} className="knob-row" style={{ '--p': `${(((props[c.key] ?? c.value) - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties}>
              <span>{c.label}</span><output>{props[c.key] ?? c.value}{c.unit ? ` ${c.unit}` : ''}</output>
              <input type="range" min={c.min} max={c.max} step={c.step} value={props[c.key] ?? c.value} onChange={(e) => setProps((p) => ({ ...p, [c.key]: Number(e.target.value) }))} />
            </label>
          ))}
          <div className="knob-row knob-static"><span>Resorte</span><FeelPicker id="inspector" /></div>
          {([['Rigidez', 'stiffness', 120, 850, 10], ['Amortig.', 'damping', 8, 55, 1], ['Masa', 'mass', 0.5, 2.5, 0.1]] as const).map(([label, key, min, max, step]) => {
            const v = Math.min(max, Math.max(min, springConfig[key]))
            return (
              <label key={key} className="knob-row" style={{ '--p': `${((v - min) / (max - min)) * 100}%` } as React.CSSProperties}>
                <span>{label}</span><output>{key === 'mass' ? v.toFixed(1) : Math.round(v)}</output>
                <input type="range" min={min} max={max} step={step} value={key === 'mass' ? +v.toFixed(1) : Math.round(v)} onChange={(e) => setSpring({ [key]: Number(e.target.value) })} />
              </label>
            )
          })}
          <dl className="spring"><div><dt>k</dt><dd>{Math.round(springConfig.stiffness)}</dd></div><div><dt>c</dt><dd>{Math.round(springConfig.damping)}</dd></div><div><dt>m</dt><dd>{springConfig.mass.toFixed(1)}</dd></div></dl>
          {customSpring && <button type="button" className="tb-link inspector-reset" onClick={() => { setCustomSpring(null); play('off') }}>Restablecer resorte</button>}
          {block.sounds.length > 0 && (
            <div className="knob-row knob-static">
              <span>Sonidos</span>
              <div className="sound-chips">{block.sounds.map((s) => <button type="button" key={s} className="sound-chip" onClick={() => play(s)}><Volume2 size={12} /> {s}</button>)}</div>
            </div>
          )}
          {changed && <button type="button" className="tb-link inspector-reset" onClick={() => { setProps(defaults(block)); setRun((r) => r + 1); play('off') }}>Restablecer ajustes</button>}
          <div className="inspector-actions">
            <CopyButton text={agentText} label="Copiar para agente" className="btn btn-solid full inspector-cta" disabled={!ready} />
            <button type="button" className="btn full" onClick={() => { lab.add(block.slug); play('pop'); go('/lab') }}><FlaskConical size={15} aria-hidden /> Abrir en Lab</button>
          </div>
        </aside>
      </div>

      <div className="panel">
        <motion.h1 key={block.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{block.name}</motion.h1>
        <p className="panel-desc">{block.desc}</p>
        <div className="meta"><Link to={`/bloques?cat=${encodeURIComponent(block.category)}`} className="tag">{block.category}</Link><span className="tag">React 19</span>{block.origin ? <a className="tag" href="/licencias.txt">{block.origin} · MIT</a> : <span className="tag">motion</span>}<span className="tag">{ready ? `${source.trim().split('\n').length} líneas` : 'Cargando…'}</span></div>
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
          <div className="doc-table" tabIndex={0} aria-label="Propiedades del bloque"><table className="props">
            <thead><tr><th>Propiedad</th><th>Qué controla</th><th>Tipo</th><th>Por defecto</th><th>Rango</th></tr></thead>
            <tbody>{block.controls.map((c) => <tr key={c.key}><td><code>{c.key}</code></td><td>{c.label}</td><td>number</td><td>{c.value}{c.unit ? ` ${c.unit}` : ''}</td><td>{c.min}–{c.max}</td></tr>)}</tbody>
          </table></div>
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
