import { useEffect, useMemo, useRef, useState } from 'react'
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
  const qParam = params.get('q') ?? ''
  const [q, setQState] = useState(qParam)
  // Browser Back/Forward and the reset button change the URL externally; adjusting local state
  // during render is the React-endorsed sync pattern and avoids a cascading-effect pass.
  const [syncedQParam, setSyncedQParam] = useState(qParam)
  if (qParam !== syncedQParam) {
    setSyncedQParam(qParam)
    setQState(qParam)
  }
  const recipeKeys = params.getAll('recipe')
  const recipe = recipeKeys.length === 1 ? LAYOUT_RECIPES.find((r) => r.id === recipeKeys[0]) : undefined
  const update = (next: { cat?: Category | 'All'; q?: string; recipe?: string }, push = false) => {
    // Local q is current at interaction time, while cat/recipe are read from the live params
    // inside the functional update so a pending debounced write can never resurrect stale keys.
    const query = next.q ?? q
    setParams((prev) => {
      const prevCat = categories.find((c) => c === prev.get('cat')) ?? 'All'
      const rk = prev.getAll('recipe')
      const prevRecipe = rk.length === 1 ? LAYOUT_RECIPES.find((r) => r.id === rk[0]) : undefined
      const c = next.cat ?? prevCat
      const r = LAYOUT_RECIPES.find((x) => x.id === (next.recipe ?? prevRecipe?.id ?? ''))
      const out: Record<string, string> = {}
      if (c !== 'All') out.cat = c
      if (query) out.q = query
      if (r) out.recipe = r.id
      return out
    }, { replace: !push, preventScrollReset: true })
  }
  const setCat = (c: Category | 'All') => update({ cat: c })
  const setRecipe = (v: string) => update({ recipe: v }, true)
  // Typing filters immediately from local state but writes the URL at most once per pause:
  // a history.replaceState per keystroke re-renders the whole route for no interactive benefit.
  useEffect(() => {
    if (q === qParam) return
    const t = window.setTimeout(() => update({ q }), 180)
    return () => window.clearTimeout(t)
  })
  const setQ = (v: string) => setQState(v)
  const filtered = cat !== 'All' || q.trim() !== '' || !!recipe
  const shown = useShown(cat, q, recipe)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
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
            <label className="field recipe-field"><span className="recipe-tag">Recipe</span><select value={recipe?.id ?? ''} aria-label="Recipe" onChange={(e) => { setRecipe(e.target.value); play('tick') }}>
              <option value="">All recipes</option>
              {LAYOUT_RECIPES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select></label>
            <div className="field"><Search size={14} /><input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { if (q) setQ(''); e.currentTarget.blur() } }} placeholder="Filter…" aria-label="Filter blocks" />{q && <button type="button" className="field-clear" aria-label="Clear search" onClick={() => { setQState(''); inputRef.current?.focus() }}><X size={13} /></button>}</div>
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
        <p className={`catalog-status${filtered ? '' : ' sr-only'}`} aria-live="polite">{filtered ? `Showing ${shown.length} of ${recipe ? recipe.recommendedBlocks.length : blocks.length} blocks${recipe ? ` in ${recipe.name}` : ''}` : `Showing all ${blocks.length} blocks`}</p>
        <Masonry>
          {shown.map((b) => <BlockCard key={b.slug} block={b} />)}
        </Masonry>
        {shown.length === 0 && <div className="empty-state"><p className="center-note">No blocks match that filter.</p><button type="button" className="btn btn-sm" onClick={() => { setQState(''); setParams({}, { replace: true, preventScrollReset: true }); inputRef.current?.focus() }}>Clear filters</button></div>}
      </section>
    </>
  )
}
