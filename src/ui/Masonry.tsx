import type { ReactNode } from 'react'

// Ordered CSS Grid wrapper: preserves DOM reading order and stretches every row to equal height.
export default function Masonry({ children }: { children: ReactNode }) {
  return <div className="masonry">{children}</div>
}
