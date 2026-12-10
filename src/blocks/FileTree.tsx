import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, FileCode, Folder } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { indent?: number }
type Node = { name: string; mark?: 'M' | 'N'; children?: Node[] }
type Entry = { id: string; node: Node; depth: number; parent?: string; pos: number; size: number }
type Api = {
  open: Record<string, boolean>
  focusId: string
  byId: Map<string, Entry>
  visible: Entry[]
  activate: (id: string) => void
  keyMove: (e: React.KeyboardEvent, id: string) => void
  register: (id: string, el: HTMLButtonElement | null) => void
  setFocusId: (id: string) => void
}
const tree: Node[] = [
  { name: 'src', children: [
    { name: 'payments', children: [{ name: 'client.ts', mark: 'M' }, { name: 'session.ts', mark: 'M' }, { name: 'retry.ts', mark: 'N' }] },
    { name: 'ui', children: [{ name: 'Button.tsx' }, { name: 'Banner.tsx' }] },
    { name: 'app.tsx' },
  ] },
  { name: 'tests', children: [{ name: 'payments.test.ts', mark: 'N' }] },
  { name: 'package.json' },
]
const idFor = (name: string, parent?: string) => parent ? `${parent}/${name}` : name
const flatten = (nodes: Node[], open: Record<string, boolean>, depth = 0, parent?: string): Entry[] => nodes.flatMap((node, index) => {
  const id = idFor(node.name, parent)
  const entry = { id, node, depth, parent, pos: index + 1, size: nodes.length }
  return [entry, ...(node.children && open[id] ? flatten(node.children, open, depth + 1, id) : [])]
})
const initialOpen = (nodes: Node[], depth = 0, parent?: string): Record<string, boolean> => Object.assign({}, ...nodes.flatMap((node) => {
  if (!node.children) return []
  const id = idFor(node.name, parent)
  return [{ ...(depth < 1 || node.name === 'payments' ? { [id]: true } : {}), ...initialOpen(node.children, depth + 1, id) }]
}))

function Branch({ node, depth, indent, parent, api }: { node: Node; depth: number; indent: number; parent?: string; api: Api }) {
  const id = idFor(node.name, parent)
  const entry = api.byId.get(id)
  const folder = !!node.children
  const open = !!api.open[id]
  if (!entry) return null
  return (
    <li role="none">
      <button type="button" role="treeitem" aria-expanded={folder ? open : undefined} aria-level={depth + 1} aria-setsize={entry.size} aria-posinset={entry.pos} tabIndex={api.focusId === id ? 0 : -1} ref={(el) => api.register(id, el)} style={{ paddingLeft: 8 + depth * indent }} onFocus={() => api.setFocusId(id)} onKeyDown={(e) => api.keyMove(e, id)} onClick={() => api.activate(id)}>
        {folder ? <motion.span animate={{ rotate: open ? 90 : 0 }}><ChevronRight size={13} /></motion.span> : <span className="tb-tree-pad" />}
        {folder ? <Folder size={14} /> : <FileCode size={14} />}
        <span>{node.name}</span>
        {node.mark && <i data-mark={node.mark}>{node.mark}</i>}
      </button>
      <AnimatePresence initial={false}>
        {folder && open && (
          <motion.ul role="group" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {node.children!.map((n) => <Branch key={n.name} node={n} depth={depth + 1} indent={indent} parent={id} api={api} />)}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  )
}

export default function FileTree({ indent = 14 }: Props) {
  const [open, setOpen] = useState(() => initialOpen(tree))
  const [focusId, setFocusId] = useState('src')
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const visible = useMemo(() => flatten(tree, open), [open])
  const byId = useMemo(() => new Map(visible.map((entry) => [entry.id, entry])), [visible])
  const focusIndex = (index: number) => {
    const entry = visible[Math.max(0, Math.min(visible.length - 1, index))]
    if (!entry) return
    setFocusId(entry.id)
    refs.current.get(entry.id)?.focus()
  }
  const activate = (id: string) => {
    const entry = byId.get(id)
    if (!entry) return
    if (entry.node.children) {
      const next = !open[id]
      setOpen((current) => ({ ...current, [id]: next }))
      play(next ? 'on' : 'off')
    } else play('tick')
  }
  const keyMove = (e: React.KeyboardEvent, id: string) => {
    const index = visible.findIndex((entry) => entry.id === id)
    const entry = visible[index]
    if (!entry) return
    if (e.key === 'ArrowDown') { e.preventDefault(); focusIndex(index + 1) }
    if (e.key === 'ArrowUp') { e.preventDefault(); focusIndex(index - 1) }
    if (e.key === 'Home') { e.preventDefault(); focusIndex(0) }
    if (e.key === 'End') { e.preventDefault(); focusIndex(visible.length - 1) }
    if (e.key === 'ArrowRight' && entry.node.children) {
      e.preventDefault()
      if (!open[id]) setOpen((current) => ({ ...current, [id]: true }))
      else focusIndex(index + 1)
    }
    if (e.key === 'ArrowLeft') {
      if (entry.node.children && open[id]) {
        e.preventDefault()
        setOpen((current) => ({ ...current, [id]: false }))
      } else if (entry.parent) {
        e.preventDefault()
        focusIndex(visible.findIndex((item) => item.id === entry.parent))
      }
    }
  }
  const api: Api = {
    open, focusId, byId, visible, activate, keyMove, setFocusId,
    register: (id, el) => { if (el) refs.current.set(id, el); else refs.current.delete(id) },
  }
  return <ul className="tb-tree" role="tree" aria-label="Project files">{tree.map((n) => <Branch key={n.name} node={n} depth={0} indent={indent} api={api} />)}</ul>
}
