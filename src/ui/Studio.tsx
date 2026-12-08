import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useSpring, useTransform } from 'motion/react'
import { ArrowUp, Check, ChevronRight, CircleDashed, Copy, FileCode2, FlaskConical, Folder, GitPullRequestArrow, Loader, MousePointer2, Pause, Play, ShieldCheck, Sparkles, TerminalSquare, ThumbsUp } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'
import { FeelPicker } from './bits'

const PROMPT = 'Arregla el token que no se renueva al expirar'
const STEPS = ['Escribe', 'Piensa', 'Pide permiso', 'Edita', 'Entrega'] as const
const HOLD = [2700, 2600, 3000, 3000, 4400]
const CONTEXT = [9, 16, 24, 41, 47]
const thoughts = ['Leo src/auth/sesion.ts y sus pruebas', 'El token nuevo llega, pero la caché guarda el anterior', 'Falta invalidar la entrada al renovar']
const diff = [
  { k: ' ', t: 'export async function renovar(s: Sesion) {' },
  { k: ' ', t: '  const token = await pedirToken(s.id)' },
  { k: '-', t: '  return { ...s, token }' },
  { k: '+', t: '  cache.borrar(s.id)' },
  { k: '+', t: '  return { ...s, token, expira: ahora() + VIDA }' },
  { k: ' ', t: '}' },
]
const answer = 'Listo. La caché se limpia al renovar y agregué una prueba para el caso de expiración. Las 149 pruebas pasan.'.split(' ')
const files = [
  { name: 'auth', dir: true }, { name: 'sesion.ts', at: 3, mark: 'M' }, { name: 'sesion.test.ts', at: 4, mark: '+' }, { name: 'cache.ts' },
  { name: 'pagos', dir: true }, { name: 'cliente.ts' },
]
const sessions = [
  { name: 'Renovar token', live: true }, { name: 'Migrar a pnpm', done: true }, { name: 'Tabla de pagos', pct: 62 }, { name: 'Documentar la API', queued: true },
]

function Count({ value }: { value: number }) {
  const { spring } = useFeel()
  const v = useSpring(value, spring)
  useEffect(() => { v.set(value) }, [v, value])
  const text = useTransform(v, (n) => Math.round(n).toString())
  return <motion.span>{text}</motion.span>
}

export default function Studio() {
  const { spring } = useFeel()
  const [still] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [step, setStep] = useState(still ? 4 : 0)
  const [typed, setTyped] = useState(still ? PROMPT.length : 0)
  const [approved, setApproved] = useState(still)
  const [held, setHeld] = useState(still)
  const [hover, setHover] = useState(false)
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const approve = useRef<HTMLButtonElement>(null)
  const inView = useInView(root)
  const paused = held || hover || !inView
  const spinning = inView && !still

  const go = (n: number, manual = false) => {
    setStep(n); setTyped(n === 0 ? 0 : PROMPT.length); setApproved(n > 2)
    if (manual) play(n === 4 ? 'success' : n === 2 ? 'on' : 'tick')
  }

  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => go((step + 1) % STEPS.length), HOLD[step])
    return () => clearTimeout(t)
  }, [step, paused])
  useEffect(() => {
    if (step !== 0 || paused || typed >= PROMPT.length) return
    const t = setTimeout(() => setTyped((n) => n + 1), 26 + (typed % 5) * 9)
    return () => clearTimeout(t)
  }, [step, typed, paused])
  useEffect(() => {
    if (step !== 2 || approved || paused) return
    const t = setTimeout(() => setApproved(true), 1500)
    return () => clearTimeout(t)
  }, [step, approved, paused])
  useLayoutEffect(() => {
    if (step !== 2 || approved || still || !approve.current || !root.current) { setCursor(null); return }
    const a = approve.current.getBoundingClientRect(), r = root.current.getBoundingClientRect()
    setCursor({ x: a.left - r.left + a.width / 2, y: a.top - r.top + a.height / 2 })
  }, [step, approved, still])

  const ctx = CONTEXT[step]
  return (
    <div className="st dark-scope" ref={root} data-in-view={inView} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} aria-label="Demostración en vivo: una sesión de agente hecha con bloques de Tacto">
      <div className="st-bar">
        <span className="st-dots" aria-hidden><i /><i /><i /></span>
        <span className="st-title">sesión en vivo <b>hecha solo con bloques de Tacto</b></span>
        <FeelPicker id="studio" />
      </div>

      <div className="st-body">
        <aside className="st-side">
          <small>Sesiones</small>
          <ul>
            {sessions.map((s) => (
              <li key={s.name} data-on={!!s.live}>
                {s.live && <motion.i layoutId="st-session" className="st-side-on" />}
                <span className="st-ico">
                  {s.live ? (step === 4 ? <Check size={13} /> : <motion.span animate={{ rotate: spinning ? 360 : 0 }} transition={spinning ? { repeat: Infinity, duration: 1.1, ease: 'linear' } : { duration: 0 }}><Loader size={13} /></motion.span>) : s.done ? <Check size={13} /> : s.queued ? <CircleDashed size={13} /> : <Sparkles size={13} />}
                </span>
                <span className="st-side-name">{s.name}</span>
                {s.pct && <span className="st-side-bar"><i style={{ width: `${s.pct}%` }} /></span>}
              </li>
            ))}
          </ul>
          <div className="st-meter">
            <svg viewBox="0 0 44 44" aria-hidden>
              <circle cx="22" cy="22" r="18" />
              <motion.circle cx="22" cy="22" r="18" pathLength={100} transform="rotate(-90 22 22)" initial={false} animate={{ strokeDasharray: `${ctx} 100` }} transition={spring} />
            </svg>
            <div><strong><Count value={ctx} /> %</strong><span>de contexto usado</span></div>
          </div>
        </aside>

        <div className="st-main">
          <div className="st-thread" aria-live="off">
            <AnimatePresence initial={false} mode="popLayout">
              {step >= 1 && (
                <motion.p layout="position" key="q" className="st-user" initial={{ opacity: 0, y: 26, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }} transition={spring}>{PROMPT}</motion.p>
              )}
              {step >= 1 && (
                <motion.div layout="position" key="think" className="st-think" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={spring}>
                  <span className="st-think-head" data-busy={step === 1}><Sparkles size={13} /> {step === 1 ? 'Pensando…' : 'Pensó 4 s'}<motion.i animate={{ rotate: step === 1 ? 90 : 0 }} transition={spring}><ChevronRight size={13} /></motion.i></span>
                  <AnimatePresence initial={false}>
                    {step === 1 && (
                      <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                        {thoughts.map((t, i) => <motion.li key={t} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.55 }}>{t}</motion.li>)}
                      </motion.ol>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
              {step >= 2 && (
                <motion.div layout="position" key="tool" className="st-tool" data-ok={approved} initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={spring}>
                  <span className="st-tool-ico">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.i key={String(approved)} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={spring}>{approved ? <Check size={15} strokeWidth={3} /> : <TerminalSquare size={15} />}</motion.i>
                    </AnimatePresence>
                  </span>
                  <div><strong>{approved ? 'Pruebas ejecutadas' : 'Ejecutar un comando'}</strong><code>npm test -- auth</code></div>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {approved
                      ? <motion.span key="ok" className="st-tool-result" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={spring}><FlaskConical size={13} /> 148 pasan</motion.span>
                      : (
                        <motion.span key="ask" className="st-tool-ask" exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}>
                          <button onClick={() => setApproved(true)}>Rechazar</button>
                          <motion.button ref={approve} data-main whileTap={{ scale: 0.94 }} onClick={() => { setApproved(true); play('on') }}><ShieldCheck size={13} /> Aprobar</motion.button>
                        </motion.span>
                      )}
                  </AnimatePresence>
                </motion.div>
              )}
              {step >= 3 && (
                <motion.div layout="position" key="diff" className="st-diff" initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={spring}>
                  <header><FileCode2 size={13} /> src/auth/sesion.ts <span><b>+2</b> <i>−1</i></span></header>
                  <pre>{diff.map((l, i) => <motion.span key={i} data-k={l.k} initial={{ opacity: 0, x: l.k === ' ' ? 0 : -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.09 }}><i>{l.k}</i>{l.t}</motion.span>)}</pre>
                </motion.div>
              )}
              {step >= 4 && (
                <motion.div layout="position" key="a" className="st-answer" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={spring}>
                  <p>{answer.map((w, i) => <motion.span key={i} initial={{ opacity: 0, filter: 'blur(4px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.25, delay: 0.2 + i * 0.045 }}>{w} </motion.span>)}</p>
                  <motion.div className="st-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
                    <button aria-label="Copiar" onClick={() => play('pop')}><Copy size={13} /></button>
                    <button aria-label="Buena respuesta" onClick={() => play('success')}><ThumbsUp size={13} /></button>
                    <button className="st-pr" onClick={() => play('success')}><GitPullRequestArrow size={13} /> Abrir pull request</button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <form className="st-prompt" data-busy={step > 0 && step < 4} onSubmit={(e) => { e.preventDefault(); go(1, true) }}>
            <span className="st-prompt-text" data-empty={step !== 0}>{step === 0 ? PROMPT.slice(0, typed) : 'Pide un cambio más…'}{step === 0 && <i className="st-caret" />}</span>
            <span className="st-model">Equilibrado</span>
            <motion.button type="submit" aria-label="Enviar" animate={{ scale: step === 0 && typed >= PROMPT.length ? 1.12 : 1 }} whileTap={{ scale: 0.88 }} transition={spring} data-on={step === 0 && typed > 0}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.i key={String(step > 0 && step < 4)} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}>{step > 0 && step < 4 ? <b /> : <ArrowUp size={15} strokeWidth={2.6} />}</motion.i>
              </AnimatePresence>
            </motion.button>
          </form>
        </div>

        <aside className="st-right">
          <small>Archivos</small>
          <ul className="st-files">
            {files.map((f) => (
              <li key={f.name} data-dir={!!f.dir} data-hot={!!f.at && step >= f.at}>
                {f.dir ? <Folder size={13} /> : <FileCode2 size={13} />}<span>{f.name}</span>
                <AnimatePresence>{f.at && step >= f.at && <motion.b data-mark={f.mark} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}>{f.mark}</motion.b>}</AnimatePresence>
              </li>
            ))}
          </ul>
          <small>Actividad</small>
          <div className="st-eq" aria-hidden>
            {Array.from({ length: 22 }, (_, i) => (
              <motion.i key={i} animate={{ scaleY: 0.12 + (((i * 37 + step * 53) % 71) / 71) * (step === 0 ? 0.35 : 0.88) }} transition={{ ...spring, delay: i * 0.012 }} />
            ))}
          </div>
          <AnimatePresence>
            {step === 4 && (
              <motion.div className="st-toast" initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }} transition={{ ...spring, delay: 0.5 }}>
                <span><Check size={13} strokeWidth={3} /></span><div><strong>Listo para revisar</strong><small>2 archivos · 149 pruebas</small></div>
              </motion.div>
            )}
          </AnimatePresence>
        </aside>
      </div>

      <div className="st-rail">
        <button className="st-play" aria-label={held ? 'Reanudar la demostración' : 'Pausar la demostración'} aria-pressed={held} onClick={() => { setHeld(!held); play('tick') }}>{held ? <Play size={13} /> : <Pause size={13} />}</button>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s}>
              <button aria-current={step === i ? 'step' : undefined} data-past={i < step} onClick={() => go(i, true)}>
                <span><b>{String(i + 1).padStart(2, '0')}</b>{s}</span>
                <i>{step === i && <motion.u key={`${i}-${paused}`} initial={{ scaleX: 0 }} animate={{ scaleX: paused ? 0.5 : 1 }} transition={paused ? { duration: 0.2 } : { duration: HOLD[i] / 1000, ease: 'linear' }} />}</i>
              </button>
            </li>
          ))}
        </ol>
        <span className="st-hint">{hover && !held ? 'En pausa: es tuya, pulsa lo que quieras' : 'Pasa el cursor para tomar el control'}</span>
      </div>

      <AnimatePresence>
        {cursor && (
          <motion.span className="st-cursor" aria-hidden initial={{ opacity: 0, x: cursor.x + 150, y: cursor.y + 110 }} animate={{ opacity: 1, x: cursor.x, y: cursor.y, scale: [1, 1, 0.82, 1] }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ x: { duration: 0.95, ease: [0.3, 0.7, 0.2, 1] }, y: { duration: 0.95, ease: [0.5, 0, 0.2, 1] }, scale: { duration: 1.5, times: [0, 0.8, 0.9, 1] }, opacity: { duration: 0.2 } }}>
            <MousePointer2 size={20} fill="currentColor" />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  )
}
