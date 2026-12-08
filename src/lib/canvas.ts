import { useEffect, useRef } from 'react'

export type Frame = { ctx: CanvasRenderingContext2D; w: number; h: number; t: number; pointer: { x: number; y: number; in: boolean }; css: (name: string) => string }

// Lienzo que se ajusta a su contenedor, se pausa fuera de pantalla y respeta el movimiento reducido.
export function useCanvas(draw: (f: Frame) => void) {
  const ref = useRef<HTMLCanvasElement>(null)
  const fn = useRef(draw)
  useEffect(() => { fn.current = draw })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ctx = el.getContext('2d')
    if (!ctx) return
    const pointer = { x: -999, y: -999, in: false }
    const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
    let still = mq?.matches ?? false
    let raf = 0, visible = false, w = 0, h = 0
    const styles = getComputedStyle(el)
    const css = (n: string) => styles.getPropertyValue(n).trim()
    const size = () => {
      const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2)
      w = r.width; h = r.height; el.width = w * d; el.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0)
    }
    const tick = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      fn.current({ ctx, w, h, t: still ? 0 : t / 1000, pointer, css })
      if (visible && !still) raf = requestAnimationFrame(tick)
    }
    const onMotion = (e: MediaQueryListEvent) => {
      still = e.matches
      cancelAnimationFrame(raf)
      if (visible) raf = requestAnimationFrame(tick)
    }
    const ro = new ResizeObserver(() => { size(); if (still) tick(0) })
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting; cancelAnimationFrame(raf)
      if (visible) raf = requestAnimationFrame(tick)
    })
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.in = true }
    const leave = () => { pointer.in = false; pointer.x = pointer.y = -999 }
    size(); ro.observe(el); io.observe(el); mq?.addEventListener('change', onMotion)
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mq?.removeEventListener('change', onMotion); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [])
  return ref
}
