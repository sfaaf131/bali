import type { ReactNode } from 'react'

// Rejilla ordenada: los hijos van directos en flujo de lectura y cada fila se estira a la misma altura.
export default function Masonry({ children }: { children: ReactNode }) {
  return <div className="masonry">{children}</div>
}
