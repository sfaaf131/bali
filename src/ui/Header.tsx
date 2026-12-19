import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { IcoMenu as Menu, IcoMoon as Moon, IcoSearch as Search, IcoSun as Sun, IcoClose as X, IcoGitHub } from './icons'
import { useFeel } from '../lib/feel'
import { site } from '../lib/site'
import Palette from './Palette'

const nav = [['/blocks', 'Blocks'], ['/docs', 'Docs'], ['/cloud', 'Cloud']]

function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Tacto, home">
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
  const mobileNavRef = useRef<HTMLElement>(null)
  const desktopNavRef = useRef<HTMLElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  const navOpen = openedAtPath === pathname
  const mac = /Mac|iPhone|iPad/.test(navigator.platform)
  const shortcut = mac ? '⌘ K' : 'Ctrl K'
  const closeMobile = useCallback((restoreFocus = false) => {
    setOpenedAtPath(null)
    if (restoreFocus) requestAnimationFrame(() => toggleRef.current?.focus())
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpenedAtPath(null)
        setOpen((o) => !o)
      }
    }
    const scroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('keydown', key); window.addEventListener('scroll', scroll, { passive: true })
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('scroll', scroll) }
  }, [])
  useEffect(() => {
    if (!navOpen) return
    mobileNavRef.current?.querySelector<HTMLElement>('a')?.focus()
    const media = window.matchMedia('(max-width: 940px)')
    const releaseOnDesktop = () => {
      if (media.matches) return
      const mobileLinks = [...(mobileNavRef.current?.querySelectorAll<HTMLElement>('a[href]') ?? [])]
      const index = mobileLinks.indexOf(document.activeElement as HTMLElement)
      const inside = index !== -1 || document.activeElement === toggleRef.current
      setOpenedAtPath(null)
      if (inside) {
        const desktopLinks = [...(desktopNavRef.current?.querySelectorAll<HTMLElement>('a[href]') ?? [])]
        requestAnimationFrame(() => (desktopLinks[index] ?? desktopLinks[0])?.focus())
      }
    }
    media.addEventListener('change', releaseOnDesktop)
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeMobile(true); return }
      if (e.key !== 'Tab') return
      const toggle = toggleRef.current
      const links = [...(mobileNavRef.current?.querySelectorAll<HTMLElement>('a[href]') ?? [])]
      const controls = [...(toggle ? [toggle] : []), ...links].filter((el) => !el.hasAttribute('disabled'))
      if (!controls.length) return
      const current = controls.indexOf(document.activeElement as HTMLElement)
      const next = current === -1
        ? 0
        : (current + (e.shiftKey ? -1 : 1) + controls.length) % controls.length
      e.preventDefault()
      controls[next]?.focus()
    }
    window.addEventListener('keydown', keys)
    return () => { media.removeEventListener('change', releaseOnDesktop); window.removeEventListener('keydown', keys) }
  }, [navOpen, closeMobile])
  return (
    <>
      <header className="header" data-scrolled={scrolled}>
        <div className="header-in">
          <Logo />
          <nav className="nav" aria-label="Main" ref={desktopNavRef}>
            {nav.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          </nav>
          <button type="button" className="search" aria-label={`Search blocks ${shortcut}`} aria-keyshortcuts="Control+K Meta+K" onClick={() => { setOpenedAtPath(null); setOpen(true) }}>
            <Search size={14} /> <span>Search blocks</span> <kbd>{shortcut}</kbd>
          </button>
          <div className="header-tools">
            <button type="button" className="tool" aria-label={theme === 'light' ? 'Dark theme' : 'Light theme'} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 }) }}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={theme} style={{ display: 'grid', placeItems: 'center' }} initial={{ opacity: 0, rotate: -35, scale: 0.72 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 35, scale: 0.72 }} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
                  {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
                </motion.span>
              </AnimatePresence>
            </button>
            <a href={site.repo} target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub" className="tool"><IcoGitHub size={17} /></a>
            <button type="button" ref={toggleRef} className="tool nav-toggle" aria-label={navOpen ? 'Close menu' : 'Open menu'} aria-expanded={navOpen} aria-controls="mobile-nav" onClick={() => { setOpenedAtPath(navOpen ? null : pathname) }}>{navOpen ? <X size={17} /> : <Menu size={17} />}</button>
          </div>
        </div>
      </header>
      {navOpen && <div className="mobile-nav-veil" aria-hidden="true" onClick={() => closeMobile(true)} />}
      <AnimatePresence>
        {navOpen && (
          <motion.nav
            id="mobile-nav" ref={mobileNavRef} className="mobile-nav" aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
          >
            {nav.map(([to, label]) => <NavLink key={to} to={to} onClick={() => closeMobile(to === pathname)}>{label}</NavLink>)}
          </motion.nav>
        )}
      </AnimatePresence>
      <Palette open={open} onClose={() => setOpen(false)} />
    </>
  )
}
