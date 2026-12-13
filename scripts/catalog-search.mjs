// Shared catalog search primitives for the zero-dependency CLI (bin/tacto.mjs) and the MCP core
// (scripts/mcp-core.mjs). Hand-written .mjs so both consumers stay dependency-free; published in
// the npm files array because the CLI is installed standalone via npx.
export const SLUG = /^[a-z0-9-]+$/

export const fold = (value) => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Every query word must appear somewhere in the searchable text; words in the title score double.
// Returns null for non-matches so callers can filter(Boolean) without a second pass.
export const scoreItem = (item, words) => {
  const hay = fold(`${item.name} ${item.slug} ${item.description} ${item.category} ${item.origin}`)
  if (!words.every((word) => hay.includes(word))) return null
  const title = fold(`${item.name} ${item.slug}`)
  return { item, score: words.reduce((sum, word) => sum + (title.includes(word) ? 2 : 1), 0) }
}

export const searchItems = (items, words) => items.map((item) => scoreItem(item, words)).filter(Boolean).sort((a, b) => b.score - a.score)
