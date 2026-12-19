// Static security scan for installable registry bundles. Shared by build-registry and tests
// so malicious or careless block source fails before a bundle is written and in `npm test`.
import { DEFAULT_ORIGIN } from '../src/lib/dna.ts'

const FORBIDDEN_SINKS = [
  ['eval(', /\beval\s*\(/],
  ['new Function', /\bnew\s+Function\b/],
  ['Function(', /\bFunction\s*\(/],
  ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
  ['document.cookie', /document\.cookie/],
  ['navigator.sendBeacon', /navigator\.sendBeacon/],
  ['XMLHttpRequest', /XMLHttpRequest/],
  ['innerHTML/outerHTML', /\.(?:inner|outer)HTML\b/],
  ['insertAdjacentHTML', /insertAdjacentHTML\s*\(/],
  ['document.write', /document\.write(?:ln)?\s*\(/],
  ['string timer', /set(?:Timeout|Interval)\s*\(\s*['"`]/],
  ['javascript: URL', /javascript\s*:/i],
  ['data:text/html URL', /data\s*:\s*text\/html/i],
]
const ALLOWED_URLS = new Set(['http://www.w3.org/2000/svg'])
const CODE_TYPES = /\.(tsx?|jsx?|mjs|cjs|css|html?)$/i
const EXTERNAL_HTTP = /https?:\/\/[^\s"'`)<\n]+/g
const PROTOCOL_RELATIVE = /["'`(]\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s"'`)<]*/g

const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1')

export function scanRegistryItem(item) {
  const violations = []
  const allowedPrefix = `${DEFAULT_ORIGIN}/`
  for (const file of item.files ?? []) {
    for (const field of [file.path, file.target]) {
      if (typeof field !== 'string' || field.split('/').includes('..') || field.startsWith('/')) {
        violations.push(`${item.name}: invalid path ${String(field)}`)
      }
    }
    const target = typeof file.target === 'string' ? file.target : ''
    const content = String(file.content ?? '')
    for (const [label, pattern] of FORBIDDEN_SINKS) {
      if (pattern.test(content)) violations.push(`${item.name}/${target}: forbidden ${label}`)
    }
    if (!CODE_TYPES.test(target)) continue
    const httpUrls = [...stripComments(content).matchAll(EXTERNAL_HTTP)].map((match) => match[0])
    const relativeUrls = [...content.matchAll(PROTOCOL_RELATIVE)].map((match) => match[0].slice(1))
    for (const url of [...httpUrls, ...relativeUrls]) {
      if (ALLOWED_URLS.has(url) || url.startsWith(allowedPrefix)) continue
      violations.push(`${item.name}/${target}: external URL ${url.slice(0, 120)}`)
    }
  }
  return violations
}
