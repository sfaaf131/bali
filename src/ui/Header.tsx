import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { GitBranch, Menu, Moon, Search, Sun, Volume2, VolumeX, X } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { useLabSlugs } from '../lib/lab'
import { play } from '../lib/sound'
import { site } from '../lib/site'
import Palette from './Palette'
import { SkinPicker } from './bits'

const nav = [['/bloques', 'Bloques'], ['/create', 'Create'], ['/lab', 'Lab'], ['/dna', 'DNA'], ['/sonidos', 'Sonidos'], ['/docs', 'Docs']]
const mobileNav = [...nav, ['/open-source', 'Open source']]

function Logo() {
  return (
    <Link to="/" className="logo" title="Tacto, inicio">
      <motion.span className="logo-mark" whileHover={{ rotate: 90 }} whileTap={{ scale: 0.85 }}><i /></motion.span>
      tacto<span className="logo-ver" aria-hidden="true">2.0</span>
    </Link>
  )
}

export default function Header() {
  const { theme, toggleTheme, muted, toggleMuted } = useFeel()
  const [open, setOpen] = useState(false)
  const [openedAtPath, setOpenedAtPath] = useState<string | null>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  const navOpen = openedAtPath === pathname
  const [labSlugs] = useLabSlugs()
  const link = ([to, label]: string[]) => (
    <NavLink key={to} to={to}>{label}{to === '/lab' && labSlugs.length > 0 && <b className="nav-count" aria-label={`${labSlugs.length} bloques en el Lab`}>{labSlugs.length}</b>}</NavLink>
  )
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
            {nav.map(link)}
          </nav>
          <button type="button" className="search" aria-label="Buscar bloques Ctrl K" onClick={() => setOpen(true)}>
            <Search size={14} /> <span>Buscar bloques</span> <kbd>Ctrl K</kbd>
          </button>
          <div className="header-tools">
            <SkinPicker id="header" />
            <button type="button" className="tool" aria-label={muted ? 'Activar sonidos' : 'Silenciar sonidos'} onClick={() => { toggleMuted(); if (muted) setTimeout(() => play('on'), 0) }}>
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button type="button" className="tool" aria-label={theme === 'claro' ? 'Tema oscuro' : 'Tema claro'} onClick={() => { toggleTheme(); play('tick') }}>
              {theme === 'claro' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <a href={site.repo} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="btn btn-solid btn-sm btn-github"><GitBranch size={14} /><span>GitHub</span></a>
            <button type="button" ref={toggleRef} className="tool nav-toggle" aria-label={navOpen ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={navOpen} aria-controls="mobile-nav" onClick={() => { setOpenedAtPath(navOpen ? null : pathname); play('tick') }}>{navOpen ? <X size={17} /> : <Menu size={17} />}</button>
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
            {mobileNav.map(link)}
          </motion.nav>
        )}
      </AnimatePresence>
      <Palette open={open} onClose={() => setOpen(false)} />
    </>
  )
}
