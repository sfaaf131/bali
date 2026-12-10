import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { thinkMs?: number; wordMs?: number }
type Msg = { id: number; from: 'me' | 'agent'; text: string }
const answers = ['Sure. I moved the retry logic into its own module and added three tests.', 'Done. The timeout is now read from the configuration.', 'I checked the logs: the failure comes from an expired session, not the client.']
const seed: Msg[] = [{ id: 1, from: 'me', text: 'Can you tidy up the payments client?' }, { id: 2, from: 'agent', text: 'Yes. I will start by splitting out the retries.' }]

export default function ChatThread({ thinkMs = 900, wordMs = 45 }: Props) {
  const { spring } = useFeel()
  const [msgs, setMsgs] = useState(seed)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior })
  }, [msgs, busy])

  const send = () => {
    const t = text.trim()
    if (!t || busy) return
    const id = Date.now()
    play('send'); setText(''); setBusy(true)
    setMsgs((m) => [...m.slice(-5), { id, from: 'me', text: t }])
    const words = answers[id % answers.length].split(' ')
    timers.current = [window.setTimeout(() => {
      play('pop')
      words.forEach((_, i) => timers.current.push(window.setTimeout(() => {
        const part = words.slice(0, i + 1).join(' ')
        setMsgs((m) => (m.some((x) => x.id === id + 1) ? m.map((x) => (x.id === id + 1 ? { ...x, text: part } : x)) : [...m, { id: id + 1, from: 'agent', text: part }]))
        if (i === words.length - 1) setBusy(false)
      }, i * wordMs)))
    }, thinkMs)]
  }

  return (
    <div className="tb-chat">
      <div ref={list} className="tb-chat-list" role="log" aria-live="polite" tabIndex={0} aria-label="Conversation">
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <motion.p key={m.id} layout="position" data-from={m.from} style={{ originX: m.from === 'me' ? 1 : 0, originY: 1 }} initial={{ opacity: 0, scale: 0.8, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={spring}>{m.text}</motion.p>
          ))}
          {busy && msgs[msgs.length - 1].from === 'me' && (
            <motion.p key="wait" data-from="agent" className="tb-chat-wait" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.05 } }} aria-label="Typing"><i /><i /><i /></motion.p>
          )}
        </AnimatePresence>
      </div>
      <form className="tb-chat-form" onSubmit={(e) => { e.preventDefault(); send() }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" aria-label="Message" />
        <motion.button type="submit" aria-label="Send" disabled={!text.trim() || busy} animate={{ scale: text.trim() && !busy ? 1 : 0.86 }} whileTap={{ scale: 0.8 }}><ArrowUp size={15} /></motion.button>
      </form>
    </div>
  )
}
