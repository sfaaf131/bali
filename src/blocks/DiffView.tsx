import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, RotateCcw, X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { collapseMs?: number }
const hunks = [
  { id: 1, file: 'pagos/cliente.ts', lines: [['-', 'const espera = 30_000'], ['+', 'const espera = 90_000'], [' ', 'const reintentos = 3']] },
  { id: 2, file: 'pagos/sesion.ts', lines: [[' ', 'export function renovar(s) {'], ['-', '  return s'], ['+', '  return { ...s, expira: ahora() + espera }'], [' ', '}']] },
]

export default function DiffView({ collapseMs = 260 }: Props) {
  const [done, setDone] = useState<Record<number, 'ok' | 'no'>>({})
  const left = hunks.filter((h) => !done[h.id])
  return (
    <div className="tb-diff">
      <header>
        <strong>{left.length ? `${left.length} cambios por revisar` : 'Revisión completa'}</strong>
        {!left.length && <button className="tb-icon-btn" aria-label="Reiniciar" onClick={() => { setDone({}); play('tick') }}><RotateCcw size={14} /></button>}
      </header>
      <AnimatePresence initial={false}>
        {left.map((h) => (
          <motion.section key={h.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0, x: done[h.id] === 'ok' ? 40 : -40 }} transition={{ duration: collapseMs / 1000 }}>
            <div className="tb-diff-file">
              <code>{h.file}</code>
              <button aria-label={`Rechazar cambio en ${h.file}`} onClick={() => { play('off'); setDone((d) => ({ ...d, [h.id]: 'no' })) }}><X size={13} /></button>
              <button data-ok aria-label={`Aceptar cambio en ${h.file}`} onClick={() => { play('success'); setDone((d) => ({ ...d, [h.id]: 'ok' })) }}><Check size={13} /></button>
            </div>
            <pre>{h.lines.map(([sign, text], i) => <span key={i} data-sign={sign}><b>{sign}</b>{text}{'\n'}</span>)}</pre>
          </motion.section>
        ))}
      </AnimatePresence>
      {!left.length && <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{Object.values(done).filter((v) => v === 'ok').length} aceptados · {Object.values(done).filter((v) => v === 'no').length} rechazados</motion.p>}
    </div>
  )
}
