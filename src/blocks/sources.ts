import type { Block } from './types.ts'

type CopyBlock = Pick<Block, 'slug' | 'file' | 'dir' | 'exportName' | 'name' | 'desc' | 'use' | 'avoid' | 'ai' | 'a11y' | 'motion'>
export type CopyFile = { target: string; content: string }
export type Source = {
  entry: CopyFile; styles: CopyFile[]; files: CopyFile[]
  dependencies: string[]; devDependencies: string[]
}

const root = 'components/tacto/'
const license = `${root}LICENSES.txt`
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const packageList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText)
export const hasEmbeddedImages = (text: string) => /data:image\/[^,\s"']+;base64,/i.test(text)

// Copy from the same targets that shadcn installs, not the gallery's original source paths.
export function sourceFromBundle(b: CopyBlock, payload: unknown): Source {
  if (!isRecord(payload) || payload.name !== b.slug || !Array.isArray(payload.files) || !isText(b.file) || (b.dir && !isText(b.exportName))) {
    throw new Error(`Invalid registry bundle for ${b.slug}`)
  }
  const { dependencies, devDependencies = [] } = payload
  if (!packageList(dependencies) || !packageList(devDependencies)) throw new Error(`Invalid dependencies for ${b.slug}`)
  const targets = new Set<string>()
  const files: CopyFile[] = []
  for (const file of payload.files) {
    if (!isRecord(file) || !isText(file.target) || !file.target.startsWith(root) || targets.has(file.target) || !isText(file.content)) {
      throw new Error(`Invalid registry file for ${b.slug}`)
    }
    targets.add(file.target)
    files.push({ target: file.target, content: file.content })
  }
  const folder = b.dir ? `${root}${b.dir}/` : root
  const entry = files.find((f) => f.target === `${folder}${b.file}.tsx`)
  if (!entry || !targets.has(license)) throw new Error(`Missing entry or license for ${b.slug}`)
  const styles = b.dir ? files.filter((f) => f.target.startsWith(folder) && f.target.endsWith('.css')) : []
  // Own bundles always ship the core. A standalone block can be CSS-less, but any
  // local stylesheet and token file it references must accompany it.
  const required = b.dir ? [] : ['lib/feel.tsx', 'lib/sound.ts', 'lib/canvas.ts', 'lib/roving.ts', 'blocks.css', 'tacto-tokens.css']
  if (b.dir) {
    if (entry.content.includes(`./${b.file}.css`)) required.push(`${b.dir}/${b.file}.css`)
    if (entry.content.includes('../tokens.css')) required.push('tokens.css')
    if (styles.some((f) => f.content.includes('../tacto-tokens.css'))) required.push('tacto-tokens.css')
  }
  const missing = required.find((path) => !targets.has(root + path))
  if (missing) throw new Error(`Missing ${missing} for ${b.slug}`)
  return { entry, styles, files, dependencies, devDependencies }
}

async function fetchSource(b: CopyBlock, signal?: AbortSignal): Promise<Source> {
  const response = await fetch(`/r/${b.slug}.json`, { signal })
  if (!response.ok) throw new Error(`Could not load ${b.slug} (${response.status})`)
  return sourceFromBundle(b, await response.json())
}

// Bundles are immutable within a session, so callers that do not need abort
// semantics share one in-flight or settled promise per block.
const session = new Map<string, Promise<Source>>()
export function loadSource(b: CopyBlock, signal?: AbortSignal): Promise<Source> {
  if (signal) return fetchSource(b, signal)
  let pending = session.get(b.slug)
  if (!pending) {
    pending = fetchSource(b)
    session.set(b.slug, pending)
    pending.catch(() => session.delete(b.slug))
  }
  return pending
}

export function manualSetup(b: CopyBlock, src: Source) {
  const commands = []
  if (src.dependencies.length) commands.push(`npm install ${src.dependencies.join(' ')}`)
  if (src.devDependencies.length) commands.push(`npm install -D ${src.devDependencies.join(' ')}`)
  const notes = [`React and React DOM are peer dependencies. Keep the MIT notices in ${license}.`]
  if (!b.dir) notes.push("Import '@/components/tacto/blocks.css' and wrap your app once in <FeelProvider> from '@/components/tacto/lib/feel'. Keep the tb- classes unchanged.")
  return { commands, notes: notes.join(' ') }
}

export function agentPrompt(b: CopyBlock, src: Source, origin: string): string {
  const url = `${origin}/r/${b.slug}.json`
  const { commands, notes } = manualSetup(b, src)
  const binding = b.dir ? `{ ${b.exportName} }` : b.file
  const guidance = [
    `What it is: ${b.desc}`, b.use && `When to use: ${b.use}`, b.avoid && `When not to use: ${b.avoid}`,
    b.a11y && `Accessibility: ${b.a11y}`, b.motion && `Motion: ${b.motion}`, b.ai && `Notes: ${b.ai}`,
  ].filter(Boolean)
  const excerpts = [src.entry, ...src.styles].map(({ target, content }) => {
    if (hasEmbeddedImages(content)) return `${target}: The bundle includes the image data. Read the complete file at this target from the JSON.`
    const language = target.endsWith('.css') ? 'css' : 'tsx'
    return [target, '```' + language, content, '```'].join('\n')
  })
  return [
    `Add the "${b.name}" block to this React project.`, guidance.join('\n'),
    `Install: npx shadcn@latest add ${url}`,
    [`For manual installation, read ${url} and write each files[].content verbatim at its target.`, ...commands, notes].join('\n'),
    src.files.map((file) => `- File: ${file.target}`).join('\n'),
    `Usage: import ${binding} from '@/${src.entry.target.slice(0, -4)}'`, ...excerpts,
  ].join('\n\n')
}
