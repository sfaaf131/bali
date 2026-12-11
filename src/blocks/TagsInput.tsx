import { useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { X } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { max?: number }

export default function TagsInput({ max = 6 }: Props) {
  const [tags, setTags] = useState(['react', 'motion', 'agents'])
  const [text, setText] = useState('')
  const shake = useAnimationControls()
  const input = useRef<HTMLInputElement>(null)
  const add = () => {
    const t = text.trim().toLowerCase()
    if (!t) return
    if (tags.includes(t) || tags.length >= max) { play('error'); void shake.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.3 } }); return }
    play('pop'); setTags([...tags, t]); setText('')
  }
  return (
    <motion.div layout className="tb-tags" animate={shake} onClick={(e) => { if (e.target === e.currentTarget) input.current?.focus() }}>
      <AnimatePresence mode="popLayout" initial={false}>
        {tags.map((t) => (
          <motion.span key={t} layout className="tb-tag" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
            {t}<button type="button" aria-label={`Remove ${t}`} onClick={() => { play('off'); setTags(tags.filter((x) => x !== t)) }}><X size={11} /></button>
          </motion.span>
        ))}
      </AnimatePresence>
      <motion.input ref={input} layout="position" value={text} placeholder={tags.length >= max ? `Max ${max}` : 'Add a tag…'} aria-label="New tag" onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() }
          if (e.key === 'Backspace' && !text && tags.length) { play('off'); setTags(tags.slice(0, -1)) }
        }} />
    </motion.div>
  )
}
