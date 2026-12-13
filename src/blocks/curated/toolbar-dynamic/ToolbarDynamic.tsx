// Copyright (c) 2024 ibelick (MIT)
import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { SVGProps } from 'react'
import './ToolbarDynamic.css'

const icon = (d: string) => function Icon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" {...props}><path d={d} /></svg>
}
const MessageCircle = icon('M3 5h18v14H3ZM3 5l9 8 9-8')
const Search = icon('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 20 20')
const Settings = icon('M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2')
const User = icon('M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 8 0 0 1 16 0')

const items = [[User, 'User'], [MessageCircle, 'Messages'], [Search, 'Search'], [Settings, 'Settings']] as const

export function ToolbarDynamic() {
  const [active, setActive] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [focusIndex, setFocusIndex] = useState(0)
  const reduce = useReducedMotion()
  const searching = active === 'Search'
  useEffect(() => { if (searching) input.current?.focus() }, [searching])
  const collapse = (restoreFocus = false) => {
    setActive(null)
    if (restoreFocus) requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>('button[aria-label="Search"]')?.focus())
  }
  const keyMove = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : delta ? (i + delta + items.length) % items.length : -1
    if (next < 0) return
    e.preventDefault()
    e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')?.[next]?.focus()
  }
  return (
      // oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- APG toolbars group focusable controls; the container itself is not tabbable
    <div className="cur-tb" role="toolbar" aria-label="Toolbar" ref={root} onKeyDown={(e) => { if (e.key === 'Escape') collapse(true) }}>
      <motion.div className="cur-tb-bar" layout transition={reduce ? { duration: 0 } : undefined}>
        {items.map(([Icon, label], i) => {
          if (label === 'Search' && searching) {
            return (
              <motion.label key={label} className="cur-tb-search" layout initial={{ width: 40 }} animate={{ width: 190 }} transition={reduce ? { duration: 0 } : undefined}>
                <Search size={17} aria-hidden />
                <input ref={input} placeholder="Search…" aria-label="Search" onBlur={() => collapse()} />
              </motion.label>
            )
          }
          return (
            <motion.button key={label} type="button" layout className="cur-tb-btn" aria-label={label} aria-pressed={active === label} tabIndex={searching ? 0 : focusIndex === i ? 0 : -1} onFocus={() => setFocusIndex(i)} onKeyDown={searching ? undefined : (e) => keyMove(e, i)} onClick={() => setActive(active === label ? null : label)}>
              <Icon size={18} aria-hidden />
            </motion.button>
          )
        })}
      </motion.div>
      <p className="cur-tb-note" role="status">{active && !searching ? `${active} active` : 'Press Search to expand'}</p>
    </div>
  )
}
