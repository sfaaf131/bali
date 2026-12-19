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
      const find = () => (id ? (document.getElementById(id) ?? document.getElementById(legacyHashes[id] ?? '')) : null)
      const jump = (target: HTMLElement) => {
        if (instance) {
          // Lazy routes grow the page after Lenis last measured it; refresh before clamping the target.
          instance.resize()
          instance.scrollTo(target, { offset: -90 })
        } else target.scrollIntoView()
      }
      const target = find()
      if (target) { jump(target); return }
      if (!id) return
      // Lazy routes (for example /docs) mount their sections after navigation; wait for the anchor.
      let done = false
      let timer: number | undefined
      const observer = new MutationObserver(() => {
        const el = find()
        if (!el || done) return
        done = true
        observer.disconnect()
        clearTimeout(timer)
        jump(el)
      })
      timer = window.setTimeout(() => observer.disconnect(), 5000)
      observer.observe(document.getElementById('content') ?? document.body, { childList: true, subtree: true })
      return () => { observer.disconnect(); clearTimeout(timer) }
    }
    if (instance) instance.scrollTo(0, { immediate: true })
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}
