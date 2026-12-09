import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Download, RotateCcw } from 'lucide-react'
import { bySlug, defaults } from '../blocks'
import { DNA_PRESETS, LAYOUT_RECIPES, analyzeSpring, parseDnaOverride, toAgentContext, toCssTokens, toDtcgJson, toTailwindTheme, validateDna, type DnaColors, type DnaConfig, type DnaSkin } from '../lib/dna'
import { FEELS, FeelOverride, useFeel, type FeelName } from '../lib/feel'
import { play } from '../lib/sound'
import BlockPreview from '../ui/BlockPreview'
import Code from '../ui/Code'
import { CopyButton } from '../ui/bits'

const skins = Object.keys(DNA_PRESETS) as DnaSkin[]
const recipeLabels: Record<string, string> = { 'instrument-hero': 'Portada con instrumento', 'workbench-split': 'Banco dividido', 'specimen-catalog': 'Catálogo de especímenes', 'agent-console': 'Consola de agente', 'telemetry-dashboard': 'Panel de telemetría' }
const colorFields: [keyof DnaColors, string][] = [['accent', 'Acento'], ['accentText', 'Texto de acento'], ['muted', 'Texto secundario'], ['bg', 'Fondo']]
const shownPairs = ['ink/bg', 'muted/bg', 'muted/sunken', 'accentText/bg', 'ok/surface', 'bad/surface']
const tabs = [['json', 'tacto.dna.json'], ['css', 'tokens.css'], ['tailwind', 'tailwind.css'], ['agents', 'AGENTS.md'], ['mcp', 'MCP Connect']] as const
const tools = [
  ['search_components', 'Busca entre los 134 bloques por texto, categoría u origen.'],
  ['get_component', 'Ficha completa de un bloque, con su código y comando de instalación.'],
  ['get_design_system', 'Identidad de una piel en DTCG, CSS, Tailwind o resumen.'],
  ['get_layout_recipe', 'Recetas de disposición con rejilla, reglas y antipatrones.'],
  ['inspect_design_consistency', 'Contraste WCAG, resorte y geometría de una identidad.'],
  ['export_design_context', 'Resumen en Markdown para un agente con los bloques elegidos.'],
  ['compile_design_spec', 'Compila una intención en una TactoSpec v1 validada, con archivos opcionales.'],
  ['validate_design_spec', 'Valida una TactoSpec: estructura, bloques reales, contraste y resorte.'],
  ['audit_existing_css', 'Auditoría estática de CSS y TSX existentes con Tacto Upgrade.'],
]
type Mode = 'claro' | 'oscuro'
type Tab = (typeof tabs)[number][0]
type Edit = { name: string; light: Partial<DnaColors>; dark: Partial<DnaColors>; radius: number; borderWidth: number; preset: DnaConfig['motion']['preset']; stiffness: number; damping: number; mass: number }

const fresh = (skin: DnaSkin): Edit => {
  const p = DNA_PRESETS[skin]
  return { name: p.name, light: {}, dark: {}, radius: p.geometry.radius, borderWidth: p.geometry.borderWidth, preset: p.motion.preset, stiffness: p.motion.stiffness, damping: p.motion.damping, mass: p.motion.mass }
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export default function DnaStudio() {
  const feel = useFeel()
  const navigate = useNavigate()
  const [skin, setSkin] = useState<DnaSkin>('tacto')
  const [edit, setEdit] = useState<Edit>(() => fresh('tacto'))
  const [mode, setMode] = useState<Mode>(DNA_PRESETS.tacto.defaultMode)
  const [recipeId, setRecipeId] = useState(LAYOUT_RECIPES[0].id)
  const [tab, setTab] = useState<Tab>(() => (window.location.hash === '#mcp' ? 'mcp' : 'json'))
  const [applied, setApplied] = useState('')

  const dna = useMemo(() => parseDnaOverride({
    base: skin, name: edit.name, light: edit.light, dark: edit.dark,
    geometry: { radius: edit.radius, radiusSm: Math.max(4, Math.round(edit.radius * 0.57)), borderWidth: edit.borderWidth },
    motion: { preset: edit.preset, stiffness: edit.stiffness, damping: edit.damping, mass: edit.mass },
  }), [skin, edit])
  const validation = useMemo(() => validateDna(dna), [dna])
  const spring = useMemo(() => analyzeSpring(dna.motion.stiffness, dna.motion.damping, dna.motion.mass), [dna.motion.stiffness, dna.motion.damping, dna.motion.mass])
  const springConfig = useMemo(() => ({ stiffness: dna.motion.stiffness, damping: dna.motion.damping, mass: dna.motion.mass }), [dna.motion.stiffness, dna.motion.damping, dna.motion.mass])
  const recipe = LAYOUT_RECIPES.find((r) => r.id === recipeId) ?? LAYOUT_RECIPES[0]
  const recipeBlocks = useMemo(() => recipe.recommendedBlocks.map((s) => bySlug(s)).filter((b) => !!b), [recipe])
  const colors = mode === 'oscuro' ? dna.dark : dna.light
  const contrast = validation.contrast.filter((c) => c.mode === mode && shownPairs.includes(c.pair))
  const g = dna.geometry

  const stageStyle = {
    '--bg': colors.bg, '--surface': colors.surface, '--panel': colors.panel, '--card': colors.panel, '--sunken': colors.sunken, '--ink': colors.ink, '--muted': colors.muted,
    '--line': colors.line, '--line-strong': colors.lineStrong, '--accent': colors.accent, '--accent-text': colors.accentText, '--accent-ink': colors.accentInk, '--ok': colors.ok, '--bad': colors.bad,
    '--r': `${g.radius}px`, '--r-sm': `${g.radiusSm}px`, '--r-xs': `${Math.max(2, Math.round(g.radiusSm * 0.6))}px`, '--border': `${g.borderWidth}px`,
    '--display': dna.typography.display, '--sans': dna.typography.sans, '--mono': dna.typography.mono,
    '--shadow': mode === 'oscuro' ? '0 1px 0 rgb(0 0 0 / 0.4), 0 12px 30px -16px rgb(0 0 0 / 0.7)' : '0 1px 0 rgb(20 19 17 / 0.04), 0 8px 24px -16px rgb(20 19 17 / 0.16)',
    colorScheme: mode === 'oscuro' ? 'dark' : 'light',
  } as CSSProperties

  const outputs = useMemo(() => ({
    json: JSON.stringify(toDtcgJson(dna), null, 2),
    css: toCssTokens(dna),
    tailwind: toTailwindTheme(dna),
    agents: toAgentContext(dna, { origin: window.location.origin, recipeId, blocks: recipeBlocks.map((b) => ({ slug: b.slug, name: b.name, use: b.use, avoid: b.avoid, a11y: b.a11y, ai: b.ai })) }),
  }), [dna, recipeId, recipeBlocks])

  useEffect(() => {
    if (window.location.hash !== '#mcp') return
    const id = requestAnimationFrame(() => document.getElementById('mcp')?.scrollIntoView({ behavior: 'smooth' }))
    return () => cancelAnimationFrame(id)
  }, [])
  const choose = (next: DnaSkin) => { setSkin(next); setEdit(fresh(next)); setMode(DNA_PRESETS[next].defaultMode); setApplied(''); play('tick') }
  const set = (patch: Partial<Edit>) => setEdit((e) => ({ ...e, ...patch }))
  const setColor = (key: keyof DnaColors, value: string) => setEdit((e) => ({ ...e, [mode === 'oscuro' ? 'dark' : 'light']: { ...e[mode === 'oscuro' ? 'dark' : 'light'], [key]: value } }))
  const tune = (patch: Partial<Pick<Edit, 'stiffness' | 'damping' | 'mass'>>) => set({ ...patch, preset: 'personalizado' })
  const applyPreset = (f: FeelName) => { set({ preset: f, stiffness: FEELS[f].stiffness, damping: FEELS[f].damping, mass: FEELS[f].mass }); play('tick') }
  const apply = () => {
    feel.setSkin(dna.skin)
    if (feel.theme !== mode) feel.toggleTheme()
    if (dna.motion.preset === 'personalizado') feel.setCustomSpring(springConfig)
    else feel.setFeel(dna.motion.preset)
    setApplied(`Aplicado a Tacto: piel ${dna.skin}, tema ${mode}, resorte ${dna.motion.preset}.`)
    play('on')
  }
  const knob = (label: string, key: 'stiffness' | 'damping' | 'mass', min: number, max: number, step: number) => {
    const v = Math.min(max, Math.max(min, edit[key]))
    return (
      <label key={key} className="knob-row" style={{ '--p': `${((v - min) / (max - min)) * 100}%` } as CSSProperties}>
        <span>{label}</span><output>{key === 'mass' ? v.toFixed(1) : Math.round(v)}</output>
        <input type="range" min={min} max={max} step={step} value={key === 'mass' ? +v.toFixed(1) : Math.round(v)} onChange={(e) => tune({ [key]: Number(e.target.value) })} />
      </label>
    )
  }
  const origin = window.location.origin
  const mcpRemote = JSON.stringify({ mcpServers: { tacto: { url: `${origin}/api/mcp` } } }, null, 2)
  const mcpLocal = JSON.stringify({ mcpServers: { tacto: { command: 'node', args: ['scripts/mcp-server.mjs'] } } }, null, 2)
  const vision = `npm run vision -- --url ${origin}/ --out .tacto-mission/vision`
  const text = tab === 'mcp' ? '' : outputs[tab]
  const fileName = { json: 'tacto.dna.json', css: 'tokens.css', tailwind: 'tailwind.css', agents: 'AGENTS.md', mcp: '' }[tab]

  return (
    <div className="dna wrap-wide">
      <header className="dna-head">
        <span className="section-index">TACTO DNA · W3C DTCG 2025.10 · MCP CONNECT</span>
        <h1>Identidad de diseño portable para cualquier IA</h1>
        <p>Configura tokens, física de resortes y receta de disposición, valida contraste WCAG 2.2 AA en tiempo real y exporta a W3C DTCG, Tailwind v4, AGENTS.md o conéctalo por MCP.</p>
        <div className="dna-bar">
          <div className="dna-presets" role="group" aria-label="Presets de identidad">
            {skins.map((s) => <button key={s} type="button" aria-pressed={skin === s} onClick={() => choose(s)}>{DNA_PRESETS[s].name}</button>)}
          </div>
          <button type="button" className="btn btn-sm" onClick={() => choose(skin)}><RotateCcw size={14} aria-hidden /> Restablecer</button>
          <button type="button" className="btn btn-sm btn-solid" onClick={() => { download('tacto.dna.json', outputs.json); play('pop') }}><Download size={14} aria-hidden /> Descargar tacto.dna.json</button>
        </div>
      </header>

      <div className="dna-workspace">
        <div className="dna-controls">
          <section className="dna-section">
            <h2>Identidad y color</h2>
            <input className="dna-name" value={edit.name} onChange={(e) => set({ name: e.target.value })} aria-label="Nombre de la identidad" maxLength={60} />
            <div className="seg" role="radiogroup" aria-label="Modo de la vista previa">
              {(['claro', 'oscuro'] as const).map((m) => (
                <button type="button" key={m} className="seg-item" role="radio" aria-checked={mode === m} onClick={() => { setMode(m); play('tick') }}>
                  {mode === m && <motion.span layoutId="dna-mode" className="seg-pill" />}<span>{m === 'claro' ? 'Claro' : 'Oscuro'}</span>
                </button>
              ))}
            </div>
            <div className="dna-colors">
              {colorFields.map(([key, label]) => (
                <label key={key} className="dna-color"><span>{label}</span>
                  <input type="color" value={colors[key]} onChange={(e) => setColor(key, e.target.value)} aria-label={`${label} (${mode})`} />
                  <code>{colors[key]}</code>
                </label>
              ))}
            </div>
            <label className="knob-row" style={{ '--p': `${((edit.radius - 4) / 20) * 100}%` } as CSSProperties}>
              <span>Radio de esquina</span><output>{edit.radius} px</output>
              <input type="range" min={4} max={24} step={1} value={edit.radius} onChange={(e) => set({ radius: Number(e.target.value) })} />
            </label>
            <label className="knob-row" style={{ '--p': `${(edit.borderWidth / 2) * 100}%` } as CSSProperties}>
              <span>Grosor de borde</span><output>{edit.borderWidth} px</output>
              <input type="range" min={0} max={2} step={1} value={edit.borderWidth} onChange={(e) => set({ borderWidth: Number(e.target.value) })} />
            </label>
          </section>

          <section className="dna-section">
            <h2>Física global</h2>
            <div className="seg" role="radiogroup" aria-label="Preajuste de resorte">
              {(Object.keys(FEELS) as FeelName[]).map((f) => (
                <button type="button" key={f} className="seg-item" role="radio" aria-checked={edit.preset === f} onClick={() => applyPreset(f)}>
                  {edit.preset === f && <motion.span layoutId="dna-feel" className="seg-pill" />}<span>{FEELS[f].label}</span>
                </button>
              ))}
            </div>
            {knob('Rigidez', 'stiffness', 80, 900, 10)}
            {knob('Amortiguación', 'damping', 6, 60, 1)}
            {knob('Masa', 'mass', 0.4, 3, 0.1)}
            <p className="dna-readout">ζ <b>{spring.zeta.toFixed(2)}</b> · se asienta en <b>{spring.settleMs} ms</b> · {spring.regime}</p>
          </section>

          <section className="dna-section">
            <h2>Receta de disposición</h2>
            <div className="dna-recipes" role="group" aria-label="Recetas de disposición">
              {LAYOUT_RECIPES.map((r) => <button key={r.id} type="button" aria-pressed={recipeId === r.id} onClick={() => { setRecipeId(r.id); play('tick') }}>{recipeLabels[r.id] ?? r.name}</button>)}
            </div>
            <p className="dna-summary">{recipe.summary}</p>
            <code className="dna-grid">{recipe.gridSpec}</code>
            <h3>Reglas</h3>
            <ul>{recipe.compositionRules.map((r) => <li key={r}>{r}</li>)}</ul>
            <h3>Evita</h3>
            <ul>{recipe.antiPatterns.map((r) => <li key={r}>{r}</li>)}</ul>
          </section>

          <section className="dna-section">
            <h2>Validador determinista</h2>
            <p className="dna-verdict" data-valid={validation.valid} aria-live="polite">
              {validation.summary.errors === 0 && validation.summary.warnings === 0 ? `✓ ${validation.summary.passed} controles OK` : `${validation.summary.errors} errores · ${validation.summary.warnings} avisos`}
            </p>
            <table className="dna-contrast">
              <caption>Contraste en tema {mode}</caption>
              <thead><tr><th scope="col">Par</th><th scope="col">Razón</th><th scope="col">Estado</th></tr></thead>
              <tbody>
                {contrast.map((c) => (
                  <tr key={c.pair}><td><code>{c.pair}</code></td><td>{c.ratio.toFixed(2)}:1</td><td><span className="dna-badge" data-pass={c.pass}>{c.pass ? 'Cumple' : `Falla (${c.required}:1)`}</span></td></tr>
                ))}
              </tbody>
            </table>
            {validation.issues.length > 0 && (
              <ul className="dna-issues">
                {validation.issues.map((i, n) => <li key={`${i.code}-${n}`} data-severity={i.severity}><b>{i.severity === 'error' ? 'Error' : 'Aviso'}:</b> {i.message}<br /><span>Arreglo: {i.fix}</span></li>)}
              </ul>
            )}
          </section>
        </div>

        <div className="dna-preview-col">
          <div className="dna-stage" style={stageStyle} data-mode={mode}>
            <FeelOverride config={springConfig}>
              <div className="dna-strip">
                <strong>{dna.name}</strong>
                <span className="dna-badge">{recipeLabels[recipe.id] ?? recipe.name}</span>
                <span className="dna-badge">{mode === 'claro' ? 'Claro' : 'Oscuro'}</span>
                <button type="button" className="dna-btn" onClick={apply}>Aplicar a Tacto</button>
                <button type="button" className="dna-btn" onClick={() => navigate(`/create?skin=${dna.skin}&mode=${mode}`)}>Compilar en Create →</button>
              </div>
              <div className="dna-sample">
                <h2>Interfaces que se sienten al tacto</h2>
                <p>{dna.tagline}. Este bloque usa solo los tokens que editas a la izquierda.</p>
                <div className="dna-actions">
                  <button type="button" className="dna-btn dna-btn-accent">Acción principal</button>
                  <button type="button" className="dna-btn">Secundaria</button>
                </div>
              </div>
              <div className="dna-blocks">
                {recipeBlocks.slice(0, 2).map((b) => (
                  <div key={b.slug} className="dna-bay">
                    <span className="dna-bay-name">{b.name}</span>
                    <BlockPreview block={b}>{(Demo) => <Demo {...defaults(b)} />}</BlockPreview>
                  </div>
                ))}
              </div>
            </FeelOverride>
          </div>
          <p className="dna-applied" role="status">{applied}</p>
        </div>
      </div>

      <section id="mcp" className="dna-export" aria-labelledby="dna-export-title">
        <header>
          <h2 id="dna-export-title">Exportar y conectar</h2>
          <div className="seg" role="tablist" aria-label="Exportar DNA y conectar MCP">
            {tabs.map(([t, label]) => (
              <button type="button" key={t} role="tab" id={`dna-tab-${t}`} aria-selected={tab === t} aria-controls="dna-export-panel" className="seg-item" onClick={() => { setTab(t); play('tick') }}>
                {tab === t && <motion.span layoutId="dna-export-on" className="seg-pill" />}<span>{label}</span>
              </button>
            ))}
          </div>
        </header>
        <div id="dna-export-panel" role="tabpanel" aria-labelledby={`dna-tab-${tab}`}>
          {tab !== 'mcp' ? (
            <>
              <div className="bench-file lab-file">
                <span>{fileName}</span>
                {tab === 'json' && <button type="button" className="btn btn-sm bench-copy" onClick={() => download('tacto.dna.json', text)}><Download size={13} aria-hidden /> Descargar</button>}
                <CopyButton text={text} label="Copiar" className="btn btn-sm bench-copy" />
              </div>
              <Code lines max={420}>{text}</Code>
            </>
          ) : (
            <div className="dna-mcp">
              <p>Tacto Connect es un servidor MCP de solo lectura. Pega la configuración en tu cliente.</p>
              <div className="bench-file lab-file"><span>HTTP remoto (Streamable HTTP)</span><CopyButton text={mcpRemote} label="Copiar" className="btn btn-sm bench-copy" /></div>
              <Code max={200}>{mcpRemote}</Code>
              <div className="bench-file lab-file"><span>Local por stdio</span><CopyButton text={mcpLocal} label="Copiar" className="btn btn-sm bench-copy" /></div>
              <Code max={200}>{mcpLocal}</Code>
              <h3>Herramientas disponibles</h3>
              <ul className="dna-tools">{tools.map(([name, desc]) => <li key={name}><code>{name}</code><span>{desc}</span></li>)}</ul>
              <h3>Auditoría visual determinista</h3>
              <div className="bench-file lab-file"><span>Tacto Vision</span><CopyButton text={vision} label="Copiar" className="btn btn-sm bench-copy" /></div>
              <Code max={120}>{vision}</Code>
              <p className="muted">Solo admite localhost y despliegues propios; para otro origen añade <code>--allow-origin</code>.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
