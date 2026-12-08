import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './ui/Header'
import { blocks } from './blocks'
import Footer from './ui/Footer'
import Home from './pages/Home'
import { useFeel } from './lib/feel'
const Catalog = lazy(() => import('./pages/Catalog'))
const BlockPage = lazy(() => import('./pages/BlockPage'))
const Sounds = lazy(() => import('./pages/Sounds'))
const Docs = lazy(() => import('./pages/Docs'))
const OpenSource = lazy(() => import('./pages/OpenSource'))
const Changelog = lazy(() => import('./pages/Changelog'))
const Lab = lazy(() => import('./pages/Lab'))
const DnaStudio = lazy(() => import('./pages/DnaStudio'))
const CreateStudio = lazy(() => import('./pages/CreateStudio'))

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

const pageTitles: [RegExp, string][] = [
  [/^\/$/, 'Tacto — bloques React open source para agentes de código'],
  [/^\/bloques/, 'Bloques — Tacto'],
  [/^\/create/, 'Tacto Create — Tacto'],
  [/^\/lab/, 'Tacto Lab — Tacto'],
  [/^\/dna/, 'Tacto DNA y MCP — Tacto'],
  [/^\/sonidos/, 'Sonidos — Tacto'],
  [/^\/docs/, 'Documentación — Tacto'],
  [/^\/open-source/, 'Open source — Tacto'],
  [/^\/novedades/, 'Novedades — Tacto'],
]

export default function App() {
  const { pathname, hash } = useLocation()
  const { theme } = useFeel()
  useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'oscuro') }, [theme])
  useEffect(() => {
    if (hash) {
      let id = hash.slice(1)
      try { id = decodeURIComponent(id) } catch { /* hash malformado */ }
      if (id) document.getElementById(id)?.scrollIntoView()
    } else window.scrollTo(0, 0)
  }, [pathname, hash])
  useEffect(() => {
    const block = pathname.startsWith('/b/') ? blocks.find((b) => b.slug === pathname.split('/')[2]) : undefined
    const title = block ? `${block.name} — Tacto` : pageTitles.find(([re]) => re.test(pathname))?.[1] ?? 'Página no encontrada — Tacto'
    document.title = title
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <Header />
      <main id="contenido" tabIndex={-1}>
        <RouteBoundary key={pathname}>
          <Suspense fallback={<div className="page-wait" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/bloques" element={<Catalog />} />
              <Route path="/b/:slug" element={<BlockPage />} />
              <Route path="/lab" element={<Lab />} />
              <Route path="/dna" element={<DnaStudio />} />
              <Route path="/create" element={<CreateStudio />} />
              <Route path="/sonidos" element={<Sounds />} />
              <Route path="/docs" element={<Docs />} />
              <Route path="/open-source" element={<OpenSource />} />
              <Route path="/precios" element={<Navigate to="/open-source" replace />} />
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
