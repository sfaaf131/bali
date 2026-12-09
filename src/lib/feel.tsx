import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { MotionConfig } from 'motion/react'
import { isMuted, setMuted as persistMuted } from './sound'

// Un solo ajuste decide cómo se mueve toda la interfaz.
export const FEELS = {
  calma: { label: 'Calm', stiffness: 190, damping: 28, mass: 1 },
  elastico: { label: 'Elastic', stiffness: 430, damping: 17, mass: 1 },
  seco: { label: 'Snappy', stiffness: 820, damping: 48, mass: 1 },
} as const
export type FeelName = keyof typeof FEELS
export type SpringConfig = { stiffness: number; damping: number; mass: number }

// Una piel cambia acento, radios, tipografía de títulos y tinte del fondo sin tocar los bloques.
export const SKINS = {
  tacto: { label: 'Tacto', swatch: '#ff5b22' },
  cobalto: { label: 'Cobalto', swatch: '#2f5bff' },
  bosque: { label: 'Bosque', swatch: '#0e8f5b' },
  chicle: { label: 'Chicle', swatch: '#f0357f' },
  lima: { label: 'Lima', swatch: '#9bd10f' },
} as const
export type SkinName = keyof typeof SKINS

type Ctx = {
  feel: FeelName; setFeel: (f: FeelName) => void
  spring: { type: 'spring'; stiffness: number; damping: number; mass: number }
  springConfig: SpringConfig
  customSpring: SpringConfig | null; setCustomSpring: (s: SpringConfig | null) => void
  theme: 'claro' | 'oscuro'; toggleTheme: (origin?: { x: number; y: number }) => void
  skin: SkinName; setSkin: (s: SkinName) => void
  muted: boolean; toggleMuted: () => void
}
const FeelContext = createContext<Ctx | null>(null)

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const readStorage = (key: string) => { try { return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null } catch { return null } }
const writeStorage = (key: string, value: string) => { try { if (typeof window !== 'undefined') window.localStorage.setItem(key, value) } catch { /* almacenamiento no disponible */ } }

export function FeelProvider({ children }: { children: ReactNode }) {
  const [feel, setFeelName] = useState<FeelName>(() => { const f = readStorage('tacto-feel'); return f && f in FEELS ? (f as FeelName) : 'elastico' })
  const [theme, setTheme] = useState<'claro' | 'oscuro'>(() => readStorage('tacto-theme') === 'oscuro' ? 'oscuro' : 'claro')
  const [skin, setSkin] = useState<SkinName>('tacto')
  const [muted, setMuted] = useState(isMuted())
  const [customSpring, setCustomSpring] = useState<SpringConfig | null>(null)
  const setFeel = useCallback((f: FeelName) => { setFeelName(f); setCustomSpring(null) }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', theme === 'oscuro')
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = theme === 'oscuro' ? '#000000' : '#ffffff'
    writeStorage('tacto-theme', theme)
  }, [theme])
  useEffect(() => {
    document.documentElement.dataset.skin = skin
  }, [skin])
  useEffect(() => {
    document.documentElement.dataset.feel = feel
    writeStorage('tacto-feel', feel)
  }, [feel])

  const toggleTheme = useCallback((origin?: { x: number; y: number }) => {
    const root = document.documentElement
    const next = theme === 'claro' ? 'oscuro' : 'claro'
    const apply = () => {
      root.dataset.theme = next
      root.classList.toggle('dark', next === 'oscuro')
      const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      if (meta) meta.content = next === 'oscuro' ? '#000000' : '#ffffff'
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

  const value = useMemo<Ctx>(() => {
    const base = FEELS[feel in FEELS ? feel : 'elastico']
    const { stiffness, damping, mass } = customSpring
      ? { stiffness: clamp(customSpring.stiffness, 60, 1000), damping: clamp(customSpring.damping, 4, 80), mass: clamp(customSpring.mass, 0.3, 4) }
      : base
    return {
      feel, setFeel,
      spring: { type: 'spring', stiffness, damping, mass },
      springConfig: { stiffness, damping, mass },
      customSpring, setCustomSpring,
      theme, toggleTheme,
      skin, setSkin,
      muted, toggleMuted: () => setMuted((m) => { persistMuted(!m); return !m }),
    }
  }, [feel, setFeel, customSpring, theme, toggleTheme, skin, muted])

  return (
    <FeelContext.Provider value={value}>
      <MotionConfig reducedMotion="user" transition={value.spring}>{children}</MotionConfig>
    </FeelContext.Provider>
  )
}

// Sustituye el resorte para una parte del árbol sin tocar el ajuste global (por ejemplo, vistas previas).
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
