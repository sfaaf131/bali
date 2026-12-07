import type { CSSProperties } from 'react'

type Props = { seconds?: number; blur?: number }

export default function Aurora({ seconds = 14, blur = 46 }: Props) {
  return (
    <div className="tb-bg tb-aurora" style={{ '--tb-dur': `${seconds}s`, '--tb-blur': `${blur}px` } as CSSProperties}>
      <i /><i /><i />
      <strong>Aurora</strong>
    </div>
  )
}
