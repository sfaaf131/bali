import { useCallback, useState } from 'react'
import { applySpecPatch, compileIntentToSpec, validateSpec } from '../platform/compiler.ts'
import type { SpecPatch, TactoSpec } from '../platform/compiler.ts'

const KEY = 'tacto-projects-v1'
const MAX_PROJECTS = 20
const MAX_UNDO = 30

export type Project = { id: string; spec: TactoSpec }

export const seedSpec = () => compileIntentToSpec({ prompt: 'Panel de tesorería fintech con métricas en vivo y aprobaciones táctiles', name: 'Tesorería Fintech', archetype: 'dashboard', skin: 'tacto' })
export const newProjectId = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

const looksLikeSpec = (v: unknown): v is TactoSpec => {
  const s = v as TactoSpec | null
  return !!s && typeof s === 'object' && s.schemaVersion === '1.0.0' && Array.isArray(s.pages) && s.pages.length > 0 && Array.isArray(s.pages[0].sections) && !!s.dna && typeof s.dna === 'object' && typeof s.name === 'string'
}

export function loadProjects(): Project[] {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(KEY) : null
    if (raw) {
      const list = JSON.parse(raw)
      if (Array.isArray(list)) {
        const valid = list.filter((p): p is Project => !!p && typeof p.id === 'string' && looksLikeSpec(p.spec)).slice(0, MAX_PROJECTS)
        if (valid.length) return valid
      }
    }
  } catch { /* almacenamiento no disponible o JSON dañado */ }
  return [{ id: newProjectId(), spec: seedSpec() }]
}

export function saveProjects(list: Project[]) {
  try { if (typeof window !== 'undefined') window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_PROJECTS))) } catch { /* almacenamiento no disponible */ }
}

export function parseImportedSpec(raw: string, knownSlugs: Set<string>): { ok: true; spec: TactoSpec } | { ok: false; error: string } {
  if (typeof raw !== 'string' || raw.length > 200_000) return { ok: false, error: 'El archivo está vacío o supera los 200 KB.' }
  let value: unknown
  try { value = JSON.parse(raw) } catch { return { ok: false, error: 'El archivo no es JSON válido.' } }
  if (!looksLikeSpec(value)) return { ok: false, error: 'El JSON no es una TactoSpec v1 (falta schemaVersion, pages o dna).' }
  try {
    const result = validateSpec(value, knownSlugs)
    if (!result.valid) {
      const first = [...result.issues, ...result.dnaValidation.issues].find((i) => i.severity === 'error')
      return { ok: false, error: `La especificación no es válida: ${first?.message ?? 'revisa los errores.'}` }
    }
  } catch { return { ok: false, error: 'La especificación no tiene la estructura esperada.' } }
  return { ok: true, spec: value }
}

type History = { past: TactoSpec[]; present: TactoSpec; future: TactoSpec[]; key: string | null }

export function useSpecHistory(initial: TactoSpec) {
  const [history, setHistory] = useState<History>({ past: [], present: initial, future: [], key: null })
  const push = (h: History, next: TactoSpec, key: string | null): History => (key !== null && key === h.key
    ? { ...h, present: next, future: [] }
    : { past: [...h.past, h.present].slice(-MAX_UNDO), present: next, future: [], key })
  const apply = useCallback((patch: SpecPatch, key: string | null = null) => setHistory((h) => push(h, applySpecPatch(h.present, patch), key)), [])
  const replace = useCallback((next: TactoSpec, key: string | null = null) => setHistory((h) => push(h, next, key)), [])
  const reset = useCallback((spec: TactoSpec) => setHistory({ past: [], present: spec, future: [], key: null }), [])
  const undo = useCallback(() => setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], key: null } : h)), [])
  const redo = useCallback(() => setHistory((h) => (h.future.length ? { past: [...h.past, h.present].slice(-MAX_UNDO), present: h.future[0], future: h.future.slice(1), key: null } : h)), [])
  return { spec: history.present, apply, replace, reset, undo, redo, canUndo: history.past.length > 0, canRedo: history.future.length > 0 }
}
