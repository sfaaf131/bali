// Boundary-render harness for shipped block props. The workbench constrains controls to declared
// ranges, but consumers copy the components and can pass anything: degenerate numeric input must
// never throw or emit NaN. Rendering happens in an isolated child process (block-props-render.mjs)
// because the bundled React scheduler pins a MessageChannel that would keep this runner alive.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const output = execFileSync(process.execPath, [join(process.cwd(), 'scripts/block-props-render.mjs')], { cwd: process.cwd(), encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 })
const results = JSON.parse(output.trim().split('\n').at(-1))
assert.equal(results.length, 31, 'the worker reports every boundary case')

for (const outcome of results) {
  test(`${outcome.name} renders safely at ${JSON.stringify(outcome.props)}`, () => {
    assert.equal(outcome.threw, false, `must not throw: ${outcome.error ?? ''}`)
    assert.equal(outcome.nan, false, 'output must not contain NaN')
    assert.equal(outcome.infinity, false, 'output must not contain Infinity')
  })
}
