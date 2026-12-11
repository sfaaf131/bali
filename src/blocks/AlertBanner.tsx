import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { rise?: number }
const tones = {
  info: { Icon: Info, title: 'New version available', text: 'Reload to use agent 2.4.', sound: 'pop' },
  ok: { Icon: CircleCheck, title: 'Changes saved', text: 'Your configuration is already active.', sound: 'success' },
  bad: { Icon: CircleAlert, title: 'Offline', text: 'We will retry in a few seconds.', sound: 'error' },
} as const
type Tone = keyof typeof tones

export default function AlertBanner({ rise = 12 }: Props) {
  const { spring } = useFeel()
  const [tone, setTone] = useState<Tone | null>('info')
  const show = (t: Tone) => { setTone(t); play(tones[t].sound) }
  return (
    <div className="tb-alert-wrap">
      <div className="tb-alert-slot">
        <AnimatePresence mode="popLayout" initial={false}>
          {tone && (() => {
            const { Icon, title, text } = tones[tone]
            return (
              <motion.div key={tone} className="tb-alert" data-tone={tone} role={tone === 'bad' ? 'alert' : 'status'} initial={{ opacity: 0, y: -rise, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: rise, scale: 0.97 }} transition={spring}>
                <Icon size={17} />
                <div><strong>{title}</strong><p>{text}</p></div>
                <button type="button" className="tb-icon-btn" aria-label="Dismiss notification" onClick={() => { setTone(null); play('off') }}><X size={14} /></button>
              </motion.div>
            )
          })()}
        </AnimatePresence>
      </div>
      <div className="tb-alert-pick">
        {(Object.keys(tones) as Tone[]).map((t) => <button type="button" key={t} className="tb-btn" data-tone={t} onClick={() => show(t)}><i />{t === 'info' ? 'Info' : t === 'ok' ? 'Success' : 'Error'}</button>)}
      </div>
    </div>
  )
}
