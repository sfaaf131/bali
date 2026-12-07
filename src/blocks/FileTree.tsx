import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, FileCode, Folder } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { indent?: number }
type Node = { name: string; mark?: 'M' | 'N'; children?: Node[] }
const tree: Node[] = [
  { name: 'src', children: [
    { name: 'pagos', children: [{ name: 'cliente.ts', mark: 'M' }, { name: 'sesion.ts', mark: 'M' }, { name: 'reintento.ts', mark: 'N' }] },
    { name: 'ui', children: [{ name: 'Boton.tsx' }, { name: 'Aviso.tsx' }] },
    { name: 'app.tsx' },
  ] },
  { name: 'pruebas', children: [{ name: 'pagos.test.ts', mark: 'N' }] },
  { name: 'package.json' },
]

function Branch({ node, depth, indent }: { node: Node; depth: number; indent: number }) {
  const [open, setOpen] = useState(depth < 1 || node.name === 'pagos')
  const folder = !!node.children
  return (
    <li role="treeitem" aria-expanded={folder ? open : undefined}>
      <button style={{ paddingLeft: 8 + depth * indent }} onClick={() => { if (folder) { setOpen(!open); play(open ? 'off' : 'on') } else play('tick') }}>
        {folder ? <motion.span animate={{ rotate: open ? 90 : 0 }}><ChevronRight size={13} /></motion.span> : <span className="tb-tree-pad" />}
        {folder ? <Folder size={14} /> : <FileCode size={14} />}
        <span>{node.name}</span>
        {node.mark && <i data-mark={node.mark}>{node.mark}</i>}
      </button>
      <AnimatePresence initial={false}>
        {folder && open && (
          <motion.ul role="group" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {node.children!.map((n) => <Branch key={n.name} node={n} depth={depth + 1} indent={indent} />)}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  )
}

export default function FileTree({ indent = 14 }: Props) {
  return <ul className="tb-tree" role="tree" aria-label="Archivos del proyecto">{tree.map((n) => <Branch key={n.name} node={n} depth={0} indent={indent} />)}</ul>
}
