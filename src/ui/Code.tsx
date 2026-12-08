import { useMemo } from 'react'

type Token = { text: string; cls?: 'c' | 's' | 'k' | 'n' | 't' }
const rule = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|\b(import|from|export|default|function|return|const|let|if|else|type|as|new|await|async|try|catch|typeof|null|true|false|undefined)\b|\b(\d+(?:\.\d+)?)\b|(<\/?[A-Za-z][\w.]*)/g

function tokenize(src: string) {
  const out: Token[] = []
  let last = 0
  for (const m of src.matchAll(rule)) {
    if (m.index > last) out.push({ text: src.slice(last, m.index) })
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : 't'
    out.push({ text: m[0], cls })
    last = m.index + m[0].length
  }
  if (last < src.length) out.push({ text: src.slice(last) })
  return out
}

function splitLines(tokens: Token[]) {
  const rows: Token[][] = [[]]
  for (const token of tokens) {
    token.text.split('\n').forEach((piece, i) => {
      if (i > 0) rows.push([])
      if (piece) rows[rows.length - 1].push({ ...token, text: piece })
    })
  }
  return rows
}

function renderTokens(tokens: Token[]) {
  return tokens.map((token, i) => <span key={i} className={token.cls ? `tk-${token.cls}` : undefined}>{token.text}</span>)
}

export default function Code({ children, max, lines }: { children: string; max?: number; lines?: boolean }) {
  const tokens = useMemo(() => tokenize(children.trimEnd()), [children])
  const rows = useMemo(() => lines ? splitLines(tokens) : [], [tokens, lines])
  return (
    <pre className="code" data-lines={lines} style={max ? { maxHeight: max } : undefined} tabIndex={0} aria-label="Bloque de código">
      <code>{lines ? rows.map((row, i) => <span key={i} className="ln">{renderTokens(row)}</span>) : renderTokens(tokens)}</code>
    </pre>
  )
}
