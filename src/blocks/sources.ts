import type { Block } from '.'

// Block source code is fetched lazily only when a block page is opened.
const own = import.meta.glob('./*.tsx', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>
const vendor = import.meta.glob('../vendor/bencho/*/*.{tsx,css}', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>
const curatedFiles = import.meta.glob('./curated/*/*.{tsx,css}', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>
export type Source = { code: string; css?: string }
export async function loadSource(b: Block): Promise<Source> {
  if (!b.dir) return { code: (await own[`./${b.file}.tsx`]()).replaceAll("'../lib/", "'./lib/") }
  const files = b.origin === 'MIT' ? curatedFiles : vendor
  const base = b.origin === 'MIT' ? `./curated/${b.dir}/${b.file}` : `../vendor/bencho/${b.dir}/${b.file}`
  const [code, css] = await Promise.all([files[`${base}.tsx`](), files[`${base}.css`]?.()])
  const tokens = (text: string) => text.replaceAll('bencho-tokens.css', 'tokens.css')
  return { code: tokens(code), css: css === undefined ? undefined : tokens(css) }
}
