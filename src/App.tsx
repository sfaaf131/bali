import { Component, lazy, Suspense, useEffect, useRef, type ComponentType, type ReactNode } from 'react'
import { Link, matchRoutes, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './ui/Header'
import { blocks, bySlug } from './blocks'
import Footer from './ui/Footer'
import SmoothScroll from './ui/SmoothScroll'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import { isChunkError, reloadOnceForStaleChunk } from './lib/chunkReload'
import { aliasByPath, blockRouteMeta, normalizePathname, notFoundMeta, routeAliases, staticPageMeta, type RouteAlias } from './lib/routes'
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

function AliasRedirect({ target, hash, preserveSearch }: RouteAlias) {
  const { search } = useLocation()
  return <Navigate to={`${target}${preserveSearch ? search : ''}${hash ?? ''}`} replace />
}

function NotFoundPage() {
  return (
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
  )
}

const CANONICAL = site.url

const pageMeta = staticPageMeta(blocks.length)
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
  const cleanPath = normalizePathname(pathname)
  const blockMatch = matchRoutes(blockRoute, cleanPath)?.[0]
  const matchedBlock = blockMatch ? bySlug(blockMatch.params.slug) : undefined
  const page = matchRoutes(pageMeta, cleanPath)?.[0]?.route as { path: string; title: string; description: string } | undefined
  const alias = aliasByPath[cleanPath]
  const canonicalBlock = matchedBlock && cleanPath === `/b/${matchedBlock.slug}` ? matchedBlock : undefined
  const canonicalPage = page && cleanPath === page.path ? page : undefined
  const canonicalAlias = alias && !canonicalBlock && !canonicalPage ? alias : undefined
  const aliasCaseMismatch = !alias && routeAliases.some((entry) => entry.path.toLowerCase() === cleanPath.toLowerCase())
  const known = !!(canonicalBlock || canonicalPage || canonicalAlias)
  const forceNotFound = !known && !!(matchedBlock || page || aliasCaseMismatch)
  const aliasTargetPage = canonicalAlias ? pageMeta.find((entry) => entry.path === canonicalAlias.target) : undefined
  const title = canonicalBlock ? blockRouteMeta(canonicalBlock).title : canonicalPage ? canonicalPage.title : aliasTargetPage ? aliasTargetPage.title : notFoundMeta.title
  const description = canonicalBlock ? blockRouteMeta(canonicalBlock).description : canonicalPage ? canonicalPage.description : aliasTargetPage ? aliasTargetPage.description : notFoundMeta.description
  const canonicalPath = canonicalBlock ? `/b/${canonicalBlock.slug}` : canonicalPage ? canonicalPage.path : canonicalAlias ? canonicalAlias.target : null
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
    document.title = title
    syncMeta('name', 'description', description)
    syncMeta('property', 'og:title', title)
    syncMeta('property', 'og:description', description)
    syncMeta('property', 'og:url', `${CANONICAL}${canonicalPath ?? '/404'}`)
    syncMeta('name', 'twitter:title', title)
    syncMeta('name', 'twitter:description', description)
    syncMeta('name', 'robots', known ? 'index,follow' : 'noindex,follow')
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    if (known && canonicalPath) canonical.href = `${CANONICAL}${canonicalPath}`
    else canonical.remove()
  }, [pathname, title, description, known, canonicalPath])

  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <SmoothScroll />
      <Header />
      <main id="content" tabIndex={-1}>
        <RouteBoundary key={pathname}>
          <Suspense fallback={<div className="page-wait" role="status" aria-live="polite"><span className="page-wait-spinner" aria-hidden="true" /><span className="sr-only">Loading page…</span></div>}>
            {forceNotFound ? <NotFoundPage /> : (
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/blocks" element={<Catalog />} />
                <Route path="/b/:slug" element={<BlockPage />} />
                <Route path="/docs" element={<Docs />} />
                <Route path="/changelog" element={<Changelog />} />
                <Route path="/cloud" element={<Cloud />} />
                {routeAliases.map((aliasRoute) => <Route key={aliasRoute.path} path={aliasRoute.path} element={<AliasRedirect {...aliasRoute} />} />)}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            )}
          </Suspense>
        </RouteBoundary>
      </main>
      <Footer />
    </>
  )
}
