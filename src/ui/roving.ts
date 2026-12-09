import type { KeyboardEvent } from 'react'

// Navegación con flechas para tablist y radiogroup: mueve selección y foco a la vez (roving tabindex).
export function onRovingKey<T extends string>(e: KeyboardEvent<HTMLElement>, keys: readonly T[], current: T, select: (next: T) => void) {
  const at = keys.indexOf(current)
  let next: T | undefined
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = keys[(at + 1) % keys.length]
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = keys[(at - 1 + keys.length) % keys.length]
  else if (e.key === 'Home') next = keys[0]
  else if (e.key === 'End') next = keys[keys.length - 1]
  if (!next) return
  e.preventDefault()
  select(next)
  const buttons = e.currentTarget.parentElement?.querySelectorAll('button')
  buttons?.[keys.indexOf(next)]?.focus()
}
