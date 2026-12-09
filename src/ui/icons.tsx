import type { SVGProps } from 'react'

type IconProps = Omit<SVGProps<SVGSVGElement>, 'width' | 'height'> & { size?: number }
function Svg({ d, size = 16, ...props }: IconProps & { d: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" {...props}><path d={d} /></svg>
}

export const IcoSearch = (props: IconProps) => <Svg d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 20 20" {...props} />
export const IcoMoon = (props: IconProps) => <Svg d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" {...props} />
export const IcoSun = (props: IconProps) => <Svg d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" {...props} />
export const IcoMenu = (props: IconProps) => <Svg d="M4 7h16M4 12h16M4 17h16" {...props} />
export const IcoClose = (props: IconProps) => <Svg d="M5 5l14 14M19 5 5 19" {...props} />
export const IcoCopy = (props: IconProps) => <Svg d="M9 9h11v11H9zM15 5V4H4v11h1" {...props} />
export const IcoCheck = (props: IconProps) => <Svg d="M4 12.5 9.5 18 20 6.5" {...props} />
export const IcoArrowUpRight = (props: IconProps) => <Svg d="M7 17 17 7M8 7h9v9" {...props} />
export const IcoArrowLeft = (props: IconProps) => <Svg d="M20 12H5M11 6l-6 6 6 6" {...props} />
export const IcoArrowRight = (props: IconProps) => <Svg d="M4 12h15M13 6l6 6-6 6" {...props} />
export const IcoChevronDown = (props: IconProps) => <Svg d="M5 9l7 7 7-7" {...props} />
export const IcoRotate = (props: IconProps) => <Svg d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" {...props} />
export const IcoPhone = (props: IconProps) => <Svg d="M8 3h8v18H8ZM11 18h2" {...props} />
export const IcoTablet = (props: IconProps) => <Svg d="M5 3h14v18H5ZM11 18h2" {...props} />
export const IcoMonitor = (props: IconProps) => <Svg d="M3 5h18v11H3ZM9 20h6M12 16v4" {...props} />
export const IcoBot = (props: IconProps) => <Svg d="M5 8h14v11H5ZM12 4v4M9 12.5v1.5M15 12.5v1.5" {...props} />
export const IcoTerminal = (props: IconProps) => <Svg d="M4 5h16v14H4ZM7 9l3 3-3 3M12 15h5" {...props} />
export const IcoShield = (props: IconProps) => <Svg d="M12 3 20 6v6c0 4.5-3.5 8-8 9-4.5-1-8-4.5-8-9V6Z" {...props} />
export const IcoScale = (props: IconProps) => <Svg d="M4 8h16M12 4v16M7 20h10M5 8l-2.5 6h5ZM19 8l-2.5 6h5Z" {...props} />
export const IcoBook = (props: IconProps) => <Svg d="M3 5h8a1 1 0 0 1 1 1v13H3ZM21 5h-8a1 1 0 0 0-1 1v13h9Z" {...props} />
export const IcoBug = (props: IconProps) => <Svg d="M8 9h8v8a4 4 0 0 1-8 0ZM12 9v12M4 12h4M16 12h4M5 7l3 2M19 7l-3 2M5 18l3-2M19 18l-3-2M9 6a3 3 0 0 1 6 0" {...props} />
export const IcoWave = (props: IconProps) => <Svg d="M2 12h3l2-6 3 12 3-9 2 6 2-3h5" {...props} />
export const IcoA11y = (props: IconProps) => <Svg d="M12 3.5a1.5 1.5 0 1 0 0 .01ZM4 8h16M12 8v6M8 21l4-7 4 7" {...props} />
export const IcoBan = (props: IconProps) => <Svg d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM5.6 5.6l12.8 12.8" {...props} />
export const IcoCheckCircle = (props: IconProps) => <Svg d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM7.5 12.5l3 3 6-6.5" {...props} />
export const IcoSpark = (props: IconProps) => <Svg d="M12 3v6M12 15v6M3 12h6M15 12h6" {...props} />
export const IcoFile = (props: IconProps) => <Svg d="M6 3h8l5 5v13H6ZM14 3v5h5" {...props} />
export const IcoPlug = (props: IconProps) => <Svg d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0ZM12 18v3" {...props} />
export const IcoCode = (props: IconProps) => <Svg d="M8 7l-5 5 5 5M16 7l5 5-5 5" {...props} />
export const IcoCpu = (props: IconProps) => <Svg d="M7 7h10v10H7ZM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" {...props} />
export const IcoCloud = (props: IconProps) => <Svg d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9Z" {...props} />
export const IcoDb = (props: IconProps) => <Svg d="M5 6c0-1.5 3-3 7-3s7 1.5 7 3-3 3-7 3-7-1.5-7-3ZM5 6v12c0 1.5 3 3 7 3s7-1.5 7-3V6M5 12c0 1.5 3 3 7 3s7-1.5 7-3" {...props} />
export const IcoPlay = (props: IconProps) => <Svg d="M7 4v16l13-8Z" {...props} />
export const IcoPause = (props: IconProps) => <Svg d="M7 4v16M17 4v16" {...props} />
export const IcoPhoneCall = (props: IconProps) => <Svg d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z" {...props} />
export const IcoTimer = (props: IconProps) => <Svg d="M12 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 11v4M9 3h6" {...props} />
export const IcoMusic = (props: IconProps) => <Svg d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" {...props} />
export const IcoPower = (props: IconProps) => <Svg d="M12 3v9M6.3 6.8a8 8 0 1 0 11.4 0" {...props} />
export const IcoUser = (props: IconProps) => <Svg d="M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 8 0 0 1 16 0" {...props} />
export const IcoMail = (props: IconProps) => <Svg d="M3 5h18v14H3ZM3 5l9 8 9-8" {...props} />
export const IcoSettings = (props: IconProps) => <Svg d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" {...props} />
export const IcoSend = (props: IconProps) => <Svg d="M3 11l18-8-8 18-2-8ZM11 13l10-10" {...props} />
export const IcoPlus = (props: IconProps) => <Svg d="M12 5v14M5 12h14" {...props} />
export const IcoReturn = (props: IconProps) => <Svg d="M20 5v8H6M10 9l-4 4 4 4" {...props} />
export const IcoAlert = (props: IconProps) => <Svg d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v6M12 16v1" {...props} />
export const IcoZap = (props: IconProps) => <Svg d="M13 3 5 13h6l-1 8 8-10h-6Z" {...props} />
export const IcoBranch = (props: IconProps) => <Svg d="M7 4v10M7 14c0-4 10-1 10-6M7 18a2 2 0 1 0 0 .01ZM17 5a2 2 0 1 0 0 .01Z" {...props} />
export function IcoGitHub({ size = 16, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.17c-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" /></svg>
}
