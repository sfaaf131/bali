export const site = {
  name: 'Tacto',
  url: 'https://bali-six-ebon.vercel.app',
  repo: 'https://github.com/sfaaf131/bali',
  repoName: 'sfaaf131/bali',
} as const

export const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
