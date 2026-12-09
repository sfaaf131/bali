import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { IcoMenu as Menu, IcoMoon as Moon, IcoSearch as Search, IcoSun as Sun, IcoClose as X } from './icons'
import { useFeel } from '../lib/feel'
import { site } from '../lib/site'
import Palette from './Palette'

const nav = [['/bloques', 'Bloques'], ['/docs', 'Docs'], ['/open-source', 'Open source']]

function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Tacto, inicio">
      <motion.span className="logo-mark" whileHover={{ rotate: 90 }} whileTap={{ scale: 0.85 }}><i /></motion.span>
      tacto
    </Link>
  )
}

export default function Header() {
  const { theme, toggleTheme } = useFeel()
  const [open, setOpen] = useState(false)
  const [openedAtPath, setOpenedAtPath] = useState<string | null>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  const navOpen = openedAtPath === pathname
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o) } }
    const scroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('keydown', key); window.addEventListener('scroll', scroll, { passive: true })
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('scroll', scroll) }
  }, [])
  useEffect(() => {
    if (!navOpen) return
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpenedAtPath(null); toggleRef.current?.focus() } }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [navOpen])
  return (
    <>
      <header className="header" data-scrolled={scrolled}>
        <div className="header-in">
          <Logo />
          <nav className="nav" aria-label="Principal">
            {nav.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          </nav>
          <button type="button" className="search" aria-label="Buscar bloques Ctrl K" onClick={() => setOpen(true)}>
            <Search size={14} /> <span>Buscar bloques</span> <kbd>Ctrl K</kbd>
          </button>
          <div className="header-tools">
            <button type="button" className="tool" aria-label={theme === 'claro' ? 'Tema oscuro' : 'Tema claro'} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 }) }}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={theme} style={{ display: 'grid', placeItems: 'center' }} initial={{ opacity: 0, rotate: -35, scale: 0.72 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 35, scale: 0.72 }} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
                  {theme === 'claro' ? <Moon size={16} /> : <Sun size={16} />}
                </motion.span>
              </AnimatePresence>
            </button>
            <a href={site.repo} target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub" className="tool"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.17c-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg></a>
            <button type="button" ref={toggleRef} className="tool nav-toggle" aria-label={navOpen ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={navOpen} aria-controls="mobile-nav" onClick={() => { setOpenedAtPath(navOpen ? null : pathname) }}>{navOpen ? <X size={17} /> : <Menu size={17} />}</button>
          </div>
        </div>
      </header>
      {navOpen && <div className="mobile-nav-veil" aria-hidden="true" onClick={() => setOpenedAtPath(null)} />}
      <AnimatePresence>
        {navOpen && (
          <motion.nav
            id="mobile-nav" className="mobile-nav" aria-label="Navegación móvil"
            initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
          >
            {nav.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          </motion.nav>
        )}
      </AnimatePresence>
      <Palette open={open} onClose={() => setOpen(false)} />
    </>
  )
}
