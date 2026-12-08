import { useMemo, useSyncExternalStore } from 'react'

export const DEFAULT_LAB = ['tactile-dial', 'morph-pill', 'prompt-box', 'split-diff-scrubber']
const KEY = 'tacto-lab-blocks'
const MAX = 12

const listeners = new Set<() => void>()
let cache: string[] | null = null

const clean = (value: unknown): string[] => {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((v): v is string => typeof v === 'string' && v.length > 0))].slice(0, MAX)
}

function load(): string[] {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(KEY) : null
    if (raw) return clean(JSON.parse(raw))
  } catch { /* almacenamiento no disponible o JSON dañado */ }
  return [...DEFAULT_LAB]
}

export function getLabSlugs(): string[] {
  cache ??= load()
  return cache
}

export function setLabSlugs(slugs: string[]) {
  cache = clean(slugs)
  try { if (typeof window !== 'undefined') window.localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* almacenamiento no disponible */ }
  listeners.forEach((fn) => fn())
}

export const addLabSlug = (slug: string) => { if (!getLabSlugs().includes(slug)) setLabSlugs([...getLabSlugs(), slug]) }
export const removeLabSlug = (slug: string) => setLabSlugs(getLabSlugs().filter((s) => s !== slug))
export const toggleLabSlug = (slug: string) => (getLabSlugs().includes(slug) ? removeLabSlug(slug) : addLabSlug(slug))

function subscribe(fn: () => void) {
  listeners.add(fn)
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { cache = null; fn() } }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(fn)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}

export function useLabSlugs() {
  const slugs = useSyncExternalStore(subscribe, getLabSlugs, () => DEFAULT_LAB)
  const actions = useMemo(() => ({
    add: addLabSlug, remove: removeLabSlug, toggle: toggleLabSlug, set: setLabSlugs,
    reset: () => setLabSlugs(DEFAULT_LAB),
  }), [])
  return [slugs, actions] as const
}
