// Static security scan for installable registry bundles. Shared by build-registry and tests
// so malicious or careless block source fails before a bundle is written and in `npm test`.
import { readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_ORIGIN } from '../src/lib/dna.ts'

export function pruneStaleBundles(outDir, expectedNames) {
  const removed = []
  for (const entry of readdirSync(outDir)) {
    if (entry.endsWith('.json') && !expectedNames.has(entry.slice(0, -5))) {
      unlinkSync(join(outDir, entry))
      removed.push(entry)
    }
  }
  return removed
}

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
const EXTERNAL_URL = /(?:https?|wss?):\/\/[^\s"'`)<\n]+/g
const PROTOCOL_RELATIVE = /["'`(]\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s"'`)<]*/g

// Remove JS/CSS comments while preserving string literals, template literals, and regex literals,
// so documented forbidden names in comments do not fail the build and `//` inside a string or
// regex character class cannot hide code or URLs that follow. Template literals are context
// tracked: plain template text is copied, `${...}` expressions are parsed as nested code, so a
// nested template containing `/*` cannot enter comment mode and swallow later sinks.
const REGEX_PREFIX_CHARS = '([{,;:=!&|?+-*%~^<>'
const REGEX_PREFIX_WORDS = /(?:^|[^\w$])(?:return|case|throw|typeof|instanceof|in|of|new|delete|void|yield|await|else|do)$/
const stripComments = (code) => {
  let out = ''
  const stack = [{ type: 'code', depth: 0, expr: false }]
  const top = () => stack[stack.length - 1]
  let i = 0
  while (i < code.length) {
    const frame = top()
    const ch = code[i]
    const next = code[i + 1]
    if (frame.type === 'template') {
      out += ch
      i++
      if (ch === '\\') {
        if (i < code.length) { out += code[i]; i++ }
      } else if (ch === '`') {
        stack.pop()
      } else if (ch === '$' && next === '{') {
        out += next
        i++
        stack.push({ type: 'code', depth: 0, expr: true })
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      const quote = ch
      out += ch
      i++
      while (i < code.length) {
        const c = code[i]
        out += c
        if (c === '\\') { out += code[i + 1] ?? ''; i += 2; continue }
        i++
        if (c === quote) break
      }
      continue
    }
    if (ch === '`') {
      out += ch
      i++
      stack.push({ type: 'template' })
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') i++
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') out += '\n'
        i++
      }
      i += 2
      continue
    }
    if (ch === '/') {
      const tail = out.replace(/\s+$/, '')
      const last = tail[tail.length - 1] ?? ''
      const startsRegex = !tail || REGEX_PREFIX_CHARS.includes(last) || (/[\w$]/.test(last) && REGEX_PREFIX_WORDS.test(tail))
      if (startsRegex) {
        const start = i
        i++
        let inClass = false
        while (i < code.length) {
          const c = code[i]
          if (c === '\\') { i += 2; continue }
          if (c === '\n') break
          if (c === '[') inClass = true
          else if (c === ']') inClass = false
          else if (c === '/' && !inClass) { i++; break }
          i++
        }
        out += code.slice(start, i)
        continue
      }
    }
    if (ch === '{') {
      frame.depth++
    } else if (ch === '}') {
      if (frame.expr && frame.depth === 0) {
        stack.pop()
        out += ch
        i++
        continue
      }
      if (frame.depth > 0) frame.depth--
    }
    out += ch
    i++
  }
  return out
}

const invalidPath = (field) => typeof field !== 'string' || !field || field.includes('\\') || field.includes('\0') || field.startsWith('/') || /^[A-Za-z]:/.test(field) || field.split('/').includes('..')

export function scanRegistryItem(item) {
  const violations = []
  const allowedPrefix = `${DEFAULT_ORIGIN}/`
  for (const file of item.files ?? []) {
    for (const field of [file.path, file.target]) {
      if (invalidPath(field)) violations.push(`${item.name}: invalid path ${String(field)}`)
    }
    const target = typeof file.target === 'string' ? file.target : ''
    const content = stripComments(String(file.content ?? ''))
    for (const [label, pattern] of FORBIDDEN_SINKS) {
      if (pattern.test(content)) violations.push(`${item.name}/${target}: forbidden ${label}`)
    }
    if (!CODE_TYPES.test(target)) continue
    const urls = [...content.matchAll(EXTERNAL_URL)].map((match) => match[0])
    const relativeUrls = [...content.matchAll(PROTOCOL_RELATIVE)].map((match) => match[0].slice(1))
    for (const url of [...urls, ...relativeUrls]) {
      if (ALLOWED_URLS.has(url) || url.startsWith(allowedPrefix)) continue
      violations.push(`${item.name}/${target}: external URL ${url.slice(0, 120)}`)
    }
  }
  return violations
}
