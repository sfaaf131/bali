import { Children, isValidElement, useSyncExternalStore, type ReactNode } from 'react'

const widths = [640, 960, 1024]
const subscribe = (notify: () => void) => {
  const lists = widths.map((w) => window.matchMedia(`(min-width: ${w}px)`))
  lists.forEach((m) => m.addEventListener('change', notify))
  return () => lists.forEach((m) => m.removeEventListener('change', notify))
}
const columnsFor = (wide: boolean) => {
  const up = (w: number) => window.matchMedia(`(min-width: ${w}px)`).matches
  if (wide) return up(960) ? 2 : 1
  return up(1024) ? 3 : up(640) ? 2 : 1
}

// Reparte de izquierda a derecha (índice % columnas) para que el orden de lectura sea el del catálogo.
export default function Masonry({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const cols = useSyncExternalStore(subscribe, () => columnsFor(wide), () => (wide ? 1 : 3))
  const items = Children.toArray(children)
  const columns = Array.from({ length: cols }, (_, c) => items.filter((_, i) => i % cols === c))
  return (
    <div className="masonry" data-wide={wide}>
      {columns.map((column, c) => (
        <div className="masonry-col" key={c}>
          {column.map((item, i) => <div className="masonry-item" key={isValidElement(item) && item.key !== null ? item.key : i}>{item}</div>)}
        </div>
      ))}
    </div>
  )
}
