import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { MotionConfig } from 'motion/react'
import { isMuted, setMuted as persistMuted } from './sound'

// A single spring preset governs motion across the entire interface.
export const FEELS = {
  calm: { label: 'Calm', stiffness: 190, damping: 28, mass: 1 },
  elastic: { label: 'Elastic', stiffness: 430, damping: 17, mass: 1 },
  snappy: { label: 'Snappy', stiffness: 820, damping: 48, mass: 1 },
} as const
export type FeelName = keyof typeof FEELS
export type SpringConfig = { stiffness: number; damping: number; mass: number }

type Ctx = {
  feel: FeelName; setFeel: (f: FeelName) => void
  spring: { type: 'spring'; stiffness: number; damping: number; mass: number }
  springConfig: SpringConfig
  customSpring: SpringConfig | null; setCustomSpring: (s: SpringConfig | null) => void
  theme: 'light' | 'dark'; toggleTheme: (origin?: { x: number; y: number }) => void
  muted: boolean; toggleMuted: () => void
  resetPreferences: () => void
}
const FeelContext = createContext<Ctx | null>(null)

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const readStorage = (key: string) => { try { return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null } catch { return null } }
const feelAlias = (value: string | null): FeelName | null => ({ calm: 'calm', calma: 'calm', elastic: 'elastic', elastico: 'elastic', snappy: 'snappy', seco: 'snappy' } as const)[value ?? ''] ?? null
const themePref = (value: string | null): 'light' | 'dark' | null => value === 'dark' || value === 'oscuro' ? 'dark' : value === 'light' || value === 'claro' ? 'light' : null
const writeStorage = (key: string, value: string) => { try { if (typeof window !== 'undefined') window.localStorage.setItem(key, value) } catch { /* storage unavailable */ } }

export function FeelProvider({ children, initialTheme = 'light', initialFeel = 'elastic', initialSpring = null, skin = 'tacto' }: { children: ReactNode; initialTheme?: 'light' | 'dark'; initialFeel?: FeelName; initialSpring?: SpringConfig | null; skin?: string }) {
  const fallbackFeel = initialFeel in FEELS ? initialFeel : 'elastic'
  const [feel, setFeelName] = useState<FeelName>(() => feelAlias(readStorage('tacto-feel')) ?? fallbackFeel)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => themePref(readStorage('tacto-theme')) ?? initialTheme)
  const [muted, setMuted] = useState(isMuted())
  const [customSpring, setCustomSpring] = useState<SpringConfig | null>(() => feelAlias(readStorage('tacto-feel')) ? null : initialSpring)
  const setFeel = useCallback((f: FeelName) => { writeStorage('tacto-feel', f); setFeelName(f); setCustomSpring(null) }, [])

  useEffect(() => {
    document.documentElement.dataset.skin = skin
  }, [skin])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', theme === 'dark')
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = theme === 'dark' ? '#000000' : '#ffffff'
  }, [theme])
  useEffect(() => {
    document.documentElement.dataset.feel = feel
  }, [feel])

  const toggleTheme = useCallback((origin?: { x: number; y: number }) => {
    const root = document.documentElement
    const next = theme === 'light' ? 'dark' : 'light'
    const apply = () => {
      root.dataset.theme = next
      root.classList.toggle('dark', next === 'dark')
      const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      if (meta) meta.content = next === 'dark' ? '#000000' : '#ffffff'
      writeStorage('tacto-theme', next)
      flushSync(() => setTheme(next))
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return apply()
    if (typeof document.startViewTransition === 'function') {
      const x = origin?.x ?? window.innerWidth - 56
      const y = origin?.y ?? 28
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
      root.style.setProperty('--vt-x', `${x}px`)
      root.style.setProperty('--vt-y', `${y}px`)
      root.style.setProperty('--vt-r', `${r}px`)
      root.dataset.vtTheme = 'on'
      const vt = document.startViewTransition(apply)
      void vt.finished.catch(() => {}).finally(() => { delete root.dataset.vtTheme })
      return
    }
    root.dataset.themeFade = 'on'
    apply()
    setTimeout(() => { delete root.dataset.themeFade }, 460)
  }, [theme])

  const resetPreferences = useCallback(() => {
    setFeelName(fallbackFeel)
    setTheme(initialTheme)
    setCustomSpring(initialSpring)
    persistMuted(true)
    setMuted(true)
    try {
      if (typeof window !== 'undefined') for (const key of ['tacto-theme', 'tacto-feel', 'tacto-muted', 'tacto-skin']) window.localStorage.removeItem(key)
    } catch { /* storage unavailable */ }
  }, [fallbackFeel, initialTheme, initialSpring])

  const value = useMemo<Ctx>(() => {
    const base = FEELS[feel in FEELS ? feel : 'elastic']
    const { stiffness, damping, mass } = customSpring
      ? { stiffness: clamp(customSpring.stiffness, 60, 1000), damping: clamp(customSpring.damping, 4, 80), mass: clamp(customSpring.mass, 0.3, 4) }
      : base
    return {
      feel, setFeel,
      spring: { type: 'spring', stiffness, damping, mass },
      springConfig: { stiffness, damping, mass },
      customSpring, setCustomSpring,
      theme, toggleTheme,
      muted, toggleMuted: () => setMuted((m) => { persistMuted(!m); return !m }),
      resetPreferences,
    }
  }, [feel, setFeel, customSpring, theme, toggleTheme, muted, resetPreferences])

  return (
    <FeelContext.Provider value={value}>
      <MotionConfig reducedMotion="user" transition={value.spring}>{children}</MotionConfig>
    </FeelContext.Provider>
  )
}

// Overrides the spring for a subtree without mutating global state (e.g. isolated previews).
export function FeelOverride({ config, children }: { config: SpringConfig; children: ReactNode }) {
  const parent = useFeel()
  const value = useMemo<Ctx>(() => ({ ...parent, spring: { type: 'spring', ...config }, springConfig: config }), [parent, config])
  return (
    <FeelContext.Provider value={value}>
      <MotionConfig reducedMotion="user" transition={value.spring}>{children}</MotionConfig>
    </FeelContext.Provider>
  )
}

export function useOptionalFeel() {
  return useContext(FeelContext)
}

export function useFeel() {
  const c = useContext(FeelContext)
  if (!c) throw new Error('useFeel requires <FeelProvider>')
  return c
}
