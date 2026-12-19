export type PageMeta = { path: string; title: string; description: string }

export const staticPageMeta = (blockCount: number): PageMeta[] => [
  { path: '/', title: 'Tacto — Open-source React blocks for coding agents', description: `${blockCount} open-source React blocks and a unified motion system your coding agent can install.` },
  { path: '/blocks', title: 'Blocks — Tacto', description: `Full catalog of ${blockCount} interactive React blocks with live previews and CLI & MCP installation.` },
  { path: '/docs', title: 'Documentation — Tacto', description: 'Install blocks via CLI in seconds, connect your coding agent over MCP, and audit every file.' },
  { path: '/changelog', title: 'Changelog — Tacto', description: 'Tacto release history: new blocks, motion system updates, and registry security improvements.' },
  { path: '/cloud', title: 'Tacto Cloud — Optional saved specs', description: 'Optional Tacto Cloud accounts for private saved design specs, credits, and managed-generation billing foundations.' },
]

export const routeAliases: Record<string, string> = {
  '/bloques': '/blocks',
  '/lab': '/blocks',
  '/sonidos': '/blocks',
  '/novedades': '/changelog',
  '/open-source': '/docs',
  '/precios': '/docs',
}

export const blockRouteMeta = (block: { slug: string; name: string; desc: string }): PageMeta => ({
  path: `/b/${block.slug}`,
  title: `${block.name} — Tacto`,
  description: block.desc,
})

export const notFoundMeta = {
  title: 'Page not found — Tacto',
  description: 'The page you are looking for does not exist on Tacto.',
}
