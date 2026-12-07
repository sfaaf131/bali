import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Header from './ui/Header'
import Footer from './ui/Footer'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import BlockPage from './pages/BlockPage'
import Sounds from './pages/Sounds'
import Docs from './pages/Docs'
import Pricing from './pages/Pricing'
import Changelog from './pages/Changelog'

export default function App() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/bloques" element={<Catalog />} />
          <Route path="/b/:slug" element={<BlockPage />} />
          <Route path="/sonidos" element={<Sounds />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="/precios" element={<Pricing />} />
          <Route path="/novedades" element={<Changelog />} />
          <Route path="*" element={<section className="wrap page"><h1 className="h1">No encontramos esa página</h1></section>} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
