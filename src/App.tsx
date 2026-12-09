import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './ui/Header'
import { blocks } from './blocks'
import Footer from './ui/Footer'
import SmoothScroll from './ui/SmoothScroll'
import Home from './pages/Home'
import { useFeel } from './lib/feel'
const Catalog = lazy(() => import('./pages/Catalog'))
const BlockPage = lazy(() => import('./pages/BlockPage'))
const Docs = lazy(() => import('./pages/Docs'))
const Changelog = lazy(() => import('./pages/Changelog'))

class RouteBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <section className="wrap page not-found">
        <h1 className="h1">Algo salió mal al cargar esta vista</h1>
        <p className="muted">Puedes reintentar o volver al catálogo mientras revisamos el problema.</p>
        <div className="hero-actions">
          <button type="button" className="btn btn-solid" onClick={() => this.setState({ error: false })}>Reintentar</button>
          <Link to="/bloques" className="btn">Ver bloques</Link>
        </div>
      </section>
    )
  }
}

const CANONICAL = 'https://bali-six-ebon.vercel.app'

const pageMeta: [RegExp, string, string][] = [
  [/^\/$/, 'Tacto — bloques React open source para agentes de código', '122 bloques React open source y un sistema de movimiento que tu agente de código puede instalar.'],
  [/^\/bloques/, 'Bloques — Tacto', 'Catálogo completo de los 122 bloques React interactivos de Tacto, con vista previa en vivo e instalación por CLI y MCP.'],
  [/^\/docs/, 'Documentación — Tacto', 'Instala bloques por CLI en segundos, conecta tu agente por MCP y audita la seguridad de cada archivo.'],
  [/^\/novedades/, 'Novedades — Tacto', 'Historial de versiones de Tacto: nuevos bloques, sistema de movimiento y mejoras del registro.'],
]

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
  const { theme } = useFeel()
  useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'oscuro') }, [theme])
  useEffect(() => {
    const isBlockRoute = pathname.startsWith('/b/')
    const block = isBlockRoute ? blocks.find((b) => b.slug === pathname.split('/')[2]) : undefined
    const page = pageMeta.find(([re]) => re.test(pathname))
    const known = !!block || !!page || /^\/(lab|sonidos|open-source|precios)/.test(pathname)
    const title = block ? `${block.name} — Tacto` : page?.[1] ?? 'Página no encontrada — Tacto'
    const description = block ? block.desc : page?.[2] ?? 'La página que buscas no existe en Tacto.'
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
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <SmoothScroll />
      <Header />
      <main id="contenido" tabIndex={-1}>
        <RouteBoundary key={pathname}>
          <Suspense fallback={<div className="page-wait" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/bloques" element={<Catalog />} />
              <Route path="/b/:slug" element={<BlockPage />} />
              <Route path="/lab" element={<Navigate to="/bloques" replace />} />
              <Route path="/sonidos" element={<Navigate to="/bloques" replace />} />
              <Route path="/docs" element={<Docs />} />
              <Route path="/open-source" element={<Navigate to="/docs#privacidad" replace />} />
              <Route path="/precios" element={<Navigate to="/docs#privacidad" replace />} />
              <Route path="/novedades" element={<Changelog />} />
              <Route path="*" element={
                <section className="wrap page not-found">
                  <span className="tag">404</span>
                  <h1 className="h1">No encontramos esa página</h1>
                  <p className="muted">El enlace puede haber cambiado. Explora el catálogo completo o vuelve al inicio.</p>
                  <div className="hero-actions">
                    <Link to="/bloques" className="btn btn-solid">Explorar bloques</Link>
                    <Link to="/" className="btn">Ir al inicio</Link>
                    <Link to="/docs" className="btn btn-quiet">Documentación</Link>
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
