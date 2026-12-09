import { Fragment, useMemo } from 'react'
import { splitLines, tokenize, type Token } from '../lib/highlight'

function renderTokens(tokens: Token[]) {
  return tokens.map((token, i) => <span key={i} className={token.cls ? `tk-${token.cls}` : undefined}>{token.text}</span>)
}

export default function Code({ children, max, lines }: { children: string; max?: number; lines?: boolean }) {
  const tokens = useMemo(() => tokenize(children.trimEnd()), [children])
  const rows = useMemo(() => lines ? splitLines(tokens) : [], [tokens, lines])
  return (
    <pre className="code" data-lenis-prevent data-lines={lines} style={max ? { maxHeight: max } : undefined} tabIndex={0} aria-label="Bloque de código">
      <code>{lines ? rows.map((row, i) => (
        <Fragment key={i}>
          <span className="ln">{row.length ? renderTokens(row) : ' '}</span>
          {i < rows.length - 1 ? '\n' : null}
        </Fragment>
      )) : renderTokens(tokens)}</code>
    </pre>
  )
}
