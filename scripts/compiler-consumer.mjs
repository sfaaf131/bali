import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, parseSync } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))

export function advertisedSlugs({ spec, files }) {
  const line = files['AGENTS.md'].split('## Install blocks\n\n```bash\n')[1]?.split('\n')[0]
  assert.ok(line?.startsWith('npx shadcn@latest add '))
  const slugs = line.slice('npx shadcn@latest add '.length).split(' ').map((value) => {
    const { pathname } = new URL(value)
    assert.match(pathname, /^\/r\/[a-z0-9-]+\.json$/)
    return pathname.slice(3, -5)
  })
  assert.deepEqual(slugs, [...new Set(spec.pages[0].sections.filter((s) => s.visible).flatMap((s) => s.blocks))])
  return slugs
}

export async function checkConsumer(compiled, archetype, onBuild) {
  const dir = mkdtempSync(join(tmpdir(), 'tacto-compiler-'))
  const write = (path, content) => {
    const dest = join(dir, path)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, content)
  }
  try {
    for (const [path, content] of Object.entries(compiled.files)) write(path, content)
    const installed = new Map()
    const imports = new Map()
    for (const slug of advertisedSlugs(compiled)) {
      const bundle = JSON.parse(readFileSync(join(root, 'public/r', `${slug}.json`), 'utf8'))
      const primary = bundle.files.filter(({ target }) => target.endsWith('.tsx') && !target.startsWith('components/tacto/lib/'))
      assert.equal(primary.length, 1, slug)
      const { target } = primary[0]
      imports.set(`@/${target.slice(0, -4)}`, { name: basename(target, '.tsx'), named: target.startsWith(`components/tacto/${slug}/`) })
      for (const file of bundle.files) {
        assert.ok(file.target.startsWith('components/tacto/') && !file.target.includes('..') && !file.target.includes('\\'), file.target)
        if (installed.has(file.target)) {
          assert.equal(installed.get(file.target), file.content, file.target)
          continue
        }
        installed.set(file.target, file.content)
        write(file.target, file.content)
      }
    }
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'junction')
    write('index.html', '<div id="root"></div><script type="module" src="/src/main.tsx"></script>')
    write('src/main.tsx', `import { createRoot } from 'react-dom/client'\nimport App from './App'\ncreateRoot(document.getElementById('root')!).render(<App />)\n`)
    write('tsconfig.json', JSON.stringify({ include: ['src'], compilerOptions: { strict: true, jsx: 'react-jsx', module: 'ESNext', moduleResolution: 'bundler', target: 'ES2023', types: ['vite/client'], skipLibCheck: true, paths: { '@/*': ['./*'] }, noEmit: true } }))
    const done = spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json', '--pretty', 'false'], { cwd: dir, encoding: 'utf8' })
    assert.equal(done.status, 0, `${archetype}: ${done.stdout} ${done.stderr}`)
    const built = await build({ root: dir, configFile: false, publicDir: false, resolve: { alias: { '@': dir } }, build: { write: false }, logLevel: 'error' })
    if (onBuild) await onBuild(built)
    const { program, errors } = parseSync('App.tsx', compiled.files['src/App.tsx'])
    assert.deepEqual(errors, [])
    const declarations = program.body.filter((n) => n.type === 'ImportDeclaration')
    const core = ['@/components/tacto/lib/feel', '@/components/tacto/blocks.css', './tokens.css']
    assert.deepEqual(declarations.map((n) => n.source.value).sort(), [...core, ...imports.keys()].sort())
    for (const { source, specifiers } of declarations) {
      if (core.includes(source.value)) continue
      const { name, named } = imports.get(source.value)
      assert.equal(specifiers.length, 1, source.value)
      assert.equal(specifiers[0].type, named ? 'ImportSpecifier' : 'ImportDefaultSpecifier')
      assert.equal(specifiers[0].local.name, name)
      if (named) assert.equal(specifiers[0].imported.name, name)
    }
  } finally {
    if (existsSync(join(dir, 'node_modules'))) unlinkSync(join(dir, 'node_modules'))
    rmSync(dir, { recursive: true, force: true })
  }
}
