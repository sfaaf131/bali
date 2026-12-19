import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { IcoA11y as Accessibility, IcoArrowLeft as ArrowLeft, IcoArrowRight as ArrowRight, IcoBan as Ban, IcoBot as Bot, IcoCheckCircle as CircleCheck, IcoMonitor as Monitor, IcoMoon as Moon, IcoRotate as RotateCcw, IcoPhone as Smartphone, IcoSun as Sun, IcoTablet as Tablet, IcoWave as Waves } from '../ui/icons'
import { blocks, bySlug, defaults, type Block } from '../blocks'
import { agentPrompt, hasEmbeddedImages, loadSource, manualSetup, type CopyFile, type Source } from '../blocks/sources'
import Code from '../ui/Code'
import { Command, CopyButton, FeelPicker } from '../ui/bits'
import { onRovingKey } from '../lib/roving'
import BlockCard from '../ui/BlockCard'
import Masonry from '../ui/Masonry'
import BlockPreview, { useVendoredA11yFixes } from '../ui/BlockPreview'
import { useFeel, type SpringConfig } from '../lib/feel'
import benchoLicense from '../vendor/bencho/LICENSE?raw'

const install = (b: Block) => `npx shadcn@latest add ${window.location.origin}/r/${b.slug}.json`
const licensed = (source: string) => `/*\n${benchoLicense.trim()}\n*/\n\n${source}`

const tabs = [['preview', 'Preview'], ['code', 'Code'], ['agent', 'Agent context']] as const

const withSettings = (base: string, b: Block, props: Record<string, number> | null, spring: SpringConfig | null) => {
  const extra = [
    spring && `- Custom spring (useFeel().setCustomSpring): { stiffness: ${Math.round(spring.stiffness)}, damping: ${Math.round(spring.damping)}, mass: ${+spring.mass.toFixed(1)} }`,
    props && `- Adjusted props: ${b.controls.map((c) => `${c.key}={${props[c.key] ?? c.value}}`).join(' ')}`,
  ].filter(Boolean)
  return extra.length ? `${base}\n\nActive workbench settings:\n${extra.join('\n')}` : base
}
const sizes = [['mobile', 390, Smartphone, 'Mobile'], ['tablet', 720, Tablet, 'Tablet'], ['full', 0, Monitor, 'Full']] as const

export default function BlockPage() {
  const { slug } = useParams()
  const block = bySlug(slug)
  if (!block) return (
    <section className="wrap page not-found">
      <h1 className="h1">Block not found</h1>
      <p className="muted">The link may be mistyped or this block was retired. Explore the full catalog or head back home.</p>
      <div className="hero-actions"><Link to="/blocks" className="btn btn-solid">Browse all blocks</Link><Link to="/" className="btn">Go home</Link></div>
    </section>
  )
  return <BlockBench key={block.slug} block={block} />
}

function FileRow({ file, notice = false }: { file: CopyFile; notice?: boolean }) {
  const text = notice && !file.content.includes(benchoLicense.trim()) ? licensed(file.content) : file.content
  const parts = file.target.split('/')
  return (
    <div className="bench-file" role="group" aria-label={file.target}>
      <span>{parts.slice(0, -1).map((part, i) => <span key={i}>{part}/<wbr /></span>)}{parts.at(-1)}</span>
      <CopyButton text={text} label="Copy" className="btn btn-sm bench-copy" />
    </div>
  )
}

function SourceFiles({ block, src }: { block: Block; src: Source }) {
  const visible = [src.entry, ...src.styles]
  const shared = src.files.filter((f) => !visible.includes(f))
  const { commands, notes } = manualSetup(block, src)
  return (
    <>
      <div className="bench-setup">
        <p><strong>{src.files.length} files.</strong> Copy each file to the path shown.</p>
        {commands.map((command) => <code key={command}>{command}</code>)}
        <p>{notes}</p>
      </div>
      <details className="bench-shared">
        <summary>Shared files and license ({shared.length})</summary>
        {shared.map((file) => <FileRow key={file.target} file={file} />)}
      </details>
      {visible.map((file) => (
        <div key={file.target} className="bench-source">
          <FileRow file={file} notice={block.origin === 'Bencho'} />
          {hasEmbeddedImages(file.content) ? (
            <details className="bench-raw">
              <summary>Includes embedded images. View raw file</summary>
              <pre className="code" tabIndex={0} aria-label={file.target} data-lenis-prevent><code>{file.content}</code></pre>
            </details>
          ) : <Code max={file === src.entry ? 520 : 320} lines>{file.content}</Code>}
        </div>
      ))}
    </>
  )
}

function BlockBench({ block }: { block: Block }) {
  const { theme, springConfig, customSpring, setCustomSpring } = useFeel()
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('preview')
  const [size, setSize] = useState<(typeof sizes)[number][0]>('full')
  const [dark, setDark] = useState(false)
  const [props, setProps] = useState<Record<string, number>>(() => defaults(block))
  const [run, setRun] = useState(0)
  const previewRef = useRef<HTMLDivElement>(null)
  useVendoredA11yFixes(block, previewRef, `${run}:${tab}`)
  const [src, setSrc] = useState<Source | null>(null)
  const [srcError, setSrcError] = useState(false)
  // The bundle loads on first intent (hover/focus, opening a source tab, or pressing Copy for agent),
  // but the copy CTA itself stays focusable and enabled: it awaits the source and then copies.
  const [srcRequested, setSrcRequested] = useState(false)
  const pendingSrc = useRef<Promise<Source> | null>(null)
  const srcWanted = srcRequested || tab !== 'preview'
  const ensureSource = () => {
    if (src) return Promise.resolve(src)
    if (!pendingSrc.current) {
      pendingSrc.current = loadSource(block).then((source) => {
        setSrc(source)
        setSrcError(false)
        return source
      }).catch((error) => {
        pendingSrc.current = null
        setSrcError(true)
        throw error
      })
    }
    return pendingSrc.current
  }
  useEffect(() => {
    if (!srcWanted || srcError) return
    void ensureSource().catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps -- ensureSource is scoped to this keyed bench
  }, [block, srcError, srcWanted])
  const prefetchSrc = () => {
    if (srcError) return
    setSrcRequested(true)
    void ensureSource().catch(() => {})
  }

  const i = blocks.indexOf(block)
  const prev = blocks[(i - 1 + blocks.length) % blocks.length], next = blocks[(i + 1) % blocks.length]
  const usage = block.dir ? `<${block.exportName} />` : `<${block.file}${block.controls.map((c) => ` ${c.key}={${props[c.key] ?? c.value}}`).join('')} />`
  const ready = src !== null
  const lineCount = useMemo(() => src?.entry.content.trim().split('\n').length, [src])
  const brief = useMemo(() => src ? agentPrompt(block, src, window.location.origin) : '', [block, src])
  const related = blocks.filter((b) => b.category === block.category && b !== block).slice(0, 3)
  const width = sizes.find((z) => z[0] === size)![1]
  const changed = block.controls.some((c) => (props[c.key] ?? c.value) !== c.value)
  const springApplies = !block.dir
  const agentText = src ? withSettings(brief, block, changed ? props : null, springApplies ? customSpring : null) : ''
  const copyAgent = async (): Promise<string | null> => {
    setSrcRequested(true)
    let source: Source
    try {
      source = await ensureSource()
    } catch {
      return null
    }
    const text = agentPrompt(block, source, window.location.origin)
    return withSettings(text, block, changed ? props : null, springApplies ? customSpring : null)
  }
  const setSpring = (patch: Partial<SpringConfig>) => setCustomSpring({ ...springConfig, ...patch })

  return (
    <section className="block-page">
      <header className="block-heading">
        <h1>{block.name}</h1>
        <span>{block.category} · MIT</span>
      </header>
      <div className="bench" data-tab={tab}>
        <div className="bench-main">
          <div className="bench-bar">
            <Link to="/blocks" className="round" aria-label="Back to blocks"><ArrowLeft size={16} /></Link>
            <div className="seg" role="tablist" aria-label="Block view">
              {tabs.map(([t, label]) => (
                <button type="button" key={t} role="tab" id={`bench-tab-${t}`} aria-controls={tab === t ? `bench-panel-${t}` : undefined} aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} className="seg-item" onClick={() => { setTab(t) }} onKeyDown={(e) => onRovingKey(e, tabs.map(([k]) => k), tab, setTab)}>
                  {tab === t && <motion.span layoutId="bench-seg" className="seg-pill" />}<span>{label}</span>
                </button>
              ))}
            </div>
            <span className="bench-count">{String(i + 1).padStart(2, '0')} / {blocks.length}</span>
            <Link to={`/b/${prev.slug}`} className="round" aria-label={`Previous: ${prev.name}`}><ArrowLeft size={16} /></Link>
            <Link to={`/b/${next.slug}`} className="round" aria-label={`Next: ${next.name}`}><ArrowRight size={16} /></Link>
          </div>
          <AnimatePresence mode="wait">
            {tab === 'preview' ? (
              <motion.div key="preview" role="tabpanel" id="bench-panel-preview" aria-labelledby="bench-tab-preview" className={`stage${dark ? ' dark-scope dark' : ''}`} data-dark={dark} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <motion.div className="stage-frame" data-slug={block.slug} data-own={!block.dir} data-sized={width > 0} animate={{ maxWidth: width || 1400 }}>
                  <motion.div ref={previewRef} key={run} initial={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}><BlockPreview key={block.slug} block={block}>{(Demo) => <Demo {...props} />}</BlockPreview></motion.div>
                </motion.div>
                {width > 0 && <span className="stage-size">{width} px</span>}
              </motion.div>
            ) : (
              <motion.div key={tab} role="tabpanel" id={`bench-panel-${tab}`} aria-labelledby={`bench-tab-${tab}`} className="bench-code" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                {tab === 'code' && src ? <SourceFiles block={block} src={src} /> : (
                  <div className="bench-file">
                    <span>{tab === 'code' ? 'Source files' : 'prompt.md'}</span>
                    {tab === 'agent' && <small>Same payload copied by "Copy for agent".</small>}
                    <span onPointerEnter={prefetchSrc} onFocus={prefetchSrc}><CopyButton text={agentText} label="Copy" className="btn btn-sm bench-copy" disabled={!ready} /></span>
                  </div>
                )}
                {srcError ? (
                  <div className="bench-error" role="alert">
                    <p>Could not load source code.</p>
                    <button type="button" className="btn btn-sm" onClick={() => setSrcError(false)}>Retry</button>
                  </div>
                ) : tab === 'agent' && ready && <Code max={520} lines>{agentText}</Code>}
              </motion.div>
            )}
          </AnimatePresence>
          {tab === 'preview' && (
            <div className="bench-tools">
              <div className="seg bench-sizes" role="radiogroup" aria-label="Preview width">
                {sizes.map(([z, , Icon, label]) => (
                  <button type="button" key={z} className="seg-item" role="radio" aria-checked={size === z} tabIndex={size === z ? 0 : -1} aria-label={label} title={label} onClick={() => { setSize(z) }} onKeyDown={(e) => onRovingKey(e, sizes.map(([k]) => k), size, setSize)}>
                    {size === z && <motion.span layoutId="bench-size" className="seg-pill" />}<span><Icon size={14} /></span>
                  </button>
                ))}
              </div>
              {theme === 'light' && <button type="button" className="round" aria-pressed={dark} aria-label="Test on dark background" title="Test on dark background" onClick={() => { setDark(!dark) }}>{dark ? <Sun size={15} /> : <Moon size={15} />}</button>}
              <button type="button" className="round" aria-label="Replay animation" title="Replay" onClick={() => { setRun((r) => r + 1) }}><RotateCcw size={15} /></button>
            </div>
          )}
        </div>
        <aside className="inspector">
          <div className="inspector-head">{block.name}<span className="tag" data-tier="free">MIT</span></div>
          {!block.dir && block.controls.map((c) => (
            <label key={c.key} className="knob-row" style={{ '--p': `${(((props[c.key] ?? c.value) - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties}>
              <span>{c.label}</span><output>{props[c.key] ?? c.value}{c.unit ? ` ${c.unit}` : ''}</output>
              <input type="range" min={c.min} max={c.max} step={c.step} value={props[c.key] ?? c.value} onChange={(e) => setProps((p) => ({ ...p, [c.key]: Number(e.target.value) }))} />
            </label>
          ))}
          {springApplies ? (
            <>
              <div className="knob-row knob-static"><span>Spring</span><FeelPicker id="inspector" /></div>
              {([['Stiffness', 'stiffness', 120, 850, 10], ['Damping', 'damping', 8, 55, 1], ['Mass', 'mass', 0.5, 2.5, 0.1]] as const).map(([label, key, min, max, step]) => {
                const v = Math.min(max, Math.max(min, springConfig[key]))
                return (
                  <label key={key} className="knob-row" style={{ '--p': `${((v - min) / (max - min)) * 100}%` } as React.CSSProperties}>
                    <span>{label}</span><output>{key === 'mass' ? v.toFixed(1) : Math.round(v)}</output>
                    <input type="range" min={min} max={max} step={step} value={key === 'mass' ? +v.toFixed(1) : Math.round(v)} onChange={(e) => setSpring({ [key]: Number(e.target.value) })} />
                  </label>
                )
              })}
              <dl className="spring"><div><dt>k</dt><dd>{Math.round(springConfig.stiffness)}</dd></div><div><dt>c</dt><dd>{Math.round(springConfig.damping)}</dd></div><div><dt>m</dt><dd>{springConfig.mass.toFixed(1)}</dd></div></dl>
              {customSpring && <button type="button" className="tb-link inspector-reset" onClick={() => { setCustomSpring(null) }}>Reset spring</button>}
            </>
          ) : (
            <p className="inspector-note muted">Standalone block: its animation is self-contained, so the shared spring controls do not apply.</p>
          )}
          {changed && <button type="button" className="tb-link inspector-reset" onClick={() => { setProps(defaults(block)); setRun((r) => r + 1) }}>Reset controls</button>}
          <div className="inspector-actions" onPointerEnter={prefetchSrc} onFocus={prefetchSrc}>
            <CopyButton text={copyAgent} label="Copy for agent" className="btn btn-solid full inspector-cta" />
            <CopyButton text={install(block)} label="Copy CLI command" className="btn full" />
          </div>
        </aside>
      </div>

      <div className="panel">
        <motion.p key={block.slug} className="panel-title" aria-hidden="true" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{block.name}</motion.p>
        <p className="panel-desc">{block.desc}</p>
        <div className="meta"><Link to={`/blocks?cat=${encodeURIComponent(block.category)}`} className="tag">{block.category}</Link><span className="tag">React 19</span>{block.origin ? <a className="tag" href="/licenses.txt">MIT</a> : <span className="tag">motion</span>}{(ready || srcError || srcWanted) && <span className="tag">{ready ? `${lineCount} lines` : srcError ? 'Source unavailable' : 'Loading…'}</span>}</div>
        <div className="facts-grid">
          {([['When to use', block.use, CircleCheck, 'ok'], ['When not to use', block.avoid, Ban, 'bad'], ['Motion', block.motion, Waves, ''], ['Accessibility', block.a11y, Accessibility, ''], ['Notes for agents', block.ai, Bot, 'agent']] as const).filter(([, d]) => d).map(([t, d, Icon, tone]) => (
            <article key={t} className="fact" data-tone={tone}><h2><Icon size={14} /> {t}</h2><p>{d}</p></article>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="sheet">
          <div className="sheet-col">
            <h2 className="h3">Installation</h2>
            <Command>{install(block)}</Command>
            <p className="muted">{block.dir ? 'Includes dependencies, styles, and the MIT license notice.' : 'Includes the shared core files. Import blocks.css and wrap your app in FeelProvider.'}</p>
          </div>
          <div className="sheet-col">
            <h2 className="h3">Usage</h2>
            <Code>{block.dir ? `import { ${block.exportName} } from '@/components/tacto/${block.dir}/${block.file}'\n\n${usage}` : `import ${block.file} from '@/components/tacto/${block.file}'\n\n${usage}`}</Code>
          </div>
        </div>
        {block.controls.length > 0 && (
          <>
            <h2 className="h3">Props</h2>
            <div className="doc-table" tabIndex={0} role="region" aria-label="Block props"><table className="props">
              <thead><tr><th>Prop</th><th>Controls</th><th>Type</th><th>Default</th><th>Range</th></tr></thead>
              <tbody>{block.controls.map((c) => <tr key={c.key}><td><code>{c.key}</code></td><td>{c.label}</td><td>number</td><td>{c.value}{c.unit ? ` ${c.unit}` : ''}</td><td>{c.min}–{c.max}</td></tr>)}</tbody>
            </table></div>
          </>
        )}
      </div>

      {related.length > 0 && (
        <>
          <h2 className="related-title">More in {block.category}</h2>
          <Masonry>{related.map((b) => <BlockCard key={b.slug} block={b} />)}</Masonry>
        </>
      )}
    </section>
  )
}
