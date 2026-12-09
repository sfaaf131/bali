// Auto-recovers once from stale hashed Vite chunks after a new deployment, with a 15s loop guard.
const KEY = 'tacto-chunk-reload'
const WINDOW_MS = 15_000

export function isChunkError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '')
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS|ChunkLoadError/i.test(msg)
}

export function reloadOnceForStaleChunk(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const last = Number(window.sessionStorage.getItem(KEY) ?? 0)
    const now = Date.now()
    if (Number.isFinite(last) && now - last < WINDOW_MS) return false
    window.sessionStorage.setItem(KEY, String(now))
  } catch {
    return false
  }
  window.location.reload()
  return true
}
