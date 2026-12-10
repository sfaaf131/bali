import type { Block, BlockModule } from './types.ts'
import { benchoDetails, benchoRows } from './bencho-data.ts'

const mods = import.meta.glob<BlockModule>('../vendor/bencho/*/*.tsx')

export const bencho: Block[] = benchoRows.map(([slug, file, name, title, category, desc]) => ({
  slug, file, name: title, category, desc, tier: 'free', origin: 'Bencho', dir: slug, exportName: name,
  load: mods[`../vendor/bencho/${slug}/${file}.tsx`],
  controls: [], sounds: [],
  motion: benchoDetails[slug]?.motion ?? '', a11y: benchoDetails[slug]?.a11y ?? '', use: benchoDetails[slug]?.use ?? '', avoid: benchoDetails[slug]?.avoid ?? '',
  ai: 'Copy it as-is: it is self-contained and preserves the original interaction. Install the dependencies listed in the registry bundle and keep the MIT notices.',
}))
