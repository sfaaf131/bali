import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { travel?: number }
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)
const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate()
const addMonths = (d: Date, delta: number) => {
  const first = new Date(d.getFullYear(), d.getMonth() + delta, 1)
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), daysInMonth(first.getFullYear(), first.getMonth())))
}

export default function DatePicker({ travel = 22 }: Props) {
  const { spring } = useFeel()
  const [today] = useState(() => new Date())
  const [view, setView] = useState(monthStart(today))
  const [picked, setPicked] = useState(today)
  const [focused, setFocused] = useState(today)
  const [dir, setDir] = useState(1)
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const pendingFocus = useRef(false)

  useEffect(() => {
    if (!pendingFocus.current) return
    refs.current.get(key(focused))?.focus()
    pendingFocus.current = false
  }, [focused, view])

  const move = (d: number) => {
    const nextView = addMonths(view, d)
    const nextFocus = new Date(nextView.getFullYear(), nextView.getMonth(), Math.min(focused.getDate(), daysInMonth(nextView.getFullYear(), nextView.getMonth())))
    setDir(d); setView(monthStart(nextView)); setFocused(nextFocus); play('tick')
  }
  const focusDate = (d: Date) => {
    if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) {
      const nextView = monthStart(d)
      setDir(nextView > view ? 1 : -1)
      setView(nextView)
    }
    pendingFocus.current = true
    setFocused(d)
  }
  const keyMove = (e: React.KeyboardEvent) => {
    let next: Date | null = null
    if (e.key === 'ArrowRight') next = new Date(focused.getFullYear(), focused.getMonth(), focused.getDate() + 1)
    if (e.key === 'ArrowLeft') next = new Date(focused.getFullYear(), focused.getMonth(), focused.getDate() - 1)
    if (e.key === 'ArrowDown') next = new Date(focused.getFullYear(), focused.getMonth(), focused.getDate() + 7)
    if (e.key === 'ArrowUp') next = new Date(focused.getFullYear(), focused.getMonth(), focused.getDate() - 7)
    if (e.key === 'Home') next = new Date(focused.getFullYear(), focused.getMonth(), focused.getDate() - ((focused.getDay() + 6) % 7))
    if (e.key === 'End') next = new Date(focused.getFullYear(), focused.getMonth(), focused.getDate() + (6 - ((focused.getDay() + 6) % 7)))
    if (e.key === 'PageUp') next = addMonths(focused, -1)
    if (e.key === 'PageDown') next = addMonths(focused, 1)
    if (!next) return
    e.preventDefault()
    focusDate(next)
  }

  const lead = (view.getDay() + 6) % 7 // week starts on Monday
  const count = daysInMonth(view.getFullYear(), view.getMonth())
  const cells = [...Array.from({ length: lead }, () => 0), ...Array.from({ length: count }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(0)
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
  return (
    <div className="tb-date">
      <header>
        <button type="button" className="tb-icon-btn" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={15} /></button>
        <strong aria-live="polite">{months[view.getMonth()]} {view.getFullYear()}</strong>
        <button type="button" className="tb-icon-btn" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={15} /></button>
      </header>
      <div className="tb-date-week" aria-hidden>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="tb-date-clip">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={key(view)} className="tb-date-grid" role="grid" aria-label={`${months[view.getMonth()]} ${view.getFullYear()}`} custom={dir} variants={{ in: (d: number) => ({ x: d * travel, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d * -travel, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={spring}>
            {weeks.map((week, w) => (
              <div key={w} role="row" className="tb-date-row">
                {week.map((day, c) => {
                  // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- intentionally empty padding cell preserving the grid's column structure
                  if (!day) return <span key={`x${c}`} role="gridcell" className="tb-date-cell" />
                  const d = new Date(view.getFullYear(), view.getMonth(), day), k = key(d), on = key(d) === key(picked), isToday = key(d) === key(today)
                  return (
                    <span key={k} role="gridcell" className="tb-date-cell" aria-selected={on}>
                      <button type="button" ref={(el) => { if (el) refs.current.set(k, el); else refs.current.delete(k) }} tabIndex={key(focused) === k ? 0 : -1} aria-pressed={on} aria-current={isToday ? 'date' : undefined} data-today={isToday} aria-label={`${months[view.getMonth()]} ${day}, ${view.getFullYear()}`} onFocus={() => { if (key(focused) !== k) setFocused(d) }} onKeyDown={keyMove} onClick={() => { setPicked(d); setFocused(d); play('pop') }}>
                        {on && <motion.i layoutId="tb-date-on" transition={spring} />}<span>{day}</span>
                      </button>
                    </span>
                  )
                })}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
