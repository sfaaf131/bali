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
const showcase = ['huddle', 'card-swap', 'expandable-cards', 'context-meter', 'wallet-card', 'holographic-foil', 'stacked-bars', 'lens-zoom', 'border-beam', 'unlock-face-id', 'power-off-slide', 'asset-swap', 'scratch-to-reveal', 'siri-orb', 'apple-invites', 'figma-comment', 'wake-slider', 'text-morph', 'price-flow', 'toolbar-dynamic', 'toast-stack', 'image-compare', 'heat-word', 'eye-tracker', 'rolling-counter', 'emoji-reactions', 'like', 'voice-note', 'slingshot', 'signature', 'one-time-code', 'liq-toggle', 'dock', 'checklist', 'ascii-wake']
const rank = (b: Block) => { const n = showcase.indexOf(b.slug); return n < 0 ? showcase.length : n }
export const blocks = [...bencho, ...curated, ...builtins].sort((a, b) => (a.origin ? 0 : 1) - (b.origin ? 0 : 1) || rank(a) - rank(b) || order.indexOf(a.category) - order.indexOf(b.category))
export const categories: Category[] = order
export const featured = [...showcase.slice(0, 32), 'tool-approval']
const bySlugMap = new Map(blocks.map((b) => [b.slug, b]))
export const bySlug = (slug?: string) => (slug ? bySlugMap.get(slug) : undefined)
export const defaults = (b: Block) => Object.fromEntries(b.controls.map((k) => [k.key, k.value]))
export const freeCount = blocks.filter((b) => b.tier === 'free').length
