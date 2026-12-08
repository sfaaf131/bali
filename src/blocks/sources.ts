import type { Block } from '.'

// El código de los bloques solo se necesita en la ficha, así que viaja en su propio paquete.
const own = import.meta.glob('./*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const vendor = import.meta.glob('../vendor/bencho/*/*.{tsx,css}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
export const sourceOf = (b: Block) => (b.dir ? vendor[`../vendor/bencho/${b.dir}/${b.file}.tsx`] : own[`./${b.file}.tsx`])
export const styleOf = (b: Block) => (b.dir ? vendor[`../vendor/bencho/${b.dir}/${b.file}.css`] : undefined)
