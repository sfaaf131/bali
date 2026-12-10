import { bencho } from './bencho.ts'
import { curated } from './curated.ts'
import { ownDefs } from './own-data.ts'
import type { Block, BlockModule, Category } from './types.ts'

export type { Block, BlockModule, Category, Control, BlockDef } from './types.ts'

const builtinDemos = import.meta.glob<BlockModule>('./*.tsx')

const order: Category[] = ['Agents', 'Inputs', 'Feedback', 'Navigation', 'Data', 'Text', 'Backgrounds', 'Effects', 'Sections']
const builtins: Block[] = ownDefs.map((d) => ({
  ...d,
  load: builtinDemos[`./${d.file}.tsx`],
}))
const showcase = [
  'prompt-box', 'tool-approval', 'voice-orb',
  'agent-steps', 'card-swap', 'expandable-cards',
  'diff-view', 'hold-button', 'wallet-card',
  'chat-thread', 'elastic-slider', 'holographic-foil',
  'terminal', 'spring-switch', 'border-beam',
  'context-meter', 'huddle', 'stacked-bars',
  'lens-zoom', 'unlock-face-id', 'power-off-slide',
  'asset-swap', 'scratch-to-reveal', 'siri-orb',
  'apple-invites', 'figma-comment', 'wake-slider',
  'text-morph', 'price-flow', 'toolbar-dynamic',
  'toast-stack', 'image-compare', 'heat-word',
]
const rank = (b: Block) => { const n = showcase.indexOf(b.slug); return n < 0 ? showcase.length : n }
export const blocks = [...builtins, ...curated, ...bencho].sort((a, b) => rank(a) - rank(b) || order.indexOf(a.category) - order.indexOf(b.category))
export const categories: Category[] = order
export const featured = showcase
const bySlugMap = new Map(blocks.map((b) => [b.slug, b]))
export const bySlug = (slug?: string) => (slug ? bySlugMap.get(slug) : undefined)
export const defaults = (b: Block) => Object.fromEntries(b.controls.map((k) => [k.key, k.value]))
export const freeCount = blocks.filter((b) => b.tier === 'free').length
