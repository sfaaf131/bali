import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import Lenis from 'lenis'

const legacyHashes: Record<string, string> = {
  inicio: 'start',
  agentes: 'agents',
  movimiento: 'motion',
  tema: 'theme',
  privacidad: 'privacy',
  licencia: 'license',
}

export default function SmoothScroll() {
  const { pathname, hash } = useLocation()
  const lenis = useRef<Lenis | null>(null)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      if (media.matches) {
        lenis.current?.destroy()
        lenis.current = null
      } else if (!lenis.current) {
        lenis.current = new Lenis({ lerp: 0.095, duration: 1.05, smoothWheel: true, wheelMultiplier: 1, syncTouch: false, overscroll: false, autoRaf: true })
      }
    }
    sync()
    media.addEventListener('change', sync)
    return () => { media.removeEventListener('change', sync); lenis.current?.destroy(); lenis.current = null }
  }, [])
  useEffect(() => {
    const instance = lenis.current
    if (hash) {
      let id = hash.slice(1)
      try { id = decodeURIComponent(id) } catch { /* malformed hash */ }
      const target = id ? (document.getElementById(id) ?? document.getElementById(legacyHashes[id] ?? '')) : null
      if (!target) return
      if (instance) instance.scrollTo(target, { offset: -90 })
      else target.scrollIntoView()
    } else if (instance) instance.scrollTo(0, { immediate: true })
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}
