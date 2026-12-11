import { useState } from 'react'
import { motion } from 'motion/react'
import { Check, GitCommitHorizontal, GitPullRequest, Rocket, RotateCcw } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { stagger?: number }
const events = [
  { Icon: GitCommitHorizontal, title: 'Commit: clear cache on renew', time: '10:02' },
  { Icon: Check, title: 'Tests: 148 passing', time: '10:04' },
  { Icon: GitPullRequest, title: 'Pull request opened', time: '10:05' },
  { Icon: Rocket, title: 'Deployed to production', time: '10:19' },
]

export default function Timeline({ stagger = 220 }: Props) {
  const [run, setRun] = useState(0)
  const s = stagger / 1000
  return (
    <div className="tb-time">
      <ol key={run}>
        {events.map(({ Icon, title, time }, i) => (
          <li key={title}>
            <motion.span className="tb-time-dot" data-last={i === events.length - 1} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22, delay: i * s }}><Icon size={12} /></motion.span>
            {i < events.length - 1 && <motion.i className="tb-time-rail" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: s, delay: i * s + 0.08, ease: 'linear' }} />}
            <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * s + 0.05 }}><strong>{title}</strong><time>{time}</time></motion.div>
          </li>
        ))}
      </ol>
      <button type="button" className="tb-icon-btn" aria-label="Replay" onClick={() => { setRun((r) => r + 1); play('tick') }}><RotateCcw size={14} /></button>
    </div>
  )
}
