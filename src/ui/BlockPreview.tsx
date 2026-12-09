import { Component, Suspense, lazy, useState, type ReactNode } from 'react'
import type { Block, BlockModule } from '../blocks'
import { isChunkError, reloadOnceForStaleChunk } from '../lib/chunkReload'

type BoundaryProps = { children: ReactNode; onRetry: (error: unknown) => void }
type BoundaryState = { failure: { error: unknown } | null }

class PreviewBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failure: null }

  static getDerivedStateFromError(error: unknown) { return { failure: { error } } }

  componentDidCatch(error: unknown) {
    if (isChunkError(error)) reloadOnceForStaleChunk()
  }

  retry = () => {
    if (!this.state.failure) return
    this.props.onRetry(this.state.failure.error)
    this.setState({ failure: null })
  }

  render() {
    if (!this.state.failure) return this.props.children
    return (
      <div className="center-note">
        <p role="alert">Could not load preview.</p>
        <button type="button" className="btn btn-sm" onClick={this.retry}>Retry</button>
      </div>
    )
  }
}

function loadPreview(block: Block, url?: string) {
  return lazy(async () => {
    // Own blocks require blocks.css before first paint; load it in parallel on demand.
    const [module] = await Promise.all([url ? import(/* @vite-ignore */ url) as Promise<BlockModule> : block.load(), block.dir ? null : import('../blocks/blocks.css')])
    return { default: module[block.exportName ?? 'default'] }
  })
}

const previews = new WeakMap<Block, ReturnType<typeof loadPreview>>()
let retries = 0

function retryUrl(error: unknown) {
  // Browsers may cache failed dynamic imports; bust same-origin URLs when exposed in the error message.
  const href = error instanceof TypeError && error.message.match(/(?:Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed)(?::\s*(\S+))?/i)?.[1]
  if (!href || !URL.canParse(href)) return
  const url = new URL(href)
  if (url.origin !== window.location.origin) return
  url.searchParams.set('preview-retry', String(++retries))
  return url.href
}

export default function BlockPreview({ block, children }: { block: Block; children: (Demo: BlockModule[string]) => ReactNode }) {
  const [attempt, setAttempt] = useState(0)
  const [Demo, setDemo] = useState(() => {
    const preview = previews.get(block) ?? loadPreview(block)
    previews.set(block, preview)
    return preview
  })
  const retry = (error: unknown) => {
    const url = retryUrl(error)
    if (!url) previews.delete(block)
    const preview = loadPreview(block, url)
    previews.set(block, preview)
    setDemo(preview)
    setAttempt((n) => n + 1)
  }
  return <PreviewBoundary key={attempt} onRetry={retry}><Suspense fallback={<span className="preview-wait" role="status" aria-label="Loading block" />}>{children(Demo)}</Suspense></PreviewBoundary>
}
