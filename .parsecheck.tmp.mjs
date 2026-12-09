import ts from 'typescript'
import { readFileSync } from 'node:fs'
for (const f of ['src/blocks/index.ts','src/blocks/more.ts','src/blocks/more2.ts','src/blocks/curated.ts']) {
  const sf = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.ESNext, true)
  const errs = sf.parseDiagnostics ?? []
  console.log(f, errs.length ? errs.slice(0, 3).map((e) => `${e.start}: ${e.messageText}`) : 'parse-ok')
}
