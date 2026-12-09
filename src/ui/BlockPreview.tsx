import { Component, Suspense, lazy, useState, type ReactNode } from 'react'
import type { Block, BlockModule } from '../blocks'

type BoundaryProps = { children: ReactNode; onRetry: (error: unknown) => void }
type BoundaryState = { failure: { error: unknown } | null }

class PreviewBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failure: null }

  static getDerivedStateFromError(error: unknown) { return { failure: { error } } }

  retry = () => {
    if (!this.state.failure) return
    this.props.onRetry(this.state.failure.error)
    this.setState({ failure: null })
  }

  render() {
    if (!this.state.failure) return this.props.children
    return (
      <div className="center-note">
        <p role="alert">No se pudo cargar la vista previa.</p>
        <button type="button" className="btn btn-sm" onClick={this.retry}>Reintentar</button>
      </div>
    )
  }
}

function loadPreview(block: Block, url?: string) {
  return lazy(async () => {
    // Los bloques propios necesitan blocks.css antes de pintarse; se carga en paralelo y solo cuando hace falta.
    const [module] = await Promise.all([url ? import(/* @vite-ignore */ url) as Promise<BlockModule> : block.load(), block.dir ? null : import('../blocks/blocks.css')])
    return { default: module[block.exportName ?? 'default'] }
  })
}

const previews = new WeakMap<Block, ReturnType<typeof loadPreview>>()
let retries = 0

function retryUrl(error: unknown) {
  // El navegador puede guardar el fallo de importación para esa URL.
  const href = error instanceof TypeError && error.message.match(/^(?:Failed to fetch dynamically imported module|error loading dynamically imported module): (\S+)$/i)?.[1]
  if (!href || !URL.canParse(href)) return
  const url = new URL(href)
  if (url.origin !== window.location.origin) return
  url.searchParams.set('preview-retry', String(++retries))
  return url.href
}

export default function BlockPreview({ block, children }: { block: Block; children: (Demo: BlockModule[string]) => ReactNode }) {
  const [Demo, setDemo] = useState(() => {
    const preview = previews.get(block) ?? loadPreview(block)
    previews.set(block, preview)
    return preview
  })
  const retry = (error: unknown) => {
    const preview = loadPreview(block, retryUrl(error))
    previews.set(block, preview)
    setDemo(preview)
  }
  return <PreviewBoundary onRetry={retry}><Suspense fallback={<span className="preview-wait" role="status" aria-label="Cargando bloque" />}>{children(Demo)}</Suspense></PreviewBoundary>
}
