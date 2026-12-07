import type { Block } from '.'

// El código de los bloques solo se necesita en la ficha, así que viaja en su propio paquete.
const sources = import.meta.glob('./*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
export const sourceOf = (b: Block) => sources[`./${b.file}.tsx`]
