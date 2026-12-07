import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, RotateCcw, Volume2 } from 'lucide-react'
import { blocks, bySlug, defaults, type Block } from '../blocks'
import { play } from '../lib/sound'
import Code from '../ui/Code'
import { Command, CopyButton, FeelPicker } from '../ui/bits'

const prompt = (b: Block) => `Agrega el bloque "${b.name}" de Tacto a este proyecto.

Qué es: ${b.desc}
Cuándo usarlo: ${b.use}
Cuándo no: ${b.avoid}
Reglas: ${b.ai}

Dependencias: npm install motion lucide-react
Copia también src/lib/feel.tsx (resorte global) y src/lib/sound.ts (sonidos), y envuelve la app en <FeelProvider>.
Guarda el archivo como src/blocks/${b.file}.tsx sin cambiar nombres de clases (prefijo tb-).

\`\`\`tsx
${b.source.trim()}
\`\`\``

export default function BlockPage() {
  const { slug } = useParams()
  const block = bySlug(slug)
  const [tab, setTab] = useState<'vista' | 'codigo'>('vista')
  const [props, setProps] = useState<Record<string, number>>({})
  const [run, setRun] = useState(0)
  useEffect(() => { if (block) { setProps(defaults(block)); setTab('vista'); setRun(0) } }, [block])
  if (!block) return <section className="wrap page"><h1 className="h1">Ese bloque no existe</h1><Link to="/bloques" className="btn">Volver al catálogo</Link></section>

  const i = blocks.indexOf(block)
  const prev = blocks[(i - 1 + blocks.length) % blocks.length], next = blocks[(i + 1) % blocks.length]
  const { Component } = block
  const usage = `<${block.file}${block.controls.map((c) => ` ${c.key}={${props[c.key] ?? c.value}}`).join('')} />`

  return (
    <section className="wrap page block-page">
      <div className="crumbs">
        <Link to="/bloques"><ArrowLeft size={14} /> Bloques</Link>
        <span>N.º {String(i + 1).padStart(2, '0')} de {blocks.length}</span>
        <span className="crumbs-nav"><Link to={`/b/${prev.slug}`} aria-label="Anterior"><ArrowLeft size={15} /></Link><Link to={`/b/${next.slug}`} aria-label="Siguiente"><ArrowRight size={15} /></Link></span>
      </div>
      <div className="block-head">
        <div>
          <h1 className="h1">{block.name}</h1>
          <p className="lead left">{block.desc}</p>
        </div>
        <div className="meta">
          <span className="tag" data-tier={block.tier}>{block.tier === 'gratis' ? 'Gratis · MIT' : 'Pro'}</span>
          <span className="tag">{block.category}</span>
        </div>
      </div>

      <div className="bench">
        <div className="bench-main">
          <div className="bench-bar">
            <div className="seg">
              {(['vista', 'codigo'] as const).map((t) => (
                <button key={t} className="seg-item" aria-pressed={tab === t} onClick={() => { setTab(t); play('tick') }}>
                  {tab === t && <motion.span layoutId="bench-seg" className="seg-pill" />}<span>{t === 'vista' ? 'Vista previa' : 'Código'}</span>
                </button>
              ))}
            </div>
            <div className="bench-actions">
              <button className="btn btn-quiet" onClick={() => { setRun((r) => r + 1); play('tick') }}><RotateCcw size={14} /> Repetir</button>
              <CopyButton text={prompt(block)} label="Copiar prompt" className="btn btn-solid btn-sm" />
            </div>
          </div>
          {tab === 'vista'
            ? <div className="stage"><motion.div key={run} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}><Component {...props} /></motion.div></div>
            : <Code max={520}>{block.source}</Code>}
        </div>
        <aside className="inspector">
          <h3>Ajustes</h3>
          {block.controls.map((c) => (
            <label key={c.key} className="knob">
              <span>{c.label}<output>{props[c.key] ?? c.value}{c.unit ? ` ${c.unit}` : ''}</output></span>
              <input type="range" min={c.min} max={c.max} step={c.step} value={props[c.key] ?? c.value}
                style={{ '--p': `${(((props[c.key] ?? c.value) - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties}
                onChange={(e) => setProps((p) => ({ ...p, [c.key]: Number(e.target.value) }))} />
            </label>
          ))}
          <div className="knob"><span>Movimiento global</span><FeelPicker id="inspector" /></div>
          <div className="knob">
            <span>Sonidos del bloque</span>
            <div className="sound-chips">
              {block.sounds.map((s) => <button key={s} className="sound-chip" onClick={() => play(s)}><Volume2 size={12} /> {s}</button>)}
            </div>
          </div>
          <button className="btn btn-quiet full" onClick={() => { setProps(defaults(block)); setRun((r) => r + 1) }}>Restablecer</button>
        </aside>
      </div>

      <div className="sheet">
        <div className="sheet-col">
          <h2 className="h3">Instalación</h2>
          <Command>{`npx shadcn@latest add @tacto/${block.slug}`}</Command>
          <p className="muted">O copia el archivo y sus dependencias:</p>
          <Command>npm install motion lucide-react</Command>
          <h2 className="h3">Uso</h2>
          <Code>{`import ${block.file} from '@/blocks/${block.file}'\n\n${usage}`}</Code>
          <h2 className="h3">Propiedades</h2>
          <table className="props">
            <thead><tr><th>Propiedad</th><th>Tipo</th><th>Por defecto</th><th>Rango</th></tr></thead>
            <tbody>{block.controls.map((c) => <tr key={c.key}><td><code>{c.key}</code></td><td>number</td><td>{c.value}{c.unit ? ` ${c.unit}` : ''}</td><td>{c.min}–{c.max}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="sheet-col">
          <dl className="facts">
            <div><dt>Cuándo usarlo</dt><dd>{block.use}</dd></div>
            <div><dt>Cuándo no</dt><dd>{block.avoid}</dd></div>
            <div><dt>Movimiento</dt><dd>{block.motion}</dd></div>
            <div><dt>Accesibilidad</dt><dd>{block.a11y}</dd></div>
            <div data-accent><dt>Notas para el agente</dt><dd>{block.ai}</dd></div>
          </dl>
        </div>
      </div>

      <div className="pager">
        <Link to={`/b/${prev.slug}`}><span>Anterior</span>{prev.name}</Link>
        <Link to={`/b/${next.slug}`}><span>Siguiente</span>{next.name}</Link>
      </div>
    </section>
  )
}
