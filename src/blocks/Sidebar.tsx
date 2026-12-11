import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bot, FolderGit2, History, PanelLeft, Settings } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { wide?: number; narrow?: number }
const links = [{ Icon: Bot, text: 'Agents', n: 3 }, { Icon: FolderGit2, text: 'Repositories' }, { Icon: History, text: 'History', n: 12 }, { Icon: Settings, text: 'Settings' }]

export default function Sidebar({ wide = 190, narrow = 52 }: Props) {
  const { spring } = useFeel()
  const [open, setOpen] = useState(true)
  const [active, setActive] = useState(0)
  return (
    <div className="tb-side">
      <motion.nav aria-label="Sections" animate={{ width: open ? wide : narrow }} transition={spring}>
        <button type="button" className="tb-side-toggle" aria-expanded={open} aria-label={open ? 'Collapse menu' : 'Expand menu'} onClick={() => { setOpen(!open); play(open ? 'off' : 'on') }}><PanelLeft size={16} /></button>
        {links.map(({ Icon, text, n }, i) => (
          <button type="button" key={text} aria-current={active === i ? 'page' : undefined} title={open ? undefined : text} onClick={() => { setActive(i); play('tick') }}>
            {active === i && <motion.i layoutId="tb-side-on" transition={spring} />}
            <Icon size={16} />
            <AnimatePresence initial={false}>
              {open && <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.06 } }}>{text}{n && <b>{n}</b>}</motion.span>}
            </AnimatePresence>
          </button>
        ))}
      </motion.nav>
      <div className="tb-side-main"><strong>{links[active].text}</strong><i /><i /><i /></div>
    </div>
  )
}
