export type Token = { text: string; cls?: 'c' | 's' | 'k' | 'n' | 't' }

const rule = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|\b(import|from|export|default|function|return|const|let|if|else|type|as|new|await|async|try|catch|typeof|null|true|false|undefined)\b|\b(\d+(?:\.\d+)?)\b|(<\/?[A-Za-z][\w.]*)/g

export function tokenize(src: string): Token[] {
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

export function splitLines(tokens: Token[]): Token[][] {
  const rows: Token[][] = [[]]
  for (const token of tokens) {
    token.text.split('\n').forEach((piece, i) => {
      if (i > 0) rows.push([])
      if (piece) rows[rows.length - 1].push({ ...token, text: piece })
    })
  }
  return rows
}
