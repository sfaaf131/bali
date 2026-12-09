import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { IcoA11y as Accessibility, IcoArrowLeft as ArrowLeft, IcoArrowRight as ArrowRight, IcoBan as Ban, IcoBot as Bot, IcoCheckCircle as CircleCheck, IcoMonitor as Monitor, IcoMoon as Moon, IcoRotate as RotateCcw, IcoPhone as Smartphone, IcoSun as Sun, IcoTablet as Tablet, IcoWave as Waves } from '../ui/icons'
import { blocks, bySlug, defaults, type Block } from '../blocks'
import { loadSource, type Source } from '../blocks/sources'
import Code from '../ui/Code'
import { Command, CopyButton, FeelPicker } from '../ui/bits'
import { onRovingKey } from '../ui/roving'
import BlockCard from '../ui/BlockCard'
import Masonry from '../ui/Masonry'
import BlockPreview from '../ui/BlockPreview'
import { useFeel, type SpringConfig } from '../lib/feel'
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
Licencia MIT. Conserva el aviso de licencia junto al código.${b.origin === 'Bencho' ? '' : ' Los avisos de copyright de los autores originales están en /licencias.txt.'}

Instalación (incluye las dependencias y los recursos): ${install(b)}
Si copias a mano, guarda el .tsx y el .css en components/tacto/${b.dir}/. ${b.origin === 'Bencho' ? `Conserva este aviso de licencia en components/tacto/LICENSES.txt:\n\n${benchoLicense.trim()}` : 'Conserva en components/tacto/LICENSES.txt los avisos de licencia de https://' + window.location.host + '/licencias.txt.'}

Uso: import { ${b.exportName} } from '@/components/tacto/${b.dir}/${b.file}'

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
Si copias a mano, copia también components/tacto/lib/feel.tsx (resorte global), components/tacto/lib/sound.ts (sonidos), components/tacto/blocks.css (estilos)${src.code.includes('../lib/canvas') ? ' y components/tacto/lib/canvas.ts (lienzo)' : ''}, y envuelve la app en <FeelProvider>.
Licencia: MIT.
Guarda el archivo como components/tacto/${b.file}.tsx sin cambiar nombres de clases (prefijo tb-).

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
      <div className="hero-actions"><Link to="/bloques" className="btn btn-solid">Ver todos los bloques</Link><Link to="/" className="btn">Ir al inicio</Link></div>
    </section>
  )
  return <BlockBench key={block.slug} block={block} />
}

function BlockBench({ block }: { block: Block }) {
  const { theme, springConfig, customSpring, setCustomSpring } = useFeel()
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('vista')
  const [size, setSize] = useState<(typeof sizes)[number][0]>('todo')
  const [dark, setDark] = useState(false)
  const [props, setProps] = useState<Record<string, number>>(() => defaults(block))
  const [run, setRun] = useState(0)
  const [src, setSrc] = useState<Source>({ code: '' })
  const [srcError, setSrcError] = useState(false)
  const [srcRun, setSrcRun] = useState(0)
  useEffect(() => {
    let live = true
    loadSource(block).then((r) => { if (live) setSrc(r) }, () => { if (live) setSrcError(true) })
    return () => { live = false }
  }, [block, srcRun])

  const i = blocks.indexOf(block)
  const prev = blocks[(i - 1 + blocks.length) % blocks.length], next = blocks[(i + 1) % blocks.length]
  const usage = block.dir ? `<${block.exportName} />` : `<${block.file}${block.controls.map((c) => ` ${c.key}={${props[c.key] ?? c.value}}`).join('')} />`
  const source = src.code
  const ready = source.length > 0
  const related = blocks.filter((b) => b.category === block.category && b !== block).slice(0, 3)
  const width = sizes.find((z) => z[0] === size)![1]
  const changed = block.controls.some((c) => (props[c.key] ?? c.value) !== c.value)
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
                <button type="button" key={t} role="tab" id={`bench-tab-${t}`} aria-controls={`bench-panel-${t}`} aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} className="seg-item" onClick={() => { setTab(t) }} onKeyDown={(e) => onRovingKey(e, tabs.map(([k]) => k), tab, setTab)}>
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
              <motion.div key="vista" role="tabpanel" id="bench-panel-vista" aria-labelledby="bench-tab-vista" className={`stage${dark ? ' dark-scope dark' : ''}`} data-dark={dark} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <motion.div className="stage-frame" data-slug={block.slug} data-own={!block.dir} data-sized={width > 0} animate={{ maxWidth: width || 1400 }}>
                  <motion.div key={run} initial={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}><BlockPreview key={block.slug} block={block}>{(Demo) => <Demo {...props} />}</BlockPreview></motion.div>
                </motion.div>
                {width > 0 && <span className="stage-size">{width} px</span>}
              </motion.div>
            ) : (
              <motion.div key={tab} role="tabpanel" id={`bench-panel-${tab}`} aria-labelledby={`bench-tab-${tab}`} className="bench-code" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <div className="bench-file">
                  <span>{tab === 'codigo' ? block.dir ? `components/tacto/${block.dir}/${block.file}.tsx` : `components/tacto/${block.file}.tsx` : 'prompt.md'}</span>
                  <small>{tab === 'codigo' ? 'Un archivo. Es tuyo: cámbialo.' : 'Lo mismo que copia el botón "Copiar para agente".'}</small>
                  <CopyButton text={tab === 'codigo' ? block.origin === 'Bencho' ? licensed(source) : source : agentText} label="Copiar" className="btn btn-sm bench-copy" disabled={!ready} />
                </div>
                {srcError ? (
                  <div className="bench-error" role="alert">
                    <p>No se pudo cargar el código fuente.</p>
                    <button type="button" className="btn btn-sm" onClick={() => { setSrc({ code: '' }); setSrcError(false); setSrcRun((r) => r + 1) }}>Reintentar</button>
                  </div>
                ) : <Code max={520} lines>{tab === 'codigo' ? source : agentText}</Code>}
                {tab === 'codigo' && src.css && <><div className="bench-file"><span>components/tacto/{block.dir}/{block.file}.css</span><CopyButton text={block.origin === 'Bencho' ? licensed(src.css) : src.css} label="Copiar" className="btn btn-sm bench-copy" disabled={!ready} /></div><Code max={320} lines>{src.css}</Code></>}
              </motion.div>
            )}
          </AnimatePresence>
          {tab === 'vista' && (
            <div className="bench-tools">
              <div className="seg bench-sizes" role="radiogroup" aria-label="Ancho de la vista previa">
                {sizes.map(([z, , Icon, label]) => (
                  <button type="button" key={z} className="seg-item" role="radio" aria-checked={size === z} tabIndex={size === z ? 0 : -1} aria-label={label} title={label} onClick={() => { setSize(z) }} onKeyDown={(e) => onRovingKey(e, sizes.map(([k]) => k), size, setSize)}>
                    {size === z && <motion.span layoutId="bench-size" className="seg-pill" />}<span><Icon size={14} /></span>
                  </button>
                ))}
              </div>
              {theme === 'claro' && <button type="button" className="round" aria-pressed={dark} aria-label="Probar sobre fondo oscuro" title="Probar sobre fondo oscuro" onClick={() => { setDark(!dark) }}>{dark ? <Sun size={15} /> : <Moon size={15} />}</button>}
              <button type="button" className="round" aria-label="Repetir la animación" title="Repetir" onClick={() => { setRun((r) => r + 1) }}><RotateCcw size={15} /></button>
            </div>
          )}
        </div>
        <aside className="inspector">
          <div className="inspector-head">{block.name}<span className="tag" data-tier="gratis">MIT</span></div>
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
          {customSpring && <button type="button" className="tb-link inspector-reset" onClick={() => { setCustomSpring(null) }}>Restablecer resorte</button>}
          {changed && <button type="button" className="tb-link inspector-reset" onClick={() => { setProps(defaults(block)); setRun((r) => r + 1) }}>Restablecer ajustes</button>}
          <div className="inspector-actions">
            <CopyButton text={agentText} label="Copiar para agente" className="btn btn-solid full inspector-cta" disabled={!ready} />
            <CopyButton text={install(block)} label="Copiar comando CLI" className="btn full" />
          </div>
        </aside>
      </div>

      <div className="panel">
        <motion.h1 key={block.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{block.name}</motion.h1>
        <p className="panel-desc">{block.desc}</p>
        <div className="meta"><Link to={`/bloques?cat=${encodeURIComponent(block.category)}`} className="tag">{block.category}</Link><span className="tag">React 19</span>{block.origin ? <a className="tag" href="/licencias.txt">MIT</a> : <span className="tag">motion</span>}<span className="tag">{ready ? `${source.trim().split('\n').length} líneas` : 'Cargando…'}</span></div>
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
          <p className="muted">{block.dir ? 'Incluye las dependencias, los estilos y el aviso de licencia MIT.' : 'Incluye los archivos del núcleo. Importa blocks.css y envuelve la app en FeelProvider.'}</p>
        </div>
        <div className="sheet-col">
          <h2 className="h3">Uso</h2>
          <Code>{block.dir ? `import { ${block.exportName} } from '@/components/tacto/${block.dir}/${block.file}'\n\n${usage}` : `import ${block.file} from '@/components/tacto/${block.file}'\n\n${usage}`}</Code>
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
          <Masonry wide={!!block.wide}>{related.map((b, n) => <BlockCard key={b.slug} block={b} index={n + 2} />)}</Masonry>
        </>
      )}
    </section>
  )
}
