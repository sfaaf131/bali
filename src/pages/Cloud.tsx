import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { IcoAlert as Alert, IcoCheckCircle as CheckCircle, IcoFile as File, IcoShield as Shield } from '../ui/icons'
import type { TactoSpec, SpecValidation } from '../platform/compiler.ts'
import { cloud, engine, errorMessage, errorStatus, type CloudAccount, type CloudSession, type CloudStatus, type CompileSpecResult, type SignUpResult, type SpecExport, type SpecSummary, type StoredSpec } from '../lib/cloud'

type Draft = { spec: TactoSpec; validation: SpecValidation | null; storedId?: string; storedRevision?: number }
type AuthMode = 'sign-in' | 'sign-up'
const fmtDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' })
const date = (iso: string) => {
  const time = new Date(iso)
  return Number.isNaN(time.getTime()) ? 'unknown date' : fmtDate.format(time)
}
const isSession = (value: SignUpResult): value is CloudSession => 'account' in value

async function writeClipboard(value: string) {
  if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable.')
  await navigator.clipboard.writeText(value)
}
function downloadTextFile(name: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name.replace(/[\\/]/g, '-')
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

function AccountFacts({ account }: { account: CloudAccount }) {
  const facts = [
    ['Plan', account.planId],
    ['Credits left', `${account.creditsRemaining}/${account.monthlyCredits}`],
    ['Daily cap', String(account.dailyCreditCap)],
    ['Spent', String(account.creditsSpent)],
    ['Subscription', account.subscription.status],
  ]
  return <dl className="cloud-facts">{facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
}

export default function Cloud() {
  const [status, setStatus] = useState<CloudStatus | null>(null)
  const [session, setSession] = useState<CloudSession | null>(null)
  const [specs, setSpecs] = useState<SpecSummary[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState('boot')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const deletePasswordRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const accountTitleRef = useRef<HTMLHeadingElement>(null)
  const exportTitleRef = useRef<HTMLHeadingElement>(null)
  const focusAuth = useRef(false)
  const focusAccount = useRef(false)
  const focusExport = useRef(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [exported, setExported] = useState<SpecExport | null>(null)

  const applySession = useCallback((next: CloudSession) => {
    setSession({ user: next.user, account: next.account })
    if (Array.isArray(next.specs)) setSpecs(next.specs)
  }, [])

  useEffect(() => {
    let alive = true
    const boot = async () => {
      setBusy('boot')
      try {
        const nextStatus = await cloud<CloudStatus>('status')
        if (!alive) return
        setStatus(nextStatus)
        if (!nextStatus.enabled || !nextStatus.configured) return
        const params = new URLSearchParams(window.location.search)
        const code = params.get('code')
        let signedInFromLink = false
        if (code) {
          try {
            const exchanged = await cloud<CloudSession>('exchange-code', { authCode: code })
            if (!alive) return
            signedInFromLink = true
            setNotice('Secure sign-in finished.')
            applySession(exchanged)
            focusAccount.current = true
          } catch (exchangeError) {
            if (alive) setError(errorMessage(exchangeError, 'Could not finish the sign-in link.'))
          } finally {
            window.history.replaceState(null, '', '/cloud')
          }
        }
        if (!signedInFromLink) {
          try {
            const existing = await cloud<CloudSession>('session')
            if (!alive) return
            applySession(existing)
          } catch (sessionError) {
            if (!alive) return
            if (errorStatus(sessionError) === 401) setSession(null)
            else setError(errorMessage(sessionError, 'Could not load your Tacto Cloud session.'))
          }
        }
      } catch (bootError) {
        if (alive) setError(errorMessage(bootError, 'Could not reach Tacto Cloud.'))
      } finally {
        if (alive) setBusy('')
      }
    }
    void boot()
    return () => { alive = false }
  }, [applySession])
  useEffect(() => { if (deleteOpen) deletePasswordRef.current?.focus() }, [deleteOpen])
  useEffect(() => {
    if (focusAuth.current && !session && status?.enabled && status.configured) {
      focusAuth.current = false
      emailRef.current?.focus()
    }
  }, [session, status])
  useEffect(() => {
    if (focusAccount.current && session) {
      focusAccount.current = false
      accountTitleRef.current?.focus()
    }
  }, [session])
  useEffect(() => {
    if (focusExport.current && exported) {
      focusExport.current = false
      exportTitleRef.current?.focus()
      exportTitleRef.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [exported])

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy('auth'); setError(''); setNotice('')
    try {
      if (mode === 'sign-up') {
        const result = await cloud<SignUpResult>('sign-up', { email, password })
        if (isSession(result)) {
          setNotice('Account created and signed in.')
          applySession(result)
          focusAccount.current = true
        } else {
          setNotice('Check your email and open the confirmation link in this browser.')
        }
      } else {
        const result = await cloud<CloudSession>('sign-in', { email, password })
        setNotice('Signed in.')
        applySession(result)
        focusAccount.current = true
      }
      setPassword('')
      setDeleteOpen(false); setDeletePassword('')
    } catch (authError) {
      setError(errorMessage(authError, 'Authentication failed.'))
    } finally { setBusy('') }
  }
  const signOut = async () => {
    setBusy('sign-out'); setError(''); setNotice('')
    try {
      await cloud<{ ok: true }>('sign-out')
      setSession(null); setSpecs([]); setDraft(null); setExported(null); setPassword('')
      setDeleteOpen(false); setDeletePassword('')
      focusAuth.current = true
      setNotice('Signed out.')
    } catch (signOutError) {
      setError(errorMessage(signOutError, 'Could not sign out.'))
    } finally { setBusy('') }
  }
  const deleteAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy('delete-account'); setError(''); setNotice('')
    try {
      await cloud<{ ok: true }>('delete-account', { password: deletePassword })
      setSession(null); setSpecs([]); setDraft(null); setExported(null); setPassword('')
      setDeleteOpen(false); setDeletePassword('')
      focusAuth.current = true
      setNotice('Your Tacto Cloud account and saved cloud data were deleted.')
    } catch (deleteError) {
      setError(errorMessage(deleteError, 'Could not delete the account.'))
    } finally { setBusy('') }
  }
  const compileDraft = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy('compile'); setError(''); setNotice('')
    try {
      const compiled = await engine<CompileSpecResult>({ action: 'compile-spec', prompt, ...(name.trim() ? { name } : {}) })
      setDraft({ spec: compiled.spec, validation: compiled.validation })
      setExported(null)
      setNotice('Spec compiled locally by the deterministic engine. Review it before saving.')
    } catch (compileError) {
      setError(errorMessage(compileError, 'Could not compile the spec.'))
    } finally { setBusy('') }
  }
  const saveDraft = async () => {
    if (!draft) return
    setBusy('save'); setError(''); setNotice('')
    try {
      const spec = { ...draft.spec, name: name.trim() || draft.spec.name, prompt: prompt.trim() }
      const payload = draft.storedId && draft.storedRevision
        ? { specId: draft.storedId, expectedRevision: draft.storedRevision, name: spec.name, prompt: spec.prompt, spec }
        : { name: spec.name, prompt: spec.prompt, spec }
      const saved = await cloud<{ spec: StoredSpec; validation?: SpecValidation }>('save-spec', payload)
      setDraft({ spec: saved.spec.spec, validation: saved.validation ?? draft.validation, storedId: saved.spec.id, storedRevision: saved.spec.revision })
      setExported(null)
      setName(saved.spec.name)
      setPrompt(saved.spec.prompt)
      const summary: SpecSummary = { id: saved.spec.id, name: saved.spec.name, prompt: saved.spec.prompt, revision: saved.spec.revision, created_at: saved.spec.created_at, updated_at: saved.spec.updated_at }
      setSpecs((current) => [summary, ...current.filter((item) => item.id !== summary.id)].sort((a, b) => b.updated_at.localeCompare(a.updated_at)))
      setNotice(`Saved ${saved.spec.name} as revision ${saved.spec.revision}.`)
    } catch (saveError) {
      setError(errorMessage(saveError, 'Could not save the spec.'))
    } finally { setBusy('') }
  }
  const loadSpec = async (specId: string) => {
    setBusy(`load-${specId}`); setError(''); setNotice('')
    try {
      const loaded = await cloud<{ spec: StoredSpec }>('get-spec', { specId })
      setDraft({ spec: loaded.spec.spec, validation: null, storedId: specId, storedRevision: loaded.spec.revision })
      setExported(null)
      setName(loaded.spec.name)
      setPrompt(loaded.spec.prompt)
      setNotice(`Loaded ${loaded.spec.name}, revision ${loaded.spec.revision}.`)
    } catch (loadError) {
      setError(errorMessage(loadError, 'Could not load that spec.'))
    } finally { setBusy('') }
  }
  const deleteSpec = async (spec: SpecSummary) => {
    if (!window.confirm(`Delete “${spec.name}” from Tacto Cloud? This cannot be undone.`)) return
    setBusy(`delete-${spec.id}`); setError(''); setNotice('')
    try {
      await cloud<{ ok: true }>('delete-spec', { specId: spec.id })
      if (draft?.storedId === spec.id) setDraft(null)
      if (exported?.specId === spec.id) setExported(null)
      setSpecs((current) => current.filter((item) => item.id !== spec.id))
      setNotice(`Deleted ${spec.name}.`)
    } catch (deleteError) {
      setError(errorMessage(deleteError, 'Could not delete that spec.'))
    } finally { setBusy('') }
  }
  const exportSpec = async (specId: string) => {
    setBusy(`export-${specId}`); setError(''); setNotice('')
    try {
      const bundle = await cloud<SpecExport>('export-spec', { specId })
      focusExport.current = true
      setExported(bundle)
      setNotice(`Exported ${bundle.name} (revision ${bundle.revision}) as ${Object.keys(bundle.files).length} portable files.`)
    } catch (exportError) {
      setError(errorMessage(exportError, 'Could not export that spec.'))
    } finally { setBusy('') }
  }
  const copyExport = async (value: string, label: string) => {
    setError('')
    try {
      await writeClipboard(value)
      setNotice(`${label} copied to clipboard.`)
    } catch {
      setError('Clipboard write failed. Use Download instead.')
    }
  }

  const draftStoredId = draft?.storedId

  const messages = (
    <div className="cloud-messages" aria-live="polite">
      {notice && <p className="cloud-note cloud-ok"><CheckCircle size={15} />{notice}</p>}
      {error && <p className="cloud-note cloud-error" role="alert"><Alert size={15} />{error}</p>}
    </div>
  )

  return (
    <section className="resource-page cloud-page">
      <header className="hero hero-sm resource-hero">
        <span className="eyebrow-label">Tacto Cloud</span>
        <h1 className="display">Optional cloud memory</h1>
        <p className="lead">Save design specs, keep account-scoped credits, and prepare managed generation without locking the open catalog behind an account.</p>
      </header>
      {messages}
      {busy === 'boot' ? (
        <div className="wrap narrow"><p className="center-note">Checking cloud availability…</p></div>
      ) : !status || !status.enabled || !status.configured ? (
        <div className="wrap narrow cloud-narrow">
          <article className="cloud-card cloud-off">
            <span className="tag" data-tier="soon">Optional</span>
            <h2 className="h3">Cloud is not enabled in this deployment</h2>
            <p className="muted">The public catalog, registry, compiler and MCP surfaces still work without an account or database. When configured, Tacto Cloud adds saved specs, portable spec export, and managed-generation credits through a same-origin server boundary.</p>
            <p className="cloud-small">Self-hosting? Enable it with the activation steps in <a href="https://github.com/sfaaf131/bali/blob/main/docs/CLOUD.md" target="_blank" rel="noopener noreferrer">docs/CLOUD.md</a>.</p>
            <div className="hero-actions"><Link to="/blocks" className="btn btn-solid">Browse blocks</Link><Link to="/docs" className="btn">Read docs</Link></div>
          </article>
        </div>
      ) : !session ? (
        <div className="wrap narrow cloud-narrow">
          <article className="cloud-card cloud-auth">
            <div className="cloud-card-head">
              <span className="cloud-icon"><Shield size={17} /></span>
              <div><h2 className="h3">Sign in to save specs</h2><p className="muted">Accounts are optional. Sessions use HttpOnly cookies; access tokens are never stored in browser storage.</p></div>
            </div>
            <div className="seg cloud-seg" role="group" aria-label="Authentication mode">
              {(['sign-in', 'sign-up'] as const).map((nextMode) => <button type="button" key={nextMode} className="seg-item" aria-pressed={mode === nextMode} onClick={() => { setMode(nextMode); setPassword(''); setError(''); setNotice('') }}><span>{nextMode === 'sign-in' ? 'Sign in' : 'Create account'}</span></button>)}
            </div>
            <form className="cloud-form" onSubmit={submitAuth}>
              <label className="cloud-field"><span>Email</span><input type="email" ref={emailRef} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} /></label>
              <label className="cloud-field"><span>Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} required minLength={8} maxLength={128} /></label>
              <button type="submit" className="btn btn-solid full" disabled={busy === 'auth'}>{busy === 'auth' ? 'Working…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}</button>
            </form>
            <p className="cloud-small">The catalog remains free and anonymous. Cloud mode only remembers what you explicitly save.</p>
          </article>
        </div>
      ) : (
        <div className="wrap cloud-wrap">
          <div className="cloud-grid">
            <section className="cloud-card" aria-labelledby="cloud-account-title">
              <div className="cloud-card-head">
                <span className="cloud-icon"><Shield size={17} /></span>
                <div><h2 className="h3" id="cloud-account-title" ref={accountTitleRef} tabIndex={-1}>Account</h2><p className="muted">{session.user.email}</p></div>
              </div>
              <AccountFacts account={session.account} />
              <p className="cloud-small">Billing is not active yet. This panel reads the server-side credit ledger foundation; Stripe checkout and customer portal remain disabled until explicitly approved.</p>
              <div className="cloud-actions"><button type="button" className="btn btn-sm" onClick={signOut} disabled={busy === 'sign-out'}>{busy === 'sign-out' ? 'Signing out…' : 'Sign out'}</button><button type="button" className={`btn btn-sm ${deleteOpen ? '' : 'btn-danger'}`} onClick={() => { setDeleteOpen((open) => !open); setDeletePassword(''); setError('') }} disabled={busy === 'delete-account'} aria-expanded={deleteOpen} aria-controls="cloud-delete-confirm">{deleteOpen ? 'Cancel deletion' : 'Delete account'}</button></div>
              {deleteOpen && (
                <form className="cloud-delete-confirm" id="cloud-delete-confirm" onSubmit={deleteAccount}>
                  <p className="cloud-small"><strong>Permanent deletion.</strong> This removes the account, saved specs, credit rows, receipts, and subscription state. Enter your current password to continue.</p>
                  <label className="cloud-field"><span>Current password</span><input type="password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} autoComplete="current-password" required minLength={8} maxLength={128} ref={deletePasswordRef} /></label>
                  <div className="cloud-actions"><button type="submit" className="btn btn-sm btn-danger" disabled={busy === 'delete-account' || deletePassword.length < 8}>{busy === 'delete-account' ? 'Deleting…' : 'Permanently delete'}</button></div>
                </form>
              )}
            </section>

            <section className="cloud-card" aria-labelledby="cloud-create-title">
              <div className="cloud-card-head">
                <span className="cloud-icon"><File size={17} /></span>
                <div><h2 className="h3" id="cloud-create-title">Compile a design spec</h2><p className="muted">The deterministic compiler is free. AI generation and metered credits are a later, separate layer.</p></div>
              </div>
              <form className="cloud-form" onSubmit={compileDraft}>
                <label className="cloud-field"><span>Project name <em>optional</em></span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="Ops dashboard" /></label>
                <label className="cloud-field cloud-field-area"><span>Intent</span><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} required minLength={3} maxLength={600} rows={5} placeholder="A fintech dashboard with key metrics, trends and precise controls" /></label>
                <div className="cloud-actions"><button type="submit" className="btn btn-solid" disabled={busy === 'compile' || prompt.trim().length < 3}>{busy === 'compile' ? 'Compiling…' : 'Compile spec'}</button>{draft && <button type="button" className="btn" onClick={saveDraft} disabled={busy === 'save'}>{busy === 'save' ? 'Saving…' : draft.storedId ? 'Save revision' : 'Save to cloud'}</button>}</div>
              </form>
              {draft && (
                <div className="cloud-draft">
                  <div className="cloud-draft-head"><span className="tag" data-tier={draft.storedId ? 'free' : 'soon'}>{draft.storedId ? `Saved rev ${draft.storedRevision ?? ''}` : 'Unsaved'}</span><h3>{draft.spec.name}</h3></div>
                  <p className="muted">{draft.spec.pages[0]?.h1}</p>
                  <dl className="cloud-facts cloud-draft-facts">
                    <div><dt>Archetype</dt><dd>{draft.spec.archetype}</dd></div>
                    <div><dt>Skin</dt><dd>{draft.spec.dna.skin}</dd></div>
                    <div><dt>Mode</dt><dd>{draft.spec.dna.defaultMode}</dd></div>
                    <div><dt>Sections</dt><dd>{draft.spec.pages[0]?.sections.length ?? 0}</dd></div>
                  </dl>
                  {draft.validation && <p className="cloud-small">Validation: {draft.validation.summary.passed} passed, {draft.validation.summary.warnings} warnings, {draft.validation.summary.errors} errors.</p>}
                  {draftStoredId && <div className="cloud-actions"><button type="button" className="btn btn-sm" onClick={() => void exportSpec(draftStoredId)} disabled={busy === `export-${draftStoredId}`}>{busy === `export-${draftStoredId}` ? 'Exporting…' : 'Export bundle'}</button></div>}
                </div>
              )}
            </section>

            <section className="cloud-card cloud-specs" aria-labelledby="cloud-specs-title">
              <div className="cloud-card-head">
                <span className="cloud-icon"><File size={17} /></span>
                <div><h2 className="h3" id="cloud-specs-title">Saved specs</h2><p className="muted">Private to your account through Postgres row-level security.</p></div>
              </div>
              {specs.length === 0 ? <p className="cloud-empty">No saved specs yet. Compile one above and save it explicitly.</p> : (
                <ul className="cloud-spec-list">
                  {specs.map((spec) => (
                    <li key={spec.id}>
                      <div><strong>{spec.name}</strong><span>rev {spec.revision} · updated <time dateTime={spec.updated_at}>{date(spec.updated_at)}</time></span></div>
                      <div className="cloud-row-actions">
                        <button type="button" className="btn btn-sm" onClick={() => void loadSpec(spec.id)} disabled={busy === `load-${spec.id}`}>{busy === `load-${spec.id}` ? 'Loading…' : 'Load'}</button>
                        <button type="button" className="btn btn-sm" onClick={() => void exportSpec(spec.id)} disabled={busy === `export-${spec.id}`}>{busy === `export-${spec.id}` ? 'Exporting…' : 'Export'}</button>
                        <button type="button" className="btn btn-sm btn-quiet" onClick={() => void deleteSpec(spec)} disabled={busy === `delete-${spec.id}`}>{busy === `delete-${spec.id}` ? 'Deleting…' : 'Delete'}</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {exported && (
                <div className="cloud-export" role="region" aria-labelledby="cloud-export-title">
                  <div className="cloud-export-head">
                    <h3 id="cloud-export-title" ref={exportTitleRef} tabIndex={-1}>Portable export</h3>
                    <span className="cloud-small">{exported.name} · revision {exported.revision} · {Object.keys(exported.files).length} files</span>
                  </div>
                  <p className="cloud-small">Copy or download the generated files. <code>AGENTS.md</code> bundles the agent brief and the exact install command.</p>
                  <div className="cloud-actions">
                    <button type="button" className="btn btn-sm" onClick={() => void copyExport(exported.files['AGENTS.md'] ?? '', 'Agent brief')} disabled={!exported.files['AGENTS.md']}>Copy agent brief</button>
                    <button type="button" className="btn btn-sm" onClick={() => downloadTextFile('tacto-export.json', JSON.stringify({ install: exported.install, files: exported.files }, null, 2))}>Download bundle JSON</button>
                  </div>
                  <div className="cloud-field">
                    <span>Install command</span>
                    <div className="cloud-export-row">
                      <code>{exported.install}</code>
                      <button type="button" className="btn btn-sm" onClick={() => void copyExport(exported.install, 'Install command')}>Copy</button>
                    </div>
                  </div>
                  <ul className="cloud-export-files">
                    {Object.entries(exported.files).map(([path, content]) => (
                      <li key={path}>
                        <div><strong>{path}</strong><span>{content.length.toLocaleString()} chars</span></div>
                        <div className="cloud-row-actions">
                          <button type="button" className="btn btn-sm" onClick={() => void copyExport(content, path)} aria-label={`Copy ${path}`}>Copy</button>
                          <button type="button" className="btn btn-sm btn-quiet" onClick={() => downloadTextFile(path, content)} aria-label={`Download ${path}`}>Download</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </section>
  )
}
