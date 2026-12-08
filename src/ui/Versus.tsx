import { lazy, Suspense, useState } from 'react'
import { Check, Heart, Trash2 } from 'lucide-react'
const SpringSwitch = lazy(() => import('../blocks/SpringSwitch'))
const ProgressButton = lazy(() => import('../blocks/ProgressButton'))
const Checklist = lazy(() => import('../blocks/Checklist'))
const HoldButton = lazy(() => import('../blocks/HoldButton'))

// La columna "sin" es lo que suele entregar un agente sin guía: funciona, pero no responde al tacto.
function Plain() {
  const [on, setOn] = useState([false, true, false])
  const [sent, setSent] = useState(false)
  const [done, setDone] = useState([true, false, false])
  const [gone, setGone] = useState(false)
  return (
    <div className="vs-grid">
      <div>
        <ul className="pl-rows">
          {['Aprobar comandos automáticamente', 'Sonidos de interfaz', 'Reducir movimiento'].map((t, i) => (
            <li key={t}>{t}<button className="pl-switch" role="switch" aria-checked={on[i]} aria-label={t} onClick={() => setOn((d) => d.map((v, n) => (n === i ? !v : v)))}><i /></button></li>
          ))}
        </ul>
      </div>
      <div><button className="pl-btn" onClick={() => setSent(!sent)}>{sent ? 'Desplegado' : 'Desplegar'}</button></div>
      <div>
        <ul className="pl-list">
          {['Correr las pruebas', 'Revisar el diff', 'Avisar al equipo'].map((t, i) => (
            <li key={t}><label><input type="checkbox" checked={done[i]} onChange={() => setDone((d) => d.map((v, n) => (n === i ? !v : v)))} /> {t}</label></li>
          ))}
        </ul>
      </div>
      <div><button className="pl-btn pl-danger" onClick={() => setGone(!gone)}>{gone ? <><Check size={14} /> Borrado</> : <><Trash2 size={14} /> Borrar</>}</button></div>
    </div>
  )
}

export default function Versus() {
  return (
    <div className="vs">
      <article className="vs-col" data-side="sin">
        <header><span>Sin Tacto</span><p>Cambia de estado y nada más. No sabes si te escuchó.</p></header>
        <Plain />
      </article>
      <article className="vs-col" data-side="con">
        <header><span><Heart size={12} fill="currentColor" /> Con Tacto</span><p>Cede al pulsar, confirma al soltar y suena. Los mismos cuatro controles.</p></header>
        <Suspense fallback={null}>
          <div className="vs-grid">
            <div><SpringSwitch /></div>
            <div><ProgressButton /></div>
            <div><Checklist /></div>
            <div><HoldButton /></div>
          </div>
        </Suspense>
      </article>
    </div>
  )
}
