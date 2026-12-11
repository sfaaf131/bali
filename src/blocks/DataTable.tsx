import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowUp } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { rows?: number }
type Row = { model: string; calls: number; cost: number; ms: number }
const all: Row[] = [
  { model: 'swift-mini', calls: 9412, cost: 3.1, ms: 240 }, { model: 'balanced', calls: 4180, cost: 18.4, ms: 610 },
  { model: 'deep', calls: 902, cost: 41.7, ms: 1840 }, { model: 'vision', calls: 1276, cost: 9.8, ms: 930 },
  { model: 'embeddings', calls: 22031, cost: 1.2, ms: 85 }, { model: 'voice', calls: 318, cost: 6.4, ms: 720 },
]
const cols: { key: keyof Row; label: string; fmt: (v: never) => string }[] = [
  { key: 'model', label: 'Model', fmt: (v: string) => v },
  { key: 'calls', label: 'Calls', fmt: (v: number) => v.toLocaleString('en-US') },
  { key: 'cost', label: 'Cost', fmt: (v: number) => `$${v.toFixed(1)}` },
  { key: 'ms', label: 'Latency', fmt: (v: number) => `${v} ms` },
]

export default function DataTable({ rows = 5 }: Props) {
  const [sort, setSort] = useState<{ key: keyof Row; dir: 1 | -1 }>({ key: 'calls', dir: -1 })
  const data = [...all.slice(0, rows)].sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : -1) * sort.dir)
  return (
    <table className="tb-table">
      <thead>
        <tr>{cols.map((c) => (
          <th key={c.key} aria-sort={sort.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
            <button type="button" onClick={() => { play('tick'); setSort((s) => ({ key: c.key, dir: s.key === c.key ? (-s.dir as 1 | -1) : -1 })) }}>
              {c.label}
              <motion.span animate={{ rotate: sort.dir === 1 ? 0 : 180, opacity: sort.key === c.key ? 1 : 0 }}><ArrowUp size={12} /></motion.span>
            </button>
          </th>
        ))}</tr>
      </thead>
      <tbody>
        {data.map((r) => (
          <motion.tr key={r.model} layout>
            {cols.map((c) => <td key={c.key}>{c.fmt(r[c.key] as never)}</td>)}
          </motion.tr>
        ))}
      </tbody>
    </table>
  )
}
