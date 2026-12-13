import { useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { IcoSearch as Search, IcoClose as X } from '../ui/icons'
import { blocks, categories, type Category } from '../blocks'
import { play } from '../lib/sound'
import { fold } from '../lib/site'
import { LAYOUT_RECIPES } from '../lib/dna'
import BlockCard from '../ui/BlockCard'
import Masonry from '../ui/Masonry'

function useShown(cat: Category | 'All', q: string, recipe?: (typeof LAYOUT_RECIPES)[number]) {
  return useMemo(() => {
    const needle = fold(q.trim())
    return blocks.filter((b) => (!recipe || recipe.recommendedBlocks.includes(b.slug)) && (cat === 'All' || b.category === cat) && fold(`${b.name} ${b.desc} ${b.slug} ${b.category}`).includes(needle))
  }, [cat, q, recipe])
}

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const cat = (categories.find((c) => c === params.get('cat')) ?? 'All') as Category | 'All'
  const q = params.get('q') ?? ''
  const recipeKeys = params.getAll('recipe')
  const recipe = recipeKeys.length === 1 ? LAYOUT_RECIPES.find((r) => r.id === recipeKeys[0]) : undefined
  const update = (next: { cat?: Category | 'All'; q?: string; recipe?: string }, push = false) => {
    const c = next.cat ?? cat, query = next.q ?? q
    const r = LAYOUT_RECIPES.find((x) => x.id === (next.recipe ?? recipe?.id ?? ''))
    const out: Record<string, string> = {}
    if (c !== 'All') out.cat = c
    if (query) out.q = query
    if (r) out.recipe = r.id
    setParams(out, { replace: !push, preventScrollReset: true })
  }
  const setCat = (c: Category | 'All') => update({ cat: c })
  const setQ = (v: string) => update({ q: v })
  const setRecipe = (v: string) => update({ recipe: v }, true)
  const filtered = cat !== 'All' || q.trim() !== '' || !!recipe
  const shown = useShown(cat, q, recipe)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const el = document.activeElement
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable)) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <>
      <section className="hero hero-sm">
        <h1 className="display">Interactive blocks</h1>
        <p className="lead"><b>{blocks.length} open-source React components</b>, live and customizable. Open any block to tune it and <b>copy its code</b>.</p>
      </section>
      <section className="bleed">
        <div className="toolbar">
          <div className="chips">
            {(['All', ...categories] as const).map((c) => (
              <button type="button" key={c} className="chip" aria-pressed={cat === c} data-on={cat === c} onClick={() => { setCat(c); play('tick') }}>
                {cat === c && <motion.span layoutId="cat-on" className="chip-on" />}<span>{c}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-end">
            <label className="field recipe-field"><span className="recipe-tag">Recipe</span><select value={recipe?.id ?? ''} aria-label="Layout recipe" onChange={(e) => { setRecipe(e.target.value); play('tick') }}>
              <option value="">All recipes</option>
              {LAYOUT_RECIPES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select></label>
            <label className="field"><Search size={14} /><input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { if (q) setQ(''); e.currentTarget.blur() } }} placeholder="Filter…" aria-label="Filter blocks" />{q && <button type="button" className="field-clear" aria-label="Clear search" onClick={() => setQ('')}><X size={13} /></button>}</label>
          </div>
        </div>
        {recipe && (
          <div className="recipe-panel">
            <p className="recipe-intro"><b>{recipe.name}</b> · {recipe.summary} <span className="recipe-density">{recipe.density}</span></p>
            <details className="recipe-details">
              <summary>Grid and composition rules</summary>
              <p className="recipe-grid"><code>{recipe.gridSpec}</code></p>
              <ul>{recipe.breakpoints.map((b) => <li key={b.query}><code>{b.query}</code>: {b.layout}</li>)}</ul>
              <ul>{recipe.compositionRules.map((r) => <li key={r}>{r}</li>)}</ul>
              <p className="recipe-avoid">Avoid:</p>
              <ul>{recipe.antiPatterns.map((r) => <li key={r}>{r}</li>)}</ul>
            </details>
          </div>
        )}
        {filtered && <p className="catalog-status" aria-live="polite">Showing {shown.length} of {recipe ? recipe.recommendedBlocks.length : blocks.length} blocks{recipe ? ` in ${recipe.name}` : ''}</p>}
        <Masonry>
          {shown.map((b) => <BlockCard key={b.slug} block={b} />)}
        </Masonry>
        {shown.length === 0 && <div className="empty-state"><p className="center-note">No blocks match that filter.</p><button type="button" className="btn btn-sm" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>Clear filters</button></div>}
      </section>
    </>
  )
}
