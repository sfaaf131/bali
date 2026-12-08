import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { test } from 'node:test'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const registry = (name) => JSON.parse(read(`public/r/${name}.json`))
const { items } = registry('registry')

test('registry and agent indexes publish the same catalog without retired or duplicate slugs', () => {
  const slugs = items.map(({ name }) => name)
  assert.equal(slugs.length, 116)
  assert.equal(new Set(slugs).size, slugs.length)
  for (const slug of ['burst-like', 'otp-field', 'compare-slider', 'tilt-card', 'card-stack', 'number-stepper']) {
    assert.ok(!slugs.includes(slug))
  }
  const indexed = [...read('public/llms.txt').matchAll(/\]\((?:https?:\/\/[^/]+)?\/b\/([\w-]+)\)/g)].map((match) => match[1])
  const full = [...read('public/llms-full.txt').matchAll(/^## .+ \(([\w-]+)\)$/gm)].map((match) => match[1])
  assert.deepEqual(indexed.sort(), slugs.toSorted())
  assert.deepEqual(full.sort(), slugs.toSorted())
})

test('Bencho bundles ship the correct component, CSS imports, packages, and MIT notice', () => {
  const bencho = items.filter(({ meta }) => meta?.origin === 'Bencho')
  assert.equal(bencho.length, 43)
  for (const slug of ['context-meter', 'dock', 'slide-confirm', 'toast-stack', 'checklist']) {
    assert.ok(bencho.some(({ name }) => name === slug))
  }
  for (const { name } of bencho) {
    const item = registry(name)
    const files = new Map(item.files.map(({ target, content }) => [target, content]))
    const [component] = files.keys()
    assert.ok(component.startsWith(`src/vendor/bencho/${name}/`))
    assert.equal(files.get('src/vendor/bencho/LICENSE'), read('src/vendor/bencho/LICENSE'))
    assert.equal(files.get('src/vendor/bencho/bencho-tokens.css'), read('src/vendor/bencho/bencho-tokens.css'))
    const code = files.get(component)
    assert.doesNotMatch(code, /["']\/(blocks|crowd|lab)\/[^"']+\.jpg/)
    for (const [, css] of code.matchAll(/^import "(\.{1,2}\/[^"]+\.css)"/gm)) {
      assert.ok(files.has(posix.join(posix.dirname(component), css)))
    }
    const packageNames = [...code.matchAll(/\bfrom "([^".][^"]+)"/g)].map(([, name]) => name).filter((name) => name !== 'react')
    assert.deepEqual(item.dependencies, [...new Set(packageNames)].sort())
  }
  assert.match(registry('image-compare').files[0].content, /data:image\/jpeg;base64,/)
})

test('own blocks include the core and do not depend on localhost or another origin', () => {
  const { files: core } = registry('core')
  for (const { name } of items.filter(({ meta }) => !meta)) {
    const item = registry(name)
    assert.equal(item.registryDependencies, undefined)
    assert.deepEqual(item.files.slice(1), core)
    const packageName = (dep) => dep.startsWith('@') ? dep.split('/').slice(0, 2).join('/') : dep.split('/')[0]
    const packageNames = [...item.files[0].content.matchAll(/\bfrom ['\"]([^'\".][^'\"]+)['\"]/g)].map(([, dep]) => packageName(dep)).filter((dep) => dep !== 'react')
    const expected = [...new Set(['motion', ...packageNames])].sort()
    assert.deepEqual(item.dependencies, expected, `${name} dependencies`)
  }
})
