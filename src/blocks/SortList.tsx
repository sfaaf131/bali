import { useState } from 'react'
import { Reorder, useDragControls } from 'motion/react'
import { GripVertical } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { lift?: number }
const initial = ['Escribir la migración', 'Actualizar el esquema', 'Correr las pruebas', 'Abrir el pull request']

function Row({ item, index, lift }: { item: string; index: number; lift: number }) {
  const controls = useDragControls()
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
      <button className="tb-sort-grip" aria-label={`Mover ${item}`} onPointerDown={(e) => controls.start(e)}><GripVertical size={15} /></button>
    </Reorder.Item>
  )
}

export default function SortList({ lift = 1.04 }: Props) {
  const [items, setItems] = useState(initial)
  return (
    <Reorder.Group axis="y" values={items} onReorder={(v) => { play('tick'); setItems(v) }} className="tb-sort">
      {items.map((it, i) => <Row key={it} item={it} index={i} lift={lift} />)}
    </Reorder.Group>
  )
}
