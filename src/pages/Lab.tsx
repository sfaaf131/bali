import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Maximize2, Moon, Plus, RotateCcw, Share2, Sun, Volume2, VolumeX, X } from 'lucide-react'
import { blocks, bySlug, defaults, type Block } from '../blocks'
import { useFeel, FEELS } from '../lib/feel'
import { useLabSlugs } from '../lib/lab'
import { play } from '../lib/sound'
import BlockPreview from '../ui/BlockPreview'
import Code from '../ui/Code'
import { CopyButton, FeelPicker, SkinPicker } from '../ui/bits'
import { SpringCurve } from '../ui/widgets'

const MAX = 12
const kits: [string, string[]][] = [
  ['Kit Agentes', ['morph-pill', 'prompt-box', 'tool-approval', 'split-diff-scrubber']],
  ['Kit Táctil', ['tactile-dial', 'radial-menu', 'inertia-deck', 'elastic-slider']],
  ['Kit Datos', ['bar-chart', 'line-chart', 'donut-chart', 'kpi-card']],
]
const surfaces = [['grid', 'Cuadrícula'], ['light', 'Claro'], ['dark', 'Oscuro']] as const
const widths = [['390', '390 px'], ['768', '768 px'], ['full', '100 %']] as const
const columnsOptions = [['1', '1'], ['2', '2'], ['3', '3']] as const
const tokenNames = ['--bg', '--surface', '--panel', '--sunken', '--card', '--ink', '--muted', '--line', '--line-strong', '--accent', '--accent-text', '--accent-ink', '--ok', '--bad', '--r', '--r-sm', '--r-xs', '--shadow']
const exportTabs = [['install', 'Instalación'], ['jsx', 'JSX'], ['tokens', 'Tokens CSS'], ['agent', 'Contexto agente']] as const

type Surface = (typeof surfaces)[number][0]
type Width = (typeof widths)[number][0]
type Tab = (typeof exportTabs)[number][0]

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const origin = () => window.location.origin
const number = (v: string | null) => (v === null || v.trim() === '' ? NaN : Number(v))

function Segmented<T extends string>({ label, id, value, options, onChange }: { label: string; id: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button type="button" key={v} className="seg-item" role="radio" aria-checked={value === v} onClick={() => { onChange(v); play('tick') }}>
          {value === v && <motion.span layoutId={`${id}-on`} className="seg-pill" />}<span>{text}</span>
        </button>
      ))}
    </div>
  )
}

function jsxFor(active: Block[], cols: number, wide: Record<string, boolean>, spring: { stiffness: number; damping: number; mass: number }, custom: boolean) {
  const own = active.filter((b) => !b.dir)
  const tag = (b: Block) => (b.dir ? b.exportName! : b.file)
  const props = (b: Block) => (b.dir ? '' : b.controls.map((c) => ` ${c.key}={${c.value}}`).join(''))
  const imports = [
    own.length ? "import { FeelProvider } from '@/lib/feel'\nimport '@/blocks/blocks.css'" : '',
    ...active.map((b) => (b.dir ? `import { ${b.exportName} } from '@/vendor/bencho/${b.dir}/${b.file}'` : `import ${b.file} from '@/blocks/${b.file}'`)),
  ].filter(Boolean).join('\n')
  const grid = `<div style={{ display: 'grid', gridTemplateColumns: 'repeat(${cols}, minmax(0, 1fr))', gap: 16 }}>\n${active.map((b) => `      <div${cols > 1 && wide[b.slug] ? " style={{ gridColumn: 'span 2' }}" : ''}>\n        <${tag(b)}${props(b)} />\n      </div>`).join('\n')}\n    </div>`
  const body = own.length ? `<FeelProvider>\n    ${grid}\n    </FeelProvider>` : grid
  const note = `// Resorte ${custom ? 'personalizado' : 'activo'}: { stiffness: ${Math.round(spring.stiffness)}, damping: ${Math.round(spring.damping)}, mass: ${+spring.mass.toFixed(1)} }${own.length ? '\n// Aplícalo con useFeel().setCustomSpring({ ... }) dentro del <FeelProvider>.' : ''}\n`
  return `${imports}\n\n${note}export default function TactoComposition() {\n  return (\n    ${body}\n  )\n}\n`
}

export default function Lab() {
  const [params] = useSearchParams()
  const [slugs, lab] = useLabSlugs()
  const { theme, toggleTheme, skin, feel, muted, toggleMuted, springConfig, customSpring, setCustomSpring } = useFeel()
  const [cols, setCols] = useState<'1' | '2' | '3'>(() => (['1', '2', '3'].includes(params.get('cols') ?? '') ? (params.get('cols') as '1' | '2' | '3') : '2'))
  const [surface, setSurface] = useState<Surface>(() => (['grid', 'light', 'dark'].includes(params.get('surface') ?? '') ? (params.get('surface') as Surface) : 'light'))
  const [width, setWidth] = useState<Width>('full')
  const [wide, setWide] = useState<Record<string, boolean>>({})
  const [runs, setRuns] = useState<Record<string, number>>({})
  const [picking, setPicking] = useState(false)
  const [query, setQuery] = useState('')
  const [pickOrigin, setPickOrigin] = useState<'todos' | 'tacto' | 'bencho'>('todos')
  const [tab, setTab] = useState<Tab>('install')
  const [copied, setCopied] = useState(false)
  const [deps, setDeps] = useState<Record<string, string[]>>({})
  const [tokens, setTokens] = useState<Record<string, string>>({})
  const applied = useRef(false)
  const pickerButton = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const exportRef = useRef<HTMLElement>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (applied.current) return
    applied.current = true
    const list = params.get('blocks')
    if (list) {
      const valid = [...new Set(list.split(',').filter((s) => bySlug(s)))].slice(0, MAX)
      if (valid.length) lab.set(valid)
    }
    const [stiffness, damping, mass] = [number(params.get('k')), number(params.get('c')), number(params.get('m'))]
    if ([stiffness, damping, mass].every(Number.isFinite)) setCustomSpring({ stiffness, damping, mass })
  }, [params, lab, setCustomSpring])
  useEffect(() => {
    let live = true
    fetch('/r/catalog.json').then((r) => r.json()).then((json: { items: { slug: string; dependencies?: string[] }[] }) => {
      if (live) setDeps(Object.fromEntries(json.items.map((i) => [i.slug, i.dependencies ?? []])))
    }).catch(() => {})
    return () => { live = false }
  }, [])
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const style = getComputedStyle(document.documentElement)
      setTokens(Object.fromEntries(tokenNames.map((n) => [n, style.getPropertyValue(n).trim()])))
    })
    return () => cancelAnimationFrame(id)
  }, [theme, skin])
  useEffect(() => { if (picking) search.current?.focus() }, [picking])
  useEffect(() => () => clearTimeout(copyTimer.current), [])

  const active = slugs.map((s) => bySlug(s)).filter((b): b is Block => !!b)
  const columns = Number(cols)
  const ownCount = active.filter((b) => !b.dir).length
  const packages = [...new Set(active.flatMap((b) => deps[b.slug] ?? (b.dir ? ['motion'] : ['motion', 'lucide-react'])))].sort()
  const install = active.length ? `npx shadcn@latest add ${active.map((b) => `${origin()}/r/${b.slug}.json`).join(' ')}` : '# Añade bloques al lienzo para generar el comando.'
  const springNote = `{ stiffness: ${Math.round(springConfig.stiffness)}, damping: ${Math.round(springConfig.damping)}, mass: ${+springConfig.mass.toFixed(1)} }`
  const tokenCss = `/* Tacto · piel ${skin} · tema ${theme} */\n:root {\n${tokenNames.filter((n) => tokens[n]).map((n) => `  ${n}: ${tokens[n]};`).join('\n')}\n}\n\n/* Resorte: ${springNote} */\n`
  const agent = [
    '# Composición de Tacto Lab', '',
    `Piel: ${skin} · Tema: ${theme} · Disposición: ${columns} columna${columns > 1 ? 's' : ''} · Resorte ${customSpring ? 'personalizado' : `"${FEELS[feel].label}"`}: ${springNote}`, '',
    'Instalación:', '```bash', install, '```', '',
    `Bloques (${active.length}):`,
    ...active.flatMap((b, i) => [
      `${i + 1}. ${b.name} (${b.slug}) · ${b.origin ?? 'Tacto'} · MIT`,
      `   - Qué es: ${b.desc}`,
      ...([['Cuándo usarlo', b.use], ['Cuándo no', b.avoid], ['Accesibilidad', b.a11y], ['Notas para el agente', b.ai]] as const).filter(([, v]) => v).map(([k, v]) => `   - ${k}: ${v}`),
    ]), '',
    'Reglas: usa useFeel().spring para el movimiento, un sonido por interacción con play(nombre), variables CSS en lugar de colores fijos y respeta prefers-reduced-motion.',
  ].join('\n')
  const exportText = { install, jsx: jsxFor(active, columns, wide, springConfig, !!customSpring), tokens: tokenCss, agent }[tab]
  const exportName = { install: 'Terminal', jsx: 'TactoComposition.tsx', tokens: 'tacto-tokens.css', agent: 'contexto-agente.md' }[tab]

  const results = blocks.filter((b) => (pickOrigin === 'todos' || (pickOrigin === 'bencho') === !!b.origin) && fold(`${b.name} ${b.desc} ${b.slug} ${b.category} ${b.origin ?? 'tacto'}`).includes(fold(query.trim())))
  const move = (i: number, d: number) => {
    const next = [...slugs]
    const j = i + d
    if (j < 0 || j >= next.length) return
    ;[next[i], next[j]] = [next[j], next[i]]
    lab.set(next)
    play('tick')
  }
  const toggle = (b: Block) => {
    if (!slugs.includes(b.slug) && slugs.length >= MAX) return
    lab.toggle(b.slug)
    play(slugs.includes(b.slug) ? 'off' : 'pop')
  }
  const loadKit = (list: string[]) => { lab.set(list); setRuns({}); play('on') }
  const closePicker = () => { setPicking(false); pickerButton.current?.focus() }
  const share = async () => {
    const url = `${origin()}/lab?blocks=${slugs.join(',')}&cols=${cols}&surface=${surface}${customSpring ? `&k=${Math.round(springConfig.stiffness)}&c=${Math.round(springConfig.damping)}&m=${springConfig.mass.toFixed(1)}` : ''}`
    try { await navigator.clipboard.writeText(url); setCopied(true); play('pop') } catch { setCopied(false) }
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(false), 1800)
  }
  const setSpring = (patch: Partial<typeof springConfig>) => setCustomSpring({ ...springConfig, ...patch })
  const clampTo = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

  return (
    <div className="lab wrap-wide">
      <header className="lab-head">
        <div>
          <span className="section-index">TACTO LAB · BANCO DE COMPOSICIÓN</span>
          <h1>Combina, afina y exporta</h1>
          <p>Coloca bloques reales, ajusta la física y el tema en vivo, y lleva la composición a tu proyecto o a tu agente.</p>
        </div>
        <div className="lab-kits" role="group" aria-label="Kits rápidos">
          {kits.map(([name, list]) => <button key={name} type="button" className="btn btn-sm" onClick={() => loadKit(list)}>{name}</button>)}
        </div>
      </header>

      <div className="lab-toolbar" role="toolbar" aria-label="Herramientas del lienzo">
        <button ref={pickerButton} type="button" className="btn btn-sm btn-solid" aria-expanded={picking} aria-controls="lab-picker" onClick={() => { setPicking(!picking); play('tick') }}><Plus size={14} aria-hidden /> Añadir bloque</button>
        <Segmented label="Columnas" id="lab-cols" value={cols} options={columnsOptions} onChange={setCols} />
        <Segmented label="Superficie" id="lab-surface" value={surface} options={surfaces} onChange={setSurface} />
        <Segmented label="Ancho del lienzo" id="lab-width" value={width} options={widths} onChange={setWidth} />
        <div className="lab-toolbar-end">
          <button type="button" className="btn btn-sm" onClick={share}><Share2 size={14} aria-hidden /> {copied ? 'Enlace copiado' : 'Compartir URL'}</button>
          <button type="button" className="btn btn-sm" onClick={() => { exportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); play('tick') }}>Exportar</button>
        </div>
      </div>

      {picking && (
        <div id="lab-picker" className="lab-picker" role="dialog" aria-label="Añadir bloque" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); closePicker() } }}>
          <div className="lab-picker-bar">
            <input ref={search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar entre los 121 bloques…" aria-label="Buscar bloque para añadir" />
            <Segmented label="Origen" id="lab-origin" value={pickOrigin} options={[['todos', 'Todos'], ['tacto', 'Tacto'], ['bencho', 'Bencho']] as const} onChange={setPickOrigin} />
            <button type="button" className="tool" aria-label="Cerrar selector" onClick={closePicker}><X size={16} aria-hidden /></button>
          </div>
          <p className="lab-picker-note" aria-live="polite">{results.length} bloques{slugs.length >= MAX ? ` · límite de ${MAX} alcanzado` : ` · ${slugs.length} de ${MAX} en el lienzo`}</p>
          <ul className="lab-picker-list">
            {results.map((b) => {
              const on = slugs.includes(b.slug)
              return (
                <li key={b.slug}>
                  <span className="lab-pick-name">{b.name}</span>
                  <span className="tag">{b.category}</span>
                  <span className="card-origin" data-origin={b.origin ? 'bencho' : 'tacto'}>{b.origin ?? 'Tacto'}</span>
                  <button type="button" className="card-lab" aria-pressed={on} disabled={!on && slugs.length >= MAX} aria-label={on ? `Quitar ${b.name} del lienzo` : `Añadir ${b.name} al lienzo`} onClick={() => toggle(b)}>
                    {on ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}<span>{on ? 'En Lab' : 'Añadir'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="lab-workspace">
        <div className="lab-canvas-wrap">
          <div className={`lab-canvas${surface === 'dark' ? ' dark-scope dark' : ''}`} data-surface={surface} data-width={width} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {active.length === 0 && (
              <div className="lab-empty">
                <p>El lienzo está vacío.</p>
                <div>
                  <button type="button" className="btn btn-sm btn-solid" onClick={() => { setPicking(true); play('tick') }}>Añadir bloque</button>
                  <button type="button" className="btn btn-sm" onClick={() => loadKit(kits[1][1])}>Cargar Kit Táctil</button>
                </div>
              </div>
            )}
            {active.map((b, i) => (
              <section key={b.slug} className="lab-slot" data-wide={columns > 1 && !!wide[b.slug]} aria-label={b.name}>
                <header>
                  <span className="card-index">{String(i + 1).padStart(2, '0')}</span>
                  <Link to={`/b/${b.slug}`} className="lab-slot-name">{b.name}</Link>
                  <div className="lab-slot-tools">
                    <button type="button" aria-label={`Repetir ${b.name}`} onClick={() => { setRuns((r) => ({ ...r, [b.slug]: (r[b.slug] ?? 0) + 1 })); play('tick') }}><RotateCcw size={13} aria-hidden /></button>
                    {columns > 1 && <button type="button" aria-pressed={!!wide[b.slug]} aria-label={`Ocupar dos columnas: ${b.name}`} onClick={() => { setWide((w) => ({ ...w, [b.slug]: !w[b.slug] })); play('tick') }}><Maximize2 size={13} aria-hidden /></button>}
                    <button type="button" aria-label={`Mover ${b.name} a la izquierda`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowLeft size={13} aria-hidden /></button>
                    <button type="button" aria-label={`Mover ${b.name} a la derecha`} disabled={i === active.length - 1} onClick={() => move(i, 1)}><ArrowRight size={13} aria-hidden /></button>
                    <button type="button" aria-label={`Quitar ${b.name}`} onClick={() => { lab.remove(b.slug); play('off') }}><X size={13} aria-hidden /></button>
                  </div>
                </header>
                <div className="lab-slot-stage">
                  <BlockPreview block={b}>{(Demo) => <Demo key={runs[b.slug] ?? 0} {...defaults(b)} />}</BlockPreview>
                </div>
              </section>
            ))}
          </div>
        </div>

        <aside className="lab-console" aria-label="Consola de física y tokens">
          <section>
            <h2>Física global en vivo</h2>
            <FeelPicker id="lab" />
            {([['Rigidez', 'stiffness', 80, 900, 10], ['Amortiguación', 'damping', 6, 60, 1], ['Masa', 'mass', 0.4, 3, 0.1]] as const).map(([label, key, min, max, step]) => {
              const v = clampTo(springConfig[key], min, max)
              return (
                <label key={key} className="knob-row" style={{ '--p': `${((v - min) / (max - min)) * 100}%` } as React.CSSProperties}>
                  <span>{label}</span><output>{key === 'mass' ? v.toFixed(1) : Math.round(v)}</output>
                  <input type="range" min={min} max={max} step={step} value={key === 'mass' ? +v.toFixed(1) : Math.round(v)} onChange={(e) => setSpring({ [key]: Number(e.target.value) })} />
                </label>
              )
            })}
            <SpringCurve />
            {customSpring && <button type="button" className="tb-link" onClick={() => { setCustomSpring(null); play('off') }}>Restablecer resorte</button>}
          </section>
          <section>
            <h2>Tema y piel</h2>
            <div className="lab-theme">
              <button type="button" className="btn btn-sm" onClick={() => { toggleTheme(); play('tick') }}>{theme === 'claro' ? <Moon size={14} aria-hidden /> : <Sun size={14} aria-hidden />} {theme === 'claro' ? 'Tema oscuro' : 'Tema claro'}</button>
              <button type="button" className="btn btn-sm" aria-pressed={muted} onClick={toggleMuted}>{muted ? <VolumeX size={14} aria-hidden /> : <Volume2 size={14} aria-hidden />} {muted ? 'Activar sonidos' : 'Silenciar'}</button>
            </div>
            <SkinPicker labels id="lab" />
          </section>
          <section>
            <h2>Resumen de composición</h2>
            <p className="lab-summary">{active.length} bloque{active.length === 1 ? '' : 's'}: {ownCount} de Tacto y {active.length - ownCount} de Bencho (MIT).</p>
            <p className="lab-summary-label">Paquetes necesarios</p>
            <ul className="spec-links">{packages.length ? packages.map((p) => <li key={p}><code>{p}</code></li>) : <li><code>ninguno</code></li>}</ul>
          </section>
        </aside>
      </div>

      <section ref={exportRef} className="lab-export" aria-labelledby="lab-export-title">
        <header>
          <h2 id="lab-export-title">Exportar composición</h2>
          <div className="seg" role="tablist" aria-label="Formato de exportación">
            {exportTabs.map(([t, label]) => (
              <button type="button" key={t} role="tab" id={`lab-tab-${t}`} aria-selected={tab === t} aria-controls="lab-export-panel" className="seg-item" onClick={() => { setTab(t); play('tick') }}>
                {tab === t && <motion.span layoutId="lab-export-on" className="seg-pill" />}<span>{label}</span>
              </button>
            ))}
          </div>
        </header>
        <div id="lab-export-panel" role="tabpanel" aria-labelledby={`lab-tab-${tab}`}>
          <div className="bench-file lab-file"><span>{exportName}</span><CopyButton text={exportText} label="Copiar" className="btn btn-sm bench-copy" /></div>
          <Code lines max={420}>{exportText}</Code>
        </div>
      </section>
    </div>
  )
}
