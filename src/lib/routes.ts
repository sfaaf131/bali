export type PageMeta = { path: string; title: string; description: string }
export type RouteAlias = { path: string; target: string; hash?: string; preserveSearch?: boolean }

export const staticPageMeta = (blockCount: number): PageMeta[] => [
  { path: '/', title: 'Tacto — Open-source React blocks for coding agents', description: `${blockCount} open-source React blocks and a unified motion system your coding agent can install.` },
  { path: '/blocks', title: 'Blocks — Tacto', description: `Full catalog of ${blockCount} interactive React blocks with live previews and CLI & MCP installation.` },
  { path: '/docs', title: 'Documentation — Tacto', description: 'Install blocks via CLI in seconds, connect your coding agent over MCP, and audit every file.' },
  { path: '/changelog', title: 'Changelog — Tacto', description: 'Tacto release history: new blocks, motion system updates, and registry security improvements.' },
  { path: '/cloud', title: 'Tacto Cloud — Optional saved specs', description: 'Optional Tacto Cloud accounts for private saved design specs, credits, and managed-generation billing foundations.' },
]

export const routeAliases: RouteAlias[] = [
  { path: '/bloques', target: '/blocks', preserveSearch: true },
  { path: '/lab', target: '/blocks' },
  { path: '/sonidos', target: '/blocks' },
  { path: '/novedades', target: '/changelog' },
  { path: '/open-source', target: '/docs', hash: '#privacy' },
  { path: '/precios', target: '/docs', hash: '#privacy' },
]

export const aliasByPath: Record<string, RouteAlias> = Object.fromEntries(routeAliases.map((alias) => [alias.path, alias]))

export const blockRouteMeta = (block: { slug: string; name: string; desc: string }): PageMeta => ({
  path: `/b/${block.slug}`,
  title: `${block.name} — Tacto`,
  description: block.desc,
})

export const notFoundMeta = {
  title: 'Page not found — Tacto',
  description: 'The page you are looking for does not exist on Tacto.',
}

// Canonical URL form: decoded percent-escapes (for example /b/prompt%2Dbox) and no trailing slash
// (except root). Vercel cleanUrls maps both forms to the prerendered file, so runtime metadata must
// agree with the static HTML instead of echoing the raw location.pathname.
export function normalizePathname(pathname: string): string {
  let value = pathname
  try { value = decodeURIComponent(value) } catch { /* malformed escape: keep raw */ }
  if (value.length > 1) value = value.replace(/\/+$/, '')
  return value || '/'
}
