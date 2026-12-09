import type { Block, BlockModule } from './types.ts'
import { benchoRows } from './bencho-data.ts'

const mods = import.meta.glob<BlockModule>('../vendor/bencho/*/*.tsx')

export const bencho: Block[] = benchoRows.map(([slug, file, name, title, category, desc]) => ({
  slug, file, name: title, category, desc, tier: 'free', origin: 'Bencho', dir: slug, exportName: name,
  load: mods[`../vendor/bencho/${slug}/${file}.tsx`],
  controls: [], sounds: [], motion: '', a11y: '', ai: '', use: '', avoid: '',
}))
