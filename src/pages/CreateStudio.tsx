import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from 'react'
import { motion } from 'motion/react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Copy, Download, Eye, EyeOff, Plus, Redo2, Trash2, Undo2, Upload, X } from 'lucide-react'
import { blocks, bySlug } from '../blocks'
import { FEELS, FeelOverride } from '../lib/feel'
import { useLabSlugs } from '../lib/lab'
import { loadProjects, newProjectId, parseImportedSpec, saveProjects, useSpecHistory, type Project } from '../lib/projects'
import { play } from '../lib/sound'
import { applySpecPatch, compileIntentToSpec, compileSpecToFiles, createDirectionVariants, validateSpec } from '../platform/compiler.ts'
import type { AppArchetype, SectionKind, SpecSection, TactoSpec } from '../platform/compiler.ts'
import type { DnaSkin } from '../lib/dna'
import BlockPreview from '../ui/BlockPreview'
import Code from '../ui/Code'
import { Command, CopyButton } from '../ui/bits'

const knownSlugs = new Set(blocks.map((b) => b.slug))
const blockMeta = Object.fromEntries(blocks.map((b) => [b.slug, { file: b.file, exportName: b.exportName, dir: b.dir, name: b.name, use: b.use, avoid: b.avoid, a11y: b.a11y, ai: b.ai }]))
const archetypeLabels: Record<AppArchetype, string> = { dashboard: 'Dashboard', 'agent-console': 'Consola IA', landing: 'Portada', storefront: 'Tienda' }
const directionNames: Record<string, string> = { 'alabaster-precision': 'Precisión Alabastro', 'technical-blueprint': 'Plano Técnico', 'obsidian-console': 'Consola Obsidiana' }
const starters: [string, string][] = [['Fintech', 'Panel de tesorería fintech con métricas en vivo'], ['Consola IA', 'Consola de agente de código con revisión de cambios'], ['Tienda', 'Tienda online de zapatos con catálogo y pago']]
const addKinds: [SectionKind, string][] = [['kpi-strip', 'KPIs'], ['workspace-split', 'Espacio dividido'], ['diff-review', 'Revisión diff'], ['component-grid', 'Cuadrícula'], ['control-deck', 'Controles táctiles'], ['settings-panel', 'Ajustes']]
const tabs = [['preview', 'Vista previa'], ['ir', 'IR (TactoSpec)'], ['code', 'Código (5 archivos)'], ['inspect', 'Inspección']] as const
const widths = [['390', '390 px'], ['768', '768 px'], ['full', '100 %']] as const
const skins: DnaSkin[] = ['tacto', 'cobalto', 'bosque', 'chicle', 'lima']
const skinNames: Record<DnaSkin, string> = { tacto: 'Tacto', cobalto: 'Cobalto', bosque: 'Bosque', chicle: 'Chicle', lima: 'Lima' }
const files5 = ['src/App.tsx', 'src/tokens.css', 'tacto.spec.json', 'tacto.dna.json', 'AGENTS.md'] as const
type Tab = (typeof tabs)[number][0]
type Width = (typeof widths)[number][0]

const download = (name: string, text: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
const typing = (e: EventTarget | null) => { const el = e as HTMLElement | null; return !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable) }
const modeColors = (spec: TactoSpec) => (spec.dna.defaultMode === 'oscuro' ? spec.dna.dark : spec.dna.light)

const stageVars = (spec: TactoSpec) => {
  const c = modeColors(spec)
  const g = spec.dna.geometry
  return {
    '--bg': c.bg, '--surface': c.surface, '--panel': c.panel, '--card': c.panel, '--sunken': c.sunken, '--ink': c.ink, '--muted': c.muted, '--line': c.line, '--line-strong': c.lineStrong,
    '--accent': c.accent, '--accent-text': c.accentText, '--accent-ink': c.accentInk, '--ok': c.ok, '--bad': c.bad,
    '--r': `${g.radius}px`, '--r-sm': `${g.radiusSm}px`, '--r-xs': `${Math.max(2, Math.round(g.radiusSm * 0.6))}px`, '--border': `${g.borderWidth}px`,
    '--display': spec.dna.typography.display, '--sans': spec.dna.typography.sans, '--mono': spec.dna.typography.mono,
    '--shadow': spec.dna.defaultMode === 'oscuro' ? '0 1px 0 rgb(0 0 0 / 0.4), 0 12px 30px -16px rgb(0 0 0 / 0.7)' : '0 1px 0 rgb(20 19 17 / 0.04), 0 8px 24px -16px rgb(20 19 17 / 0.16)',
    colorScheme: spec.dna.defaultMode === 'oscuro' ? 'dark' : 'light',
  } as CSSProperties
}

export default function CreateStudio() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [, labActions] = useLabSlugs()
  const [initial] = useState(() => {
    const list = loadProjects()
    const skin = params.get('skin') as DnaSkin | null
    const mode = params.get('mode')
    const validSkin = skin && skins.includes(skin) ? skin : undefined
    const validMode = mode === 'claro' || mode === 'oscuro' ? mode : undefined
    if (validSkin || validMode) list[0] = { ...list[0], spec: applySpecPatch(list[0].spec, { op: 'set-dna', skin: validSkin, defaultMode: validMode }) }
    return { list, id: list[0].id }
  })
  useEffect(() => { if (params.has('skin') || params.has('mode')) setParams({}, { replace: true }) }, [params, setParams])
  const [projects, setProjects] = useState<Project[]>(initial.list)
  const [activeId, setActiveId] = useState(initial.id)
  const hist = useSpecHistory(initial.list[0].spec)
  const { spec } = hist
  const [tab, setTab] = useState<Tab>('preview')
  const [width, setWidth] = useState<Width>('full')
  const [selected, setSelected] = useState<string | null>(null)
  const [prompt, setPrompt] = useState('')
  const [archetype, setArchetype] = useState<AppArchetype | 'auto'>('auto')
  const [directions, setDirections] = useState<ReturnType<typeof createDirectionVariants> | null>(null)
  const [file, setFile] = useState<(typeof files5)[number]>('src/App.tsx')
  const [status, setStatus] = useState('')
  const importRef = useRef<HTMLInputElement>(null)

  const page = spec.pages[0]
  const sections = page.sections
  const selectedId = sections.some((s) => s.id === selected) ? selected : sections[0]?.id ?? null
  const section = sections.find((s) => s.id === selectedId)
  const colors = modeColors(spec)
  const view = useMemo(() => projects.map((p) => (p.id === activeId ? { ...p, spec } : p)), [projects, activeId, spec])
  const validation = useMemo(() => validateSpec(spec, knownSlugs), [spec])
  const files = useMemo(() => compileSpecToFiles(spec, { origin: window.location.origin, blockMeta }), [spec])
  const springConfig = useMemo(() => ({ stiffness: spec.dna.motion.stiffness, damping: spec.dna.motion.damping, mass: spec.dna.motion.mass }), [spec.dna.motion.stiffness, spec.dna.motion.damping, spec.dna.motion.mass])
  const installSlugs = [...new Set(sections.filter((s) => s.visible).flatMap((s) => s.blocks))]
  const install = `npx shadcn@latest add ${installSlugs.map((s) => `${window.location.origin}/r/${s}.json`).join(' ')}`

  useEffect(() => { saveProjects(view) }, [view])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || typing(e.target)) return
      e.preventDefault()
      if (e.shiftKey) hist.redo()
      else hist.undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hist])

  const note = (message: string) => setStatus(message)
  const open = (id: string, list: Project[]) => { setProjects(list); setActiveId(id); hist.reset(list.find((p) => p.id === id)!.spec); setSelected(null); setDirections(null) }
  const add = (next: TactoSpec) => {
    const project = { id: newProjectId(), spec: next }
    open(project.id, [project, ...view].slice(0, 20))
  }
  const clone = (): TactoSpec => structuredClone(spec)
  const setH1 = (value: string) => { const next = clone(); next.pages[0].h1 = value; next.revision = spec.revision + 1; hist.replace(next, 'h1') }
  const compile = (text = prompt) => {
    if (!text.trim()) return
    setDirections(createDirectionVariants(text, undefined, archetype === 'auto' ? undefined : archetype))
    note('3 direcciones compiladas en local, coste $0.000.')
    play('on')
  }
  const addSection = (kind: SectionKind) => { const next = applySpecPatch(spec, { op: 'add-section', kind }); hist.replace(next); setSelected(next.pages[0].sections.at(-1)?.id ?? null); play('pop') }
  const update = (s: SpecSection, patch: Partial<Pick<SpecSection, 'title' | 'subtitle' | 'columns' | 'visible' | 'blocks'>>, key?: string) => hist.apply({ op: 'update-section', sectionId: s.id, ...patch }, key ?? null)
  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const result = parseImportedSpec(await f.text(), knownSlugs)
    if (result.ok) { add(result.spec); note(`Proyecto «${result.spec.name}» importado.`) } else note(result.error)
  }
  const dnaRange = (label: string, key: 'stiffness' | 'damping', min: number, max: number) => {
    const v = Math.min(max, Math.max(min, Math.round(spec.dna.motion[key])))
    return (
      <label className="knob-row" style={{ '--p': `${((v - min) / (max - min)) * 100}%` } as CSSProperties}>
        <span>{label}</span><output>{v}</output>
        <input type="range" min={min} max={max} step={key === 'stiffness' ? 10 : 1} value={v} onChange={(e) => hist.apply({ op: 'set-dna', [key]: Number(e.target.value) }, `dna:${key}`)} />
      </label>
    )
  }
  const code = files[file]

  return (
    <div className="create wrap-wide">
      <h1 className="tb-sr">Tacto Create</h1>
      <div className="create-bar">
        <div className="create-projects">
          <select aria-label="Proyecto activo" value={activeId} onChange={(e) => open(e.target.value, view)}>
            {view.map((p) => <option key={p.id} value={p.id}>{p.spec.name}</option>)}
          </select>
          <button type="button" className="btn btn-sm" onClick={() => add(compileIntentToSpec({ prompt: 'Nueva aplicación', archetype: 'landing', name: `Proyecto ${view.length + 1}` }))}><Plus size={14} aria-hidden /> Nuevo</button>
          <button type="button" className="btn btn-sm" onClick={() => { const next = clone(); next.name = `${spec.name} (copia)`; next.id = `${spec.id}-copia`; next.revision = 1; add(next) }}><Copy size={14} aria-hidden /> Duplicar</button>
          <button type="button" className="btn btn-sm" onClick={() => importRef.current?.click()}><Upload size={14} aria-hidden /> Importar JSON</button>
          <input ref={importRef} type="file" accept="application/json,.json" hidden aria-label="Archivo JSON de TactoSpec" onChange={importFile} />
          <button type="button" className="btn btn-sm" onClick={() => download('tacto.spec.json', JSON.stringify(spec, null, 2))}><Download size={14} aria-hidden /> Exportar JSON</button>
          {view.length > 1 && <button type="button" className="btn btn-sm" onClick={() => { const rest = view.filter((p) => p.id !== activeId); open(rest[0].id, rest); note('Proyecto eliminado.') }}><Trash2 size={14} aria-hidden /> Eliminar</button>}
        </div>
        <div className="seg" role="tablist" aria-label="Vista del estudio">
          {tabs.map(([t, label]) => (
            <button type="button" key={t} role="tab" id={`create-tab-${t}`} aria-selected={tab === t} aria-controls="create-panel" className="seg-item" onClick={() => { setTab(t); play('tick') }}>
              {tab === t && <motion.span layoutId="create-tab-on" className="seg-pill" />}<span>{label}</span>
            </button>
          ))}
        </div>
        <div className="create-actions">
          <button type="button" className="tool" aria-label="Deshacer" disabled={!hist.canUndo} onClick={() => { hist.undo(); play('tick') }}><Undo2 size={16} aria-hidden /></button>
          <button type="button" className="tool" aria-label="Rehacer" disabled={!hist.canRedo} onClick={() => { hist.redo(); play('tick') }}><Redo2 size={16} aria-hidden /></button>
          <div className="seg" role="radiogroup" aria-label="Ancho de la vista previa">
            {widths.map(([w, label]) => (
              <button type="button" key={w} className="seg-item" role="radio" aria-checked={width === w} onClick={() => { setWidth(w); play('tick') }}>
                {width === w && <motion.span layoutId="create-width-on" className="seg-pill" />}<span>{label}</span>
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-sm" onClick={() => { labActions.set(installSlugs); navigate('/lab') }}>Abrir bloques en Lab</button>
          <CopyButton text={files['AGENTS.md']} label="Copiar para agente" className="btn btn-sm btn-solid" />
        </div>
      </div>
      <p className="create-status" role="status">{status}</p>

      <section className="create-intent" aria-label="Intención y direcciones">
        <div className="create-intent-row">
          <input value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') compile() }} placeholder="Describe la aplicación: un panel fintech, una consola de agente, una tienda…" aria-label="Describe la aplicación a compilar" maxLength={600} />
          <select aria-label="Tipo de aplicación" value={archetype} onChange={(e) => setArchetype(e.target.value as AppArchetype | 'auto')}>
            <option value="auto">Automático</option>
            {(Object.keys(archetypeLabels) as AppArchetype[]).map((a) => <option key={a} value={a}>{archetypeLabels[a]}</option>)}
          </select>
          <button type="button" className="btn btn-sm btn-solid" disabled={!prompt.trim()} onClick={() => compile()}>Compilar 3 direcciones ($0)</button>
        </div>
        <div className="create-chips" role="group" aria-label="Ejemplos">
          {starters.map(([label, text]) => <button key={label} type="button" onClick={() => { setPrompt(text); compile(text) }}>{label}</button>)}
        </div>
        {directions && (
          <div className="create-directions" role="group" aria-label="Direcciones de diseño compiladas">
            {directions.map((d) => {
              const c = d.spec.dna.defaultMode === 'oscuro' ? d.spec.dna.dark : d.spec.dna.light
              const active = spec.dna.skin === d.skin && spec.dna.defaultMode === d.spec.dna.defaultMode && spec.name === d.spec.name
              return (
                <button type="button" key={d.id} className="create-direction" aria-pressed={active} onClick={() => { hist.replace(d.spec); setSelected(null); note(`Dirección «${directionNames[d.id] ?? d.label}» aplicada.`); play('pop') }}>
                  <span className="create-swatches" aria-hidden>{[c.bg, c.surface, c.ink, c.accent].map((hex) => <i key={hex} style={{ background: hex }} />)}</span>
                  <strong>{directionNames[d.id] ?? d.label}</strong>
                  <small>{skinNames[d.skin]} · {d.spec.dna.defaultMode} · radio {d.spec.dna.geometry.radius} px · k {d.spec.dna.motion.stiffness} / c {d.spec.dna.motion.damping}</small>
                </button>
              )
            })}
          </div>
        )}
      </section>

      <div className="create-workspace">
        <aside className="create-pane" aria-label="Estructura">
          <h2>Estructura</h2>
          <label className="create-field"><span>Titular principal</span>
            <input value={page.h1} onChange={(e) => setH1(e.target.value)} aria-label="Titular principal de la página" maxLength={140} />
          </label>
          <ol className="create-sections">
            {sections.map((s, i) => (
              <li key={s.id} data-selected={s.id === selectedId}>
                <button type="button" className="create-sec-name" aria-pressed={s.id === selectedId} onClick={() => setSelected(s.id)}><code>{String(i + 1).padStart(2, '0')}</code> {s.title}</button>
                <div className="create-sec-tools">
                  <button type="button" aria-label={`Subir ${s.title}`} disabled={i === 0} onClick={() => hist.apply({ op: 'reorder-section', sectionId: s.id, direction: 'up' })}><ArrowUp size={13} aria-hidden /></button>
                  <button type="button" aria-label={`Bajar ${s.title}`} disabled={i === sections.length - 1} onClick={() => hist.apply({ op: 'reorder-section', sectionId: s.id, direction: 'down' })}><ArrowDown size={13} aria-hidden /></button>
                  <button type="button" aria-pressed={s.visible} aria-label={`Mostrar ${s.title}`} onClick={() => update(s, { visible: !s.visible })}>{s.visible ? <Eye size={13} aria-hidden /> : <EyeOff size={13} aria-hidden />}</button>
                  {sections.length > 1 && <button type="button" aria-label={`Quitar ${s.title}`} onClick={() => hist.apply({ op: 'remove-section', sectionId: s.id })}><X size={13} aria-hidden /></button>}
                </div>
              </li>
            ))}
          </ol>
          <h3>Añadir sección</h3>
          <div className="create-chips" role="group" aria-label="Añadir sección">
            {addKinds.map(([kind, label]) => <button key={kind} type="button" onClick={() => addSection(kind)}>+ {label}</button>)}
          </div>
        </aside>

        <div className="create-center" role="tabpanel" id="create-panel" aria-labelledby={`create-tab-${tab}`}>
          {tab === 'preview' && (
            <div className="create-stage-wrap">
              <div className="create-stage" style={stageVars(spec)} data-width={width} data-mode={spec.dna.defaultMode}>
                <FeelOverride config={springConfig}>
                  <div className="create-app">
                    <div className="create-app-top"><strong>{spec.name}</strong><span className="dna-badge">{archetypeLabels[spec.archetype]}</span><span className="dna-badge">rev.{spec.revision}</span></div>
                    <h2 className="create-app-h1">{page.h1}</h2>
                    {sections.filter((s) => s.visible).map((s) => (
                      <section key={s.id} className="create-sec" data-selected={s.id === selectedId}>
                        <header>
                          <button type="button" className="create-sec-title" onClick={() => setSelected(s.id)}>{s.title}</button>
                          {s.badge && <span className="dna-badge">{s.badge}</span>}
                          {s.subtitle && <p>{s.subtitle}</p>}
                        </header>
                        <div className="create-grid" data-columns={s.columns}>
                          {s.blocks.map((slug) => {
                            const b = bySlug(slug)
                            return b ? <div key={slug} className="create-bay"><BlockPreview block={b}>{(Demo) => <Demo />}</BlockPreview></div> : null
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                </FeelOverride>
              </div>
            </div>
          )}
          {tab === 'ir' && (
            <div className="create-code">
              <div className="bench-file lab-file"><span>tacto.spec.json · schema {spec.schemaVersion} · rev.{spec.revision}</span><CopyButton text={JSON.stringify(spec, null, 2)} label="Copiar" className="btn btn-sm bench-copy" /></div>
              <Code lines max={520}>{JSON.stringify(spec, null, 2)}</Code>
            </div>
          )}
          {tab === 'code' && (
            <div className="create-code">
              <Command>{install}</Command>
              <div className="seg" role="tablist" aria-label="Archivos generados">
                {files5.map((f) => (
                  <button type="button" key={f} role="tab" aria-selected={file === f} className="seg-item" onClick={() => { setFile(f); play('tick') }}>
                    {file === f && <motion.span layoutId="create-file-on" className="seg-pill" />}<span>{f}</span>
                  </button>
                ))}
              </div>
              <div className="bench-file lab-file"><span>{file}</span><CopyButton text={code} label="Copiar" className="btn btn-sm bench-copy" /></div>
              <Code lines max={520}>{code}</Code>
            </div>
          )}
          {tab === 'inspect' && (
            <div className="create-inspect">
              <p className="dna-verdict" data-valid={validation.valid} aria-live="polite">
                {validation.summary.errors === 0 && validation.summary.warnings === 0 ? `✓ ${validation.summary.passed} controles OK` : `${validation.summary.errors} errores · ${validation.summary.warnings} avisos · ${validation.summary.passed} controles OK`}
              </p>
              <table className="dna-contrast">
                <caption>Contraste en tema {spec.dna.defaultMode}</caption>
                <thead><tr><th scope="col">Par</th><th scope="col">Razón</th><th scope="col">Estado</th></tr></thead>
                <tbody>
                  {validation.dnaValidation.contrast.filter((c) => c.mode === spec.dna.defaultMode).map((c) => (
                    <tr key={c.pair}><td><code>{c.pair}</code></td><td>{c.ratio.toFixed(2)}:1</td><td><span className="dna-badge" data-pass={c.pass}>{c.pass ? 'Cumple' : `Falla (${c.required}:1)`}</span></td></tr>
                  ))}
                </tbody>
              </table>
              {[...validation.issues, ...validation.dnaValidation.issues].length > 0 && (
                <ul className="dna-issues">
                  {[...validation.issues, ...validation.dnaValidation.issues].map((i, n) => <li key={`${i.code}-${n}`} data-severity={i.severity}><b>{i.severity === 'error' ? 'Error' : 'Aviso'}:</b> {i.message}<br /><span>Arreglo: {i.fix}</span></li>)}
                </ul>
              )}
              <article className="spec-panel">
                <h3>Estado del motor de Tacto</h3>
                <p>Las ediciones y la compilación se ejecutan en tu navegador, de forma determinista y con un coste de $0.000. El refinado gestionado con un modelo de lenguaje (<code>/api/engine</code>, acción <code>generate</code>) sigue inactivo mientras el servidor no tenga configurada <code>TACTO_AI_API_KEY</code>; hasta entonces no se genera ningún contenido simulado.</p>
              </article>
            </div>
          )}
        </div>

        <aside className="create-pane" aria-label="Inspector">
          <h2>Inspector · $0</h2>
          {section ? (
            <div className="create-inspector">
              <h3>Sección seleccionada</h3>
              <label className="create-field"><span>Título</span><input value={section.title} onChange={(e) => update(section, { title: e.target.value }, `title:${section.id}`)} aria-label="Título de la sección" maxLength={80} /></label>
              <label className="create-field"><span>Subtítulo</span><input value={section.subtitle} onChange={(e) => update(section, { subtitle: e.target.value }, `subtitle:${section.id}`)} aria-label="Subtítulo de la sección" maxLength={160} /></label>
              <div className="seg" role="radiogroup" aria-label="Columnas de la sección">
                {([1, 2, 3] as const).map((n) => (
                  <button type="button" key={n} className="seg-item" role="radio" aria-checked={section.columns === n} onClick={() => update(section, { columns: n })}>
                    {section.columns === n && <motion.span layoutId="create-cols-on" className="seg-pill" />}<span>{n} col.</span>
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-sm" aria-pressed={section.visible} onClick={() => update(section, { visible: !section.visible })}>{section.visible ? 'Visible' : 'Oculta'}</button>
              <h3>Bloques</h3>
              <ul className="create-blocks">
                {section.blocks.map((slug, i) => <li key={`${slug}-${i}`}><span>{bySlug(slug)?.name ?? slug}</span><button type="button" aria-label={`Quitar ${bySlug(slug)?.name ?? slug}`} onClick={() => update(section, { blocks: section.blocks.filter((_, n) => n !== i) })}><X size={13} aria-hidden /></button></li>)}
              </ul>
              <select aria-label="Añadir bloque a la sección" value="" onChange={(e) => { if (e.target.value) { update(section, { blocks: [...section.blocks, e.target.value] }); play('pop') } }}>
                <option value="">+ Añadir bloque…</option>
                <optgroup label="Insignia">{blocks.filter((b) => b.flagship).map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</optgroup>
                <optgroup label={`Todos (${blocks.length})`}>{blocks.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</optgroup>
              </select>
            </div>
          ) : <p className="muted">Añade una sección para editarla.</p>}

          <div className="create-inspector">
            <h3>ADN del proyecto</h3>
            <div className="dna-presets" role="group" aria-label="Piel del proyecto">
              {skins.map((s) => <button key={s} type="button" aria-pressed={spec.dna.skin === s} onClick={() => { hist.apply({ op: 'set-dna', skin: s }); play('tick') }}>{skinNames[s]}</button>)}
            </div>
            <div className="seg" role="radiogroup" aria-label="Modo del proyecto">
              {(['claro', 'oscuro'] as const).map((m) => (
                <button type="button" key={m} className="seg-item" role="radio" aria-checked={spec.dna.defaultMode === m} onClick={() => hist.apply({ op: 'set-dna', defaultMode: m })}>
                  {spec.dna.defaultMode === m && <motion.span layoutId="create-mode-on" className="seg-pill" />}<span>{m === 'claro' ? 'Claro' : 'Oscuro'}</span>
                </button>
              ))}
            </div>
            <label className="dna-color"><span>Acento</span>
              <input type="color" value={colors.accent} onChange={(e) => hist.apply({ op: 'set-dna', accent: e.target.value }, 'dna:accent')} aria-label="Color de acento" />
              <code>{colors.accent}</code>
            </label>
            <label className="knob-row" style={{ '--p': `${((spec.dna.geometry.radius - 4) / 20) * 100}%` } as CSSProperties}>
              <span>Radio</span><output>{spec.dna.geometry.radius} px</output>
              <input type="range" min={4} max={24} step={1} value={Math.min(24, Math.max(4, spec.dna.geometry.radius))} onChange={(e) => hist.apply({ op: 'set-dna', radius: Number(e.target.value) }, 'dna:radius')} />
            </label>
            {dnaRange('Rigidez', 'stiffness', 80, 900)}
            {dnaRange('Amortiguación', 'damping', 6, 60)}
            <p className="dna-readout">Resorte <b>{spec.dna.motion.preset === 'personalizado' ? 'personalizado' : FEELS[spec.dna.motion.preset as keyof typeof FEELS]?.label ?? spec.dna.motion.preset}</b></p>
          </div>
        </aside>
      </div>
    </div>
  )
}
