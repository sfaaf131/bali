import type { Block, BlockModule } from './types.ts'
import { curatedRows } from './curated-data.ts'

const mods = import.meta.glob<BlockModule>('./curated/*/*.tsx')

export const curated: Block[] = curatedRows.map(([slug, name, title, category, desc, motion, a11y, use, avoid]) => ({
  slug, file: name, name: title, category, desc, tier: 'free', origin: 'MIT', dir: slug, exportName: name,
  load: mods[`./curated/${slug}/${name}.tsx`],
  controls: [], sounds: [], motion, a11y, ai: 'Copy it as-is: it is self-contained, inherits the active spring inside FeelProvider and takes its colors from the theme variables.', use, avoid,
}))
