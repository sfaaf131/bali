import { Component, lazy, Suspense, useEffect, useRef, type ComponentType, type ReactNode } from 'react'
import { Link, matchRoutes, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './ui/Header'
import { blocks, bySlug } from './blocks'
import Footer from './ui/Footer'
import SmoothScroll from './ui/SmoothScroll'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import { isChunkError, reloadOnceForStaleChunk } from './lib/chunkReload'
import { site } from './lib/site'

function lazyRoute<T extends ComponentType>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    load().catch((error: unknown) => {
      if (isChunkError(error) && reloadOnceForStaleChunk()) return new Promise<never>(() => {})
      throw error
    }),
  )
}

const BlockPage = lazyRoute(() => import('./pages/BlockPage'))
const Docs = lazyRoute(() => import('./pages/Docs'))
const Changelog = lazyRoute(() => import('./pages/Changelog'))
const Cloud = lazyRoute(() => import('./pages/Cloud'))

class RouteBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state: { error: unknown } = { error: null }
  static getDerivedStateFromError(error: unknown) { return { error } }
  componentDidCatch(error: unknown) {
    if (isChunkError(error)) reloadOnceForStaleChunk()
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <section className="wrap page not-found">
        <h1 className="h1">Something went wrong loading this view</h1>
        <p className="muted">You can reload the page or head back to the catalog.</p>
        <div className="hero-actions">
          <button type="button" className="btn btn-solid" onClick={() => window.location.reload()}>Reload</button>
          <Link to="/blocks" className="btn">Browse blocks</Link>
        </div>
      </section>
    )
  }
}

function RedirectWithSearch({ to }: { to: string }) {
  const { search } = useLocation()
  return <Navigate to={`${to}${search}`} replace />
}

const CANONICAL = site.url

const pageMeta = [
  { path: '/', title: 'Tacto — Open-source React blocks for coding agents', description: `${blocks.length} open-source React blocks and a unified motion system your coding agent can install.` },
  { path: '/blocks', title: 'Blocks — Tacto', description: `Full catalog of ${blocks.length} interactive React blocks with live previews and CLI & MCP installation.` },
  { path: '/docs', title: 'Documentation — Tacto', description: 'Install blocks via CLI in seconds, connect your coding agent over MCP, and audit every file.' },
  { path: '/changelog', title: 'Changelog — Tacto', description: 'Tacto release history: new blocks, motion system updates, and registry security improvements.' },
  { path: '/cloud', title: 'Tacto Cloud — Optional saved specs', description: 'Optional Tacto Cloud accounts for private saved design specs, credits, and managed-generation billing foundations.' },
]
const blockRoute = [{ path: '/b/:slug' }]

function syncMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  if (el.content !== content) el.content = content
}

export default function App() {
  const { pathname } = useLocation()
  const initialPath = useRef(true)
  useEffect(() => {
    if (initialPath.current) { initialPath.current = false; return }
    const content = document.getElementById('content')
    if (!content) return
    let done = false
    const focusHeading = () => {
      if (done) return
      const heading = content.querySelector<HTMLElement>('h1')
      if (!heading) return
      done = true
      observer.disconnect()
      clearTimeout(fallback)
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
    const observer = new MutationObserver(focusHeading)
    const fallback = window.setTimeout(() => {
      observer.disconnect()
      if (!done) content.focus({ preventScroll: true })
    }, 2000)
    observer.observe(content, { childList: true, subtree: true })
    focusHeading()
    return () => { observer.disconnect(); clearTimeout(fallback) }
  }, [pathname])
  useEffect(() => {
    const blockMatch = matchRoutes(blockRoute, pathname)?.[0]
    const block = blockMatch ? bySlug(blockMatch.params.slug) : undefined
    const page = matchRoutes(pageMeta, pathname)?.[0]?.route
    const known = !!block || !!page
    const title = block ? `${block.name} — Tacto` : page?.title ?? 'Page not found — Tacto'
    const description = block ? block.desc : page?.description ?? 'The page you are looking for does not exist on Tacto.'
    document.title = title
    syncMeta('name', 'description', description)
    syncMeta('property', 'og:title', title)
    syncMeta('property', 'og:description', description)
    syncMeta('property', 'og:url', `${CANONICAL}${pathname}`)
    syncMeta('name', 'twitter:title', title)
    syncMeta('name', 'twitter:description', description)
    syncMeta('name', 'robots', known ? 'index,follow' : 'noindex,follow')
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    if (known) canonical.href = `${CANONICAL}${pathname}`
    else canonical.remove()
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <SmoothScroll />
      <Header />
      <main id="content" tabIndex={-1}>
        <RouteBoundary key={pathname}>
          <Suspense fallback={<div className="page-wait" role="status" aria-live="polite"><span className="sr-only">Loading page…</span></div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/blocks" element={<Catalog />} />
              <Route path="/bloques" element={<RedirectWithSearch to="/blocks" />} />
              <Route path="/b/:slug" element={<BlockPage />} />
              <Route path="/lab" element={<Navigate to="/blocks" replace />} />
              <Route path="/sonidos" element={<Navigate to="/blocks" replace />} />
              <Route path="/docs" element={<Docs />} />
              <Route path="/open-source" element={<Navigate to="/docs#privacy" replace />} />
              <Route path="/precios" element={<Navigate to="/docs#privacy" replace />} />
              <Route path="/changelog" element={<Changelog />} />
              <Route path="/cloud" element={<Cloud />} />
              <Route path="/novedades" element={<Navigate to="/changelog" replace />} />
              <Route path="*" element={
                <section className="wrap page not-found">
                  <span className="tag">404</span>
                  <h1 className="h1">Page not found</h1>
                  <p className="muted">This link may have changed. Explore the full catalog or head back home.</p>
                  <div className="hero-actions">
                    <Link to="/blocks" className="btn btn-solid">Explore blocks</Link>
                    <Link to="/" className="btn">Go home</Link>
                    <Link to="/docs" className="btn btn-quiet">Documentation</Link>
                  </div>
                </section>
              } />
            </Routes>
          </Suspense>
        </RouteBoundary>
      </main>
      <Footer />
    </>
  )
}
