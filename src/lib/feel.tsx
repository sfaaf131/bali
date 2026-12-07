import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { isMuted, setMuted as persistMuted } from './sound'

// Un solo ajuste decide cómo se mueve toda la interfaz.
export const FEELS = {
  calma: { label: 'Calma', stiffness: 190, damping: 28, mass: 1 },
  elastico: { label: 'Elástico', stiffness: 430, damping: 17, mass: 1 },
  seco: { label: 'Seco', stiffness: 820, damping: 48, mass: 1 },
} as const
export type FeelName = keyof typeof FEELS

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
  theme: 'claro' | 'oscuro'; toggleTheme: () => void
  skin: SkinName; setSkin: (s: SkinName) => void
  muted: boolean; toggleMuted: () => void
}
const FeelContext = createContext<Ctx | null>(null)

export function FeelProvider({ children }: { children: ReactNode }) {
  const [feel, setFeel] = useState<FeelName>(() => (localStorage.getItem('tacto-feel') as FeelName) || 'elastico')
  const [theme, setTheme] = useState<'claro' | 'oscuro'>(() => (localStorage.getItem('tacto-theme') as 'claro' | 'oscuro') || 'claro')
  const [skin, setSkin] = useState<SkinName>(() => { const s = localStorage.getItem('tacto-skin') as SkinName; return s in SKINS ? s : 'tacto' })
  const [muted, setMuted] = useState(isMuted())

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('tacto-theme', theme)
  }, [theme])
  useEffect(() => {
    document.documentElement.dataset.skin = skin
    localStorage.setItem('tacto-skin', skin)
  }, [skin])
  useEffect(() => {
    document.documentElement.dataset.feel = feel
    localStorage.setItem('tacto-feel', feel)
  }, [feel])

  const value = useMemo<Ctx>(() => {
    const { stiffness, damping, mass } = FEELS[feel in FEELS ? feel : 'elastico']
    return {
      feel, setFeel,
      spring: { type: 'spring', stiffness, damping, mass },
      theme, toggleTheme: () => setTheme((t) => (t === 'claro' ? 'oscuro' : 'claro')),
      skin, setSkin,
      muted, toggleMuted: () => setMuted((m) => { persistMuted(!m); return !m }),
    }
  }, [feel, theme, skin, muted])

  return (
    <FeelContext.Provider value={value}>
      <MotionConfig reducedMotion="user" transition={value.spring}>{children}</MotionConfig>
    </FeelContext.Provider>
  )
}

export function useFeel() {
  const c = useContext(FeelContext)
  if (!c) throw new Error('useFeel necesita <FeelProvider>')
  return c
}
