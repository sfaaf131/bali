import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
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

const pageTitles: [RegExp, string][] = [
  [/^\/$/, 'Tacto — bloques React open source para agentes de código'],
  [/^\/bloques/, 'Bloques — Tacto'],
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
    if (hash) document.querySelector(hash)?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  useEffect(() => {
    const block = pathname.startsWith('/b/') ? blocks.find((b) => b.slug === pathname.split('/')[2]) : undefined
    const title = block ? `${block.name} — Tacto` : pageTitles.find(([re]) => re.test(pathname))?.[1] ?? 'Página no encontrada — Tacto'
    document.title = title
  }, [pathname])

  return (
    <>
      <Header />
      <main>
        <Suspense fallback={<div className="page-wait" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/bloques" element={<Catalog />} />
          <Route path="/b/:slug" element={<BlockPage />} />
          <Route path="/sonidos" element={<Sounds />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="/open-source" element={<OpenSource />} />
          <Route path="/precios" element={<Navigate to="/open-source" replace />} />
          <Route path="/novedades" element={<Changelog />} />
          <Route path="*" element={<section className="wrap page"><h1 className="h1">No encontramos esa página</h1></section>} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  )
}
