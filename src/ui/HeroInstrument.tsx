import { Suspense, lazy, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, Plus } from 'lucide-react'
import TactileDial from '../blocks/TactileDial'
import { FEELS, useFeel, type FeelName } from '../lib/feel'
import { useLabSlugs } from '../lib/lab'
import { play } from '../lib/sound'

const MorphPill = lazy(() => import('../blocks/MorphPill'))
const RadialMenu = lazy(() => import('../blocks/RadialMenu'))
const InertiaDeck = lazy(() => import('../blocks/InertiaDeck'))

const tabs = [
  { slug: 'tactile-dial', label: '01 Dial', name: 'Dial con muescas' },
  { slug: 'morph-pill', label: '02 Píldora', name: 'Píldora de estado' },
  { slug: 'radial-menu', label: '03 Radial', name: 'Menú radial' },
  { slug: 'inertia-deck', label: '04 Mazo', name: 'Mazo con inercia' },
] as const

function Instrument({ slug }: { slug: string }) {
  if (slug === 'morph-pill') return <MorphPill />
  if (slug === 'radial-menu') return <RadialMenu />
  if (slug === 'inertia-deck') return <InertiaDeck />
  return <TactileDial />
}

function Impulse({ stiffness, damping, mass }: { stiffness: number; damping: number; mass: number }) {
  const path = useMemo(() => {
    let x = 0, v = 0, d = ''
    const dt = 1 / 240, total = 1.2
    for (let t = 0; t <= total; t += dt) {
      v += ((-stiffness * (x - 1) - damping * v) / mass) * dt
      x += v * dt
      d += `${t === 0 ? 'M' : 'L'}${((t / total) * 92).toFixed(1)},${(22 - Math.min(1.4, x) * 14).toFixed(1)} `
    }
    return d
  }, [stiffness, damping, mass])
  return (
    <svg className="hi-impulse" viewBox="0 0 92 26" role="img" aria-label="Respuesta del resorte activo" preserveAspectRatio="none">
      <line x1="0" x2="92" y1="8" y2="8" className="hi-impulse-target" />
      <path d={path} className="hi-impulse-line" />
    </svg>
  )
}

export default function HeroInstrument() {
  const { feel, setFeel, springConfig, customSpring, setCustomSpring } = useFeel()
  const [labSlugs, lab] = useLabSlugs()
  const [active, setActive] = useState(0)
  const id = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const current = tabs[active]
  const inLab = labSlugs.includes(current.slug)

  const pick = (i: number) => { setActive(i); play('tick') }
  const onKey = (e: KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1
    if (to < 0) return
    e.preventDefault()
    pick(to)
    refs.current[to]?.focus()
  }
  const pct = (v: number, min: number, max: number) => `${((v - min) / (max - min)) * 100}%`

  return (
    <section className="hi" aria-label="Instrumento interactivo de Tacto">
      <div className="hi-bar">
        <div className="hi-tabs" role="tablist" aria-label="Instrumentos interactivos">
          {tabs.map((t, i) => (
            <button
              key={t.slug} ref={(el) => { refs.current[i] = el }} type="button" role="tab" id={`${id}-tab-${i}`} aria-selected={active === i}
              aria-controls={`${id}-panel`} tabIndex={active === i ? 0 : -1} onClick={() => pick(i)} onKeyDown={(e) => onKey(e, i)}
            >{t.label}</button>
          ))}
        </div>
        <div className="hi-actions">
          <button
            type="button" className="hi-lab" aria-pressed={inLab}
            aria-label={inLab ? `Quitar ${current.name} del Lab` : `Añadir ${current.name} al Lab`}
            onClick={() => { lab.toggle(current.slug); play(inLab ? 'off' : 'pop') }}
          >{inLab ? <Check size={13} aria-hidden /> : <Plus size={13} aria-hidden />} Lab</button>
          <Link to={`/b/${current.slug}`} className="hi-link">Ficha ↗</Link>
        </div>
      </div>
      <div className="hi-bay" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`}>
        <Suspense fallback={<span className="hi-wait" aria-hidden />}>
          <Instrument key={current.slug} slug={current.slug} />
        </Suspense>
      </div>
      <div className="hi-rail">
        <div className="hi-presets" role="group" aria-label="Resorte global">
          {(Object.keys(FEELS) as FeelName[]).map((f) => (
            <button key={f} type="button" aria-pressed={!customSpring && feel === f} onClick={() => { setFeel(f); play('tick') }}>{FEELS[f].label}</button>
          ))}
        </div>
        <label className="hi-slider" style={{ '--p': pct(springConfig.stiffness, 120, 850) } as React.CSSProperties}>
          <span>Rigidez</span><output>{Math.round(springConfig.stiffness)}</output>
          <input type="range" min={120} max={850} step={10} value={Math.min(850, Math.max(120, Math.round(springConfig.stiffness)))} onChange={(e) => setCustomSpring({ ...springConfig, stiffness: +e.target.value })} />
        </label>
        <label className="hi-slider" style={{ '--p': pct(springConfig.damping, 8, 55) } as React.CSSProperties}>
          <span>Amortig.</span><output>{Math.round(springConfig.damping)}</output>
          <input type="range" min={8} max={55} step={1} value={Math.min(55, Math.max(8, Math.round(springConfig.damping)))} onChange={(e) => setCustomSpring({ ...springConfig, damping: +e.target.value })} />
        </label>
        <div className="hi-telemetry">
          <Impulse {...springConfig} />
          <code aria-label="Telemetría del resorte">k {Math.round(springConfig.stiffness)} · c {Math.round(springConfig.damping)}</code>
        </div>
      </div>
    </section>
  )
}
