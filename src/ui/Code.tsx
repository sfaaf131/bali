import { useMemo } from 'react'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const rule = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|\b(import|from|export|default|function|return|const|let|if|else|type|as|new|await|async|try|catch|typeof|null|true|false|undefined)\b|\b(\d+(?:\.\d+)?)\b|(<\/?[A-Za-z][\w.]*)/g

export function highlight(src: string) {
  let out = '', last = 0
  for (const m of src.matchAll(rule)) {
    out += esc(src.slice(last, m.index))
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : 't'
    out += `<span class="tk-${cls}">${esc(m[0])}</span>`
    last = m.index + m[0].length
  }
  return out + esc(src.slice(last))
}

export default function Code({ children, max, lines }: { children: string; max?: number; lines?: boolean }) {
  const html = useMemo(() => {
    const h = highlight(children.trimEnd())
    return lines ? h.split('\n').map((l) => `<span class="ln">${l || ' '}</span>`).join('\n') : h
  }, [children, lines])
  return <pre className="code" data-lines={lines} style={max ? { maxHeight: max } : undefined}><code dangerouslySetInnerHTML={{ __html: html }} /></pre>
}
