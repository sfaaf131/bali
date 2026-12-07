import type { CSSProperties } from 'react'

type Props = { beams?: number; seconds?: number }

export default function GridBeams({ beams = 6, seconds = 3.2 }: Props) {
  return (
    <div className="tb-bg tb-beams">
      {Array.from({ length: beams }, (_, i) => {
        const vertical = i % 2 === 0
        const lane = ((i * 37) % 9) + 1
        return <i key={i} data-v={vertical} style={{ '--tb-lane': `${lane * 28}px`, animationDuration: `${seconds + (i % 3) * 0.7}s`, animationDelay: `${-i * 0.9}s` } as CSSProperties} />
      })}
      <strong>Rejilla con haces</strong>
    </div>
  )
}
