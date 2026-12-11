import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, FileText, UploadCloud } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { uploadMs?: number }
const samples = ['q3-report.pdf', 'agent-logs.txt', 'screenshot.png', 'schema.sql']

export default function Dropzone({ uploadMs = 1400 }: Props) {
  const [over, setOver] = useState(false)
  const [files, setFiles] = useState<{ id: number; name: string; done: boolean }[]>([])
  const add = (name?: string) => {
    const id = Date.now()
    play('drop')
    setFiles((f) => [{ id, name: name ?? samples[f.length % samples.length], done: false }, ...f].slice(0, 3))
  }
  useEffect(() => {
    const pending = files.find((f) => !f.done)
    if (!pending) return
    const t = setTimeout(() => { play('success'); setFiles((f) => f.map((x) => (x.id === pending.id ? { ...x, done: true } : x))) }, uploadMs)
    return () => clearTimeout(t)
  }, [files, uploadMs])
  return (
    <div className="tb-drop">
      <motion.button type="button" className="tb-drop-zone" data-over={over} animate={{ scale: over ? 1.03 : 1 }} onClick={() => add()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files[0]?.name) }}>
        <motion.span animate={{ y: over ? -5 : 0 }}><UploadCloud size={22} /></motion.span>
        <strong>Drop a file or click</strong>
        <small>Up to 3 sample files</small>
      </motion.button>
      <ul>
        <AnimatePresence initial={false}>
          {files.map((f) => (
            <motion.li key={f.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 36 }} exit={{ opacity: 0, height: 0 }}>
              <FileText size={14} /><span>{f.name}</span>
              {f.done ? <motion.i initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={12} /></motion.i>
                : <span className="tb-drop-bar"><motion.b initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: uploadMs / 1000, ease: 'linear' }} /></span>}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  )
}
