import type { KeyboardEvent } from 'react'

// WAI-ARIA roving tabindex arrow-key navigation for tablist and radiogroup controls.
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
