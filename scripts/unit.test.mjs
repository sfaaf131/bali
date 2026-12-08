import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { splitLines, tokenize } from '../src/lib/highlight.ts'
import { getVolume, isMuted, play, quiet, setMuted, setVolume, soundNames } from '../src/lib/sound.ts'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const roundTrip = (src) => tokenize(src).map((t) => t.text).join('')

test('highlighter is lossless', () => {
  const samples = [
    `import { useState } from 'react'\n\nexport default function App({ n = 42 }) {\n  // comentario\n  const re = a / b / c\n  return <Button label="hi" count={3.14}>{\`x\${n}\`}</Button>\n}\n`,
    '/* a\nb\nc */\nconst x = 1 // fin',
    '<script>alert("x")</script><img src=x onerror=alert(1)>',
    '',
  ]
  for (const src of samples) assert.equal(roundTrip(src), src)
})

test('multiline tokens split into rows keeping their class', () => {
  const comment = splitLines(tokenize('/* a\nb\nc */'))
  assert.equal(comment.length, 3)
  for (const row of comment) assert.ok(row.length > 0 && row.every((t) => t.cls === 'c'))
  const template = splitLines(tokenize('`uno\ndos\ntres`'))
  assert.equal(template.length, 3)
  for (const row of template) assert.ok(row.every((t) => t.cls === 's'))
  const gaps = splitLines(tokenize('a\n\nb'))
  assert.equal(gaps.length, 3)
  assert.deepEqual(gaps[1], [])
})

test('highlighter classifies keywords, numbers, strings and JSX tags', () => {
  const cls = (src, text) => tokenize(src).find((t) => t.text === text)?.cls
  assert.equal(cls('const a = 1', 'const'), 'k')
  assert.equal(cls('return 1', 'return'), 'k')
  assert.equal(cls('x = 42', '42'), 'n')
  assert.equal(cls('x = 3.14', '3.14'), 'n')
  assert.equal(cls("x = 'hi'", "'hi'"), 's')
  assert.equal(cls('<Button a={1} />', '<Button'), 't')
})

test('sound engine is safe without browser APIs and clamps volume', () => {
  assert.equal(typeof window, 'undefined')
  for (const [input, expected] of [[0, 0], [-1, 0], [2, 1], [Number.NaN, 0.5], [0.75, 0.75]]) {
    setVolume(input)
    assert.equal(getVolume(), expected, `setVolume(${input})`)
  }
  setMuted(true); assert.equal(isMuted(), true)
  setMuted(false); assert.equal(isMuted(), false)
  setMuted(true); assert.doesNotThrow(() => play('tick'))
  setMuted(false)
  setVolume(0); assert.doesNotThrow(() => play('tick'))
  setVolume(0.5); assert.doesNotThrow(() => play('tick'))
})

test('quiet rethrows and restores sound', () => {
  assert.throws(() => quiet(() => { throw new Error('boom') }), /boom/)
  assert.doesNotThrow(() => play('tick'))
  let ran = false
  quiet(() => { ran = true })
  assert.ok(ran)
})

test('sound names are the expected ten', () => {
  assert.deepEqual(soundNames.toSorted(), ['drop', 'error', 'lift', 'off', 'on', 'pop', 'send', 'success', 'tick', 'whoosh'])
  assert.ok(!soundNames.includes('tic'))
})

const catalog = ['index', 'more', 'more2'].map((name) => read(`src/blocks/${name}.ts`))

test('catalog has no pro tier blocks', () => {
  for (const src of [...catalog, read('src/blocks/bencho.ts')]) assert.doesNotMatch(src, /tier:\s*'pro'/)
})

test('every catalog block points to an existing source file', () => {
  const own = catalog.flatMap((src) => [...src.matchAll(/\bfile:\s*'(\w+)'/g)].map(([, file]) => file))
  assert.ok(own.length > 0)
  for (const file of own) assert.ok(existsSync(new URL(`../src/blocks/${file}.tsx`, import.meta.url)), file)
  const vendored = [...read('src/blocks/bencho.ts').matchAll(/^\s*\['([\w-]+)',\s*'(\w+)'/gm)]
  assert.equal(vendored.length, 43)
  for (const [, slug, file] of vendored) assert.ok(existsSync(new URL(`../src/vendor/bencho/${slug}/${file}.tsx`, import.meta.url)), `${slug}/${file}`)
})

test('control definitions have sane ranges', () => {
  const str = "'(?:[^'\\\\]|\\\\.)*'"
  const control = new RegExp(`\\bc\\(${str},\\s*${str},\\s*(-?[\\d.]+),\\s*(-?[\\d.]+),\\s*(-?[\\d.]+),\\s*(-?[\\d.]+)`, 'g')
  let count = 0
  for (const src of catalog) {
    for (const [whole, min, max, step, value] of src.matchAll(control)) {
      const [lo, hi, st, v] = [min, max, step, value].map(Number)
      assert.ok(lo < hi && st > 0 && lo <= v && v <= hi, whole)
      count++
    }
  }
  assert.ok(count > 50)
})

test('block sounds are valid sound names', () => {
  const used = catalog.flatMap((src) => [...src.matchAll(/\bsounds:\s*\[([^\]]*)\]/g)].flatMap(([, list]) => [...list.matchAll(/'([\w-]+)'/g)].map(([, name]) => name)))
  assert.ok(used.length > 0)
  for (const name of used) assert.ok(soundNames.includes(name), name)
})

test('CI workflow runs the release gates', () => {
  const ci = read('.github/workflows/ci.yml')
  for (const command of ['npm run registry', 'npm test', 'npm run lint', 'npm run build']) assert.ok(ci.includes(command), command)
})

test('open-source maintainer files are present', () => {
  for (const file of ['README.md', 'AGENTS.md', 'LICENSE', 'CONTRIBUTING.md', 'SECURITY.md', 'CODE_OF_CONDUCT.md', '.github/PULL_REQUEST_TEMPLATE.md', '.github/ISSUE_TEMPLATE/bug_report.yml', '.github/ISSUE_TEMPLATE/block_request.yml', '.github/ISSUE_TEMPLATE/config.yml']) {
    assert.ok(read(file).trim().length > 0, file)
  }
})

test('vite never inlines assets, so strict font-src CSP is not broken by data: URIs', () => {
  assert.match(read('vite.config.ts'), /assetsInlineLimit:\s*0\b/)
  assert.match(read('vercel.json'), /font-src 'self'[;"]/)
})
