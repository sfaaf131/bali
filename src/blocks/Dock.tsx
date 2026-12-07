import { useRef } from 'react'
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react'
import { Bot, FolderOpen, GitBranch, Settings, SquareTerminal } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { magnify?: number; reach?: number }
const items = [
  { icon: Bot, label: 'Agente' }, { icon: SquareTerminal, label: 'Terminal' }, { icon: FolderOpen, label: 'Archivos' },
  { icon: GitBranch, label: 'Ramas' }, { icon: Settings, label: 'Ajustes' },
]

function Item({ mouse, magnify, reach, icon: Icon, label }: { mouse: MotionValue<number>; magnify: number; reach: number } & (typeof items)[number]) {
  const { spring } = useFeel()
  const ref = useRef<HTMLButtonElement>(null)
  const dist = useTransform(mouse, (x) => { const r = ref.current?.getBoundingClientRect(); return r ? x - (r.left + r.width / 2) : Infinity })
  const size = useSpring(useTransform(dist, [-reach, 0, reach], [40, magnify, 40]), spring)
  return (
    <motion.button ref={ref} className="tb-dock-item" style={{ width: size, height: size }} aria-label={label} title={label} onClick={() => play('pop')} whileTap={{ y: -6 }}>
      <Icon size={18} />
    </motion.button>
  )
}

export default function Dock({ magnify = 62, reach = 110 }: Props) {
  const mouse = useMotionValue(Infinity)
  return (
    <div className="tb-dock" role="toolbar" aria-label="Accesos" onPointerMove={(e) => mouse.set(e.clientX)} onPointerLeave={() => mouse.set(Infinity)}>
      {items.map((it) => <Item key={it.label} mouse={mouse} magnify={magnify} reach={reach} {...it} />)}
    </div>
  )
}
