declare const __SITE_ORIGIN__: string

const origin = (typeof __SITE_ORIGIN__ === 'string' && __SITE_ORIGIN__ ? __SITE_ORIGIN__ : 'https://bali-six-ebon.vercel.app').replace(/\/$/, '')

export const site = {
  name: 'Tacto',
  url: origin,
  repo: 'https://github.com/sfaaf131/bali',
  repoName: 'sfaaf131/bali',
} as const

export const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
