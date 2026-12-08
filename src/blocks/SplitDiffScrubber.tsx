import { Fragment, useId, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, RotateCcw, X } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { hunks?: number }
type Line = { k: ' ' | '-' | '+'; s: string }
type Status = 'pending' | 'accepted' | 'rejected'
type View = 'changes' | 'before' | 'after'

const hunkData: { head: string; fn: string; lines: Line[] }[] = [
  { head: '@@ -8,5 +8,6 @@', fn: 'renovar()', lines: [
    { k: ' ', s: 'export async function renovar(sesion: Sesion) {' },
    { k: '-', s: '  const token = cache.get(sesion.id)' },
    { k: '+', s: '  cache.delete(sesion.id)' },
    { k: '+', s: '  const token = await pedirToken(sesion.refresh)' },
    { k: ' ', s: '  return token' },
    { k: ' ', s: '}' },
  ] },
  { head: '@@ -21,3 +22,3 @@', fn: 'vida útil', lines: [
    { k: ' ', s: '// Segundos antes de pedir otro token' },
    { k: '-', s: 'const TTL = 3600' },
    { k: '+', s: 'const TTL = 90 * 60' },
  ] },
  { head: '@@ -34,3 +35,3 @@', fn: 'vigente()', lines: [
    { k: ' ', s: 'export function vigente(token: Token) {' },
    { k: '-', s: '  return token.exp > Date.now()' },
    { k: '+', s: '  return token.exp - 30_000 > Date.now()' },
    { k: ' ', s: '}' },
  ] },
]

const views: [View, string][] = [['changes', 'Cambios'], ['before', 'Antes'], ['after', 'Después']]
const tokens = /\b(export|async|function|const|return|await)\b|('[^']*')|(\b\d[\d_]*\b)/g

function paint(text: string): ReactNode {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(tokens)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(<span key={m.index} data-t={m[1] ? 'k' : m[2] ? 's' : 'n'}>{m[0]}</span>)
    last = m.index + m[0].length
  }
  out.push(text.slice(last))
  return out
}

export default function SplitDiffScrubber({ hunks = 3 }: Props) {
  const { spring } = useFeel()
  const seg = useId()
  const total = Math.max(1, Math.min(hunkData.length, Math.round(hunks)))
  const shown = hunkData.slice(0, total)
  const [status, setStatus] = useState<Status[]>(['pending', 'pending', 'pending'])
  const [view, setView] = useState<View>('changes')
  const current = status.slice(0, total)
  const accepted = current.filter((s) => s === 'accepted').length
  const rejected = current.filter((s) => s === 'rejected').length
  const reviewed = accepted + rejected
  const mark = (i: number, next: Status) => {
    setStatus((s) => s.map((v, n) => (n === i ? next : v)))
    play(next === 'accepted' ? 'success' : next === 'rejected' ? 'off' : 'tick')
  }

  const flat = (side: 'before' | 'after') => shown.flatMap((h, i) => {
    const keepOld = side === 'before' || current[i] === 'rejected'
    return [...h.lines.filter((l) => (keepOld ? l.k !== '+' : l.k !== '-')).map((l) => l.s), '⋯']
  }).slice(0, -1)

  return (
    <div className="tb-sd">
      <header className="tb-sd-head">
        <code>src/auth/token.ts</code>
        <div className="tb-sd-seg" role="group" aria-label="Vista del diff">
          {views.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v); play('tick') }}>
              {view === v && <motion.span layoutId={`${seg}-pill`} className="tb-sd-pill" transition={spring} />}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </header>
      <div className="tb-sd-progress-row">
        <div className="tb-sd-progress" role="progressbar" aria-label="Cambios aprobados" aria-valuemin={0} aria-valuemax={total} aria-valuenow={accepted}>
          <motion.span initial={false} animate={{ width: `${(accepted / total) * 100}%` }} transition={spring} />
        </div>
        <small>{accepted} / {total} aprobados{rejected > 0 ? ` · ${rejected} descartado${rejected > 1 ? 's' : ''}` : ''}</small>
      </div>
      {view === 'changes' ? (
        <div className="tb-sd-list">
          {shown.map((h, i) => (
            <section key={h.head} className="tb-sd-hunk" data-status={current[i]}>
              <header>
                <code>{h.head}</code><span>{h.fn}</span>
                {current[i] === 'pending' ? (
                  <div className="tb-sd-actions">
                    <button type="button" aria-label={`Descartar cambio ${i + 1}`} onClick={() => mark(i, 'rejected')}><X size={13} aria-hidden /> Descartar</button>
                    <button type="button" data-solid aria-label={`Aceptar cambio ${i + 1}`} onClick={() => mark(i, 'accepted')}><Check size={13} aria-hidden /> Aceptar</button>
                  </div>
                ) : (
                  <div className="tb-sd-actions">
                    <b className="tb-sd-badge">{current[i] === 'accepted' ? <Check size={12} aria-hidden /> : <X size={12} aria-hidden />}{current[i] === 'accepted' ? 'Aceptado' : 'Descartado'}</b>
                    <button type="button" aria-label={`Deshacer revisión del cambio ${i + 1}`} onClick={() => mark(i, 'pending')}>Deshacer</button>
                  </div>
                )}
              </header>
              <AnimatePresence initial={false}>
                {current[i] === 'pending' && (
                  <motion.pre key="body" tabIndex={0} aria-label={`Líneas del cambio ${i + 1}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                    <code>
                      {h.lines.map((l, n) => (
                        <Fragment key={n}>
                          <span className="tb-sd-line" data-k={l.k}><i aria-hidden>{l.k === ' ' ? '' : l.k}</i>{paint(l.s)}</span>
                        </Fragment>
                      ))}
                    </code>
                  </motion.pre>
                )}
              </AnimatePresence>
            </section>
          ))}
        </div>
      ) : (
        <pre className="tb-sd-flat" tabIndex={0} aria-label={view === 'before' ? 'Código antes del cambio' : 'Código después del cambio'}>
          <code>
            {flat(view).map((s, n) => (
              <Fragment key={n}>
                <span className="tb-sd-line" data-k={s === '⋯' ? 'gap' : ' '}>{s === '⋯' ? s : paint(s)}</span>
              </Fragment>
            ))}
          </code>
        </pre>
      )}
      <footer className="tb-sd-foot" aria-live="polite">
        {reviewed === total ? (
          <>
            <span>Revisión completa: {accepted} aprobado{accepted === 1 ? '' : 's'}, {rejected} descartado{rejected === 1 ? '' : 's'}.</span>
            <button type="button" className="tb-btn" onClick={() => { setStatus(['pending', 'pending', 'pending']); play('tick') }}><RotateCcw size={13} aria-hidden /> Restablecer</button>
          </>
        ) : <span>{total - reviewed} por revisar</span>}
      </footer>
    </div>
  )
}
