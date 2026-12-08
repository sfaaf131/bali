import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { loadMs?: number; seconds?: number }

export default function Skeleton({ loadMs = 1800, seconds = 1.3 }: Props) {
  const [run, setRun] = useState(0)
  return <SkeletonRun key={`${run}-${loadMs}`} loadMs={loadMs} seconds={seconds} onReload={() => setRun((r) => r + 1)} />
}

function SkeletonRun({ loadMs, seconds, onReload }: Required<Props> & { onReload: () => void }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), loadMs)
    return () => clearTimeout(t)
  }, [loadMs])
  return (
    <div className="tb-skel" aria-busy={!ready} style={{ ['--tb-dur' as string]: `${seconds}s` }}>
      <AnimatePresence mode="wait" initial={false}>
        {ready ? (
          <motion.div key="on" className="tb-skel-row" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
            <span className="tb-skel-avatar" data-on>AR</span>
            <div><strong>Ana Rojas</strong><p>Revisé el cambio de reintentos: quedó bien, solo falta la prueba de expiración.</p></div>
            <button className="tb-icon-btn" aria-label="Cargar de nuevo" onClick={() => { onReload(); play('tick') }}><RotateCcw size={14} /></button>
          </motion.div>
        ) : (
          <motion.div key="off" className="tb-skel-row" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} aria-label="Cargando comentario">
            <i className="tb-skel-avatar tb-skel-bone" />
            <div><i className="tb-skel-bone" style={{ width: '38%' }} /><i className="tb-skel-bone" /><i className="tb-skel-bone" style={{ width: '72%' }} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
