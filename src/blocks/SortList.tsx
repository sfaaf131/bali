import { useState } from 'react'
import { Reorder, useDragControls } from 'motion/react'
import { GripVertical } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { lift?: number }
const initial = ['Write the migration', 'Update the schema', 'Run the tests', 'Open the pull request']

function Row({ item, index, count, lift, onMove }: { item: string; index: number; count: number; lift: number; onMove: (from: number, to: number) => void }) {
  const controls = useDragControls()
  const keyMove = (e: React.KeyboardEvent) => {
    const target = e.key === 'ArrowUp' ? index - 1 : e.key === 'ArrowDown' ? index + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? count - 1 : -1
    if (target >= 0 && target < count && target !== index) {
      e.preventDefault()
      onMove(index, target)
    }
  }
  return (
    <Reorder.Item
      value={item}
      className="tb-sort-row"
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: lift, boxShadow: '0 14px 30px -12px rgb(0 0 0 / 0.35)', zIndex: 2 }}
      onDragStart={() => play('lift')}
      onDragEnd={() => play('drop')}
    >
      <span className="tb-sort-num">{index + 1}</span>
      <span>{item}</span>
      <button type="button" className="tb-sort-grip" aria-label={`Move ${item}`} aria-keyshortcuts="ArrowUp ArrowDown Home End" onKeyDown={keyMove} onPointerDown={(e) => controls.start(e)}><GripVertical size={15} /></button>
    </Reorder.Item>
  )
}

export default function SortList({ lift = 1.04 }: Props) {
  const [items, setItems] = useState(initial)
  const [announcement, setAnnouncement] = useState('')
  const move = (from: number, to: number) => {
    if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setItems(next)
    setAnnouncement(`${moved} moved to position ${to + 1} of ${next.length}`)
    play('tick')
  }
  return (
    <>
      <Reorder.Group axis="y" values={items} onReorder={(v) => { play('tick'); setItems(v) }} className="tb-sort">
        {items.map((it, i) => <Row key={it} item={it} index={i} count={items.length} lift={lift} onMove={move} />)}
      </Reorder.Group>
      <span className="tb-sr" role="status" aria-live="polite">{announcement}</span>
    </>
  )
}
