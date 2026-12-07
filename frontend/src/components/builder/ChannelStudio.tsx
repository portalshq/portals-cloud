'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@ui-sdk/react/dialog'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import { Clapperboard, Plus, Radio, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MagicLinkForm } from '@/components/account/MagicLinkForm'
import { costs, formats, mechanics, queryConfig, type BuilderQuery, type BuildData, type Draft } from '@/lib/builder/spec'
import { trackEvent } from '@/lib/leads/analytics-client'
import { ProgramStage, ProgramsEmpty } from './programs'
import './builder-studio.css'
import { CTAButton } from '../CTAButton'
import { AssetsPanel } from './AssetsPanel'

type State = { credits: number; programs: Draft[]; assets: { id: string; mime: string }[] }
type Publication = {version: number; publishedAt: string}
type Release = {version: number; state: 'queued' | 'building' | 'review_required' | 'failed' | 'published'; url?: string}
const releaseStatus: Record<Release['state'], string> = {
  queued: 'Release request queued.',
  building: 'Preparing the application bundle.',
  review_required: 'Review the application bundle before publishing.',
  failed: 'The release could not be prepared.',
  published: 'Published in Channels.',
}
type Message = UIMessage<unknown, BuildData>
type Tab = 'stage' | 'programs' | 'assets'
const examples = [
  { title: 'Space heist', prompt: 'A space station heist' },
  { title: 'Music trivia', prompt: 'A live music trivia show' },
  { title: 'Interactive Q&A', prompt: 'An interactive Q&A where viewers ask questions to a fictional character' },
]
const traceLabels: Record<string, string> = {
  planInteractiveProgram: 'Planning the program',
  createUIComponent: 'Creating a stage component',
  generateSceneImage: 'Generating a scene image',
  generateSceneVideo: 'Generating a scene video',
  composeProgramApp: 'Composing the playable program',
  validateProgramApp: 'Validating the program',
}

async function payload<T>(response: Response): Promise<T> {
  const data = await response.json()
  if (!response.ok) throw new Error(JSON.stringify(data))
  return data as T
}

export function ChannelStudio({ accountId, query }: { accountId?: string; query: BuilderQuery }) {
  const seed = useMemo(() => queryConfig(query), [query])
  const [state, setState] = useState<State>()
  const [prompt, setPrompt] = useState(seed.prompt)
  const [config, setConfig] = useState(seed.config)
  const [program, setProgram] = useState<Draft>()
  const [tab, setTab] = useState<Tab>('stage')
  const [dialog, setDialog] = useState<'claim' | 'credits' | 'publish' | 'history'>()
  const [history, setHistory] = useState<Publication[]>()
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const [undo, setUndo] = useState<string>()
  const [release, setRelease] = useState<{id: string; result: Release | null}>()
  const currentRelease = release && release.id === program?.id ? release.result : null
  const programId = program?.id
  const [claimPending, setClaimPending] = useState(query.claim === '1')
  const refreshing = useRef<Promise<State> | undefined>(undefined)
  const suffix = accountId ? `?accountId=${encodeURIComponent(accountId)}` : ''
  const transport = useMemo(() => new DefaultChatTransport<Message>({ api: '/api/builder/agent' }), [])
  const report = useCallback((cause: unknown) => {
    const message = cause instanceof Error ? cause.message : 'Please try again.'
    try {
      const data = JSON.parse(message)
      if (data.code === 'auth_required') { setDialog('claim'); void trackEvent('channel_claim_gate_shown'); return }
      if (data.code === 'insufficient_credits') { setDialog('credits'); void trackEvent('channel_credits_paywall_shown'); return }
      setError(data.error || message)
    } catch { setError(message) }
  }, [])
  const refresh = useCallback(async () => {
    if (refreshing.current) return refreshing.current
    const run = async () => {
      const url = `/api/builder${suffix}`
      let next = await payload<State & { initialized?: boolean }>(await fetch(url, { cache: 'no-store' }))
      if (next.initialized) next = await payload<State>(await fetch(url, { cache: 'no-store' }))
      if (!Array.isArray(next.programs)) throw new Error('Please enable cookies to use the private sandbox.')
      setState(next)
      return next
    }
    refreshing.current = run().finally(() => { refreshing.current = undefined })
    return refreshing.current
  }, [suffix])
  const { sendMessage, messages, setMessages, status, stop } = useChat<Message>({
    transport,
    onData(part) {
      if (part.type === 'data-credits') setState(previous => previous && { ...previous, credits: part.data })
      if (part.type === 'data-program') {
        setProgram(part.data)
        const url = new URL(window.location.href)
        url.searchParams.set('program', part.data.id)
        url.searchParams.delete('new')
        window.history.replaceState(null, '', url)
        void trackEvent('channel_builder_result_viewed', { format: part.data.config.format })
      }
    },
    onError: report,
    onFinish() { void refresh().catch(report) },
  })
  const building = status === 'streaming' || status === 'submitted'
  useEffect(() => {
    if (!accountId || !programId) return
    const id = programId
    const controller = new AbortController()
    let timer: number | undefined
    const params = new URLSearchParams({accountId, releaseFor: programId})
    async function poll() {
      try {
        const {release: result} = await payload<{release: Release | null}>(await fetch(`/api/builder?${params}`, {
          cache: 'no-store', signal: controller.signal,
        }))
        if (!controller.signal.aborted) setRelease(previous => {
          if (!result && previous?.id === id && previous.result) return previous
          return {id, result}
        })
      } catch (cause) {
        if (!controller.signal.aborted) report(cause)
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(poll, 10_000)
      }
    }
    void poll()
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [accountId, programId, report])
  const currentAssetMime = Object.fromEntries(state?.assets.map(asset => [asset.id, asset.mime]) || [])
  useEffect(() => {
    let active = true
    void refresh().then(data => {
      if (!active) return
      const open = data.programs.find(item => item.id === seed.programId)
      if (open) {
        setProgram(open); setConfig(open.config); setPrompt(open.prompt)
      } else if (!seed.isNew && data.programs.length) setTab('programs')
    }).catch(report)
    void trackEvent('channel_builder_viewed', { format: seed.config.format })
    return () => { active = false }
  }, [refresh, report, seed])
  useEffect(() => {
    if (!undo) return
    const timeout = window.setTimeout(() => setUndo(undefined), 6000)
    return () => window.clearTimeout(timeout)
  }, [undo])
  function claim(action: string) {
    setDialog('claim')
    void trackEvent('channel_claim_gate_shown', { action })
  }
  function newProgram() {
    const url = new URL(window.location.href)
    url.searchParams.set('new', '1')
    url.searchParams.delete('program')
    window.history.replaceState(null, '', url)
    setTab('stage'); setProgram(undefined); setMessages([]); setPrompt(seed.prompt); setConfig(seed.config)
    // setSelected([]); 
    setRelease(undefined); setError('')
  }
  function openProgram(item: Draft, remix = false) {
    setProgram(remix ? undefined : item); setConfig(item.config); setPrompt(item.prompt)
    setTab('stage'); setMessages([]); setError('')
    // setSelected([...new Set(item.spec.beats.flatMap(beat => beat.assetId ? [beat.assetId] : []))].slice(0, 4))
    const url = new URL(window.location.href)
    if (remix) { url.searchParams.set('new', '1'); url.searchParams.delete('program') }
    else { url.searchParams.delete('new'); url.searchParams.set('program', item.id) }
    window.history.replaceState(null, '', url)
  }
  async function build() {
    if (!state || building || working || !prompt.trim()) return
    if (!accountId && (state.credits === 0 || config.depth === 'production')) return claim('build')
    if (accountId && state.credits < costs.build) {
      setDialog('credits'); void trackEvent('channel_credits_paywall_shown', { action: 'build' }); return
    }
    setError(''); setMessages([])
    void trackEvent('channel_builder_build_requested', { format: config.format, depth: config.depth })
    try {
      await sendMessage({ text: prompt.trim() }, { body: { accountId, programId: program?.id, config, prompt: prompt.trim() } })
    } catch (cause) { report(cause) }
  }
  async function change(id: string, action: 'publish' | 'archive' | 'restore', version?: number) {
    if (!accountId) return claim(action)
    setWorking(true); setError('')
    try {
      const response = await payload<{release?: Release}>(await fetch('/api/builder', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action, accountId, version }) }))
      if (action === 'publish' && response.release) {
        setRelease({id, result: response.release})
        return
      }
      await refresh()
      if (action === 'archive') { setUndo(id); if (program?.id === id) setProgram(undefined) }
      if (action === 'restore') setUndo(undefined)
    } catch (cause) { report(cause) }
    finally { setWorking(false) }
  }
  async function showHistory(programId: string) {
    if (!accountId) return
    setError('')
    setHistory(undefined)
    setWorking(true)
    try {
      const params = new URLSearchParams({accountId, historyFor: programId})
      const result = await payload<{history: Publication[]}>(await fetch(`/api/builder?${params}`))
      setHistory(result.history)
      setDialog('history')
    } catch (cause) { report(cause) }
    finally { setWorking(false) }
  }
  async function retryClaim() {
    setWorking(true); setError('')
    try {
      const { programId } = await payload<{ programId?: string }>(await fetch('/api/builder', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accountId, programId: seed.programId }),
      }))
      const next = await refresh()
      const claimed = next.programs.find(item => item.id === programId)
      if (claimed) openProgram(claimed)
      const url = new URL(window.location.href)
      url.searchParams.delete('claim')
      window.history.replaceState(null, '', url)
      setClaimPending(false)
    } catch (cause) { report(cause) }
    finally { setWorking(false) }
  }
  async function upload(file?: File) {
    if (!file) return
    setWorking(true); setError('')
    try {
      const asset = await payload<{ id: string }>(await fetch(`/api/builder/assets${suffix}`, {
        method: 'POST', body: file, headers: { 'Content-Type': file.type },
      }))
      await refresh()
      // setSelected(previous => [...previous.slice(-3), asset.id])
    } catch (cause) { report(cause) }
    finally { setWorking(false) }
  }
  async function checkout(pack: 'starter' | 'pro') {
    setWorking(true); setError('')
    try {
      const result = await payload<{ url: string }>(await fetch('/api/stripe/checkout/credits', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accountId, pack }),
      }))
      void trackEvent('channel_credits_checkout_opened', { pack })
      location.assign(result.url)
    } catch (cause) { report(cause) }
    finally { setWorking(false) }
  }
  function exportSpec() {
    if (!accountId) return claim('export')
    if (!program) return
    const url = URL.createObjectURL(new Blob([JSON.stringify({ config: program.config, spec: program.spec }, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url; link.download = `${program.id}.json`; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    void trackEvent('channel_program_exported')
  }
  const next = new URLSearchParams()
  next.set('claim', '1')
  if (program) next.set('program', program.id)
  const trace = messages.filter(message => message.role === 'assistant').flatMap(message => message.parts.flatMap(part => part.type === 'data-step' ? [part] : []))
  return <main className="builder-studio">
    {/* {error && <p className="builder-error" role="alert">{error} {!state && <button onClick={() => void refresh().then(() => setError('')).catch(report)}>Retry</button>}</p>} */}
    {claimPending && accountId && <p role="status">Your sandbox has not transferred yet. <button disabled={working || building} onClick={() => void retryClaim()}>Finish claiming</button></p>}
      <header className="builder-header">
        <div className="flex items-center md:pl-20 gap-30">
        {/* <p className="t-m2 builder-kicker"><Radio size={14} aria-hidden /> Portals channel studio</p> */}
          <h1 className="t-p-sans pt-5 hidden sm:block">My channel</h1>
          <CTAButton className="rounded-[999px]!" onClick={newProgram} disabled={building || working}><Plus size={15} aria-hidden /> New program</CTAButton>
        </div>
        <div className="flex items-center gap-[10px]">
        <CTAButton appearance="interactive" className="rounded-full! t-p-sm-sans" onClick={() => setDialog('credits')} aria-label="Credits and billing" aria-busy={building}>
          {!state ? 'Checking credits' : accountId ? `${state.credits.toLocaleString()} credits` : `${state.credits}/${costs.sandbox}`}
        </CTAButton>
        </div>
    </header>
<div className="builder-container">
    <Tabs value={tab} onValueChange={value => value && setTab(value as Tab)}>
      <div className="builder-navbar">
        <TabsList aria-label="Studio views"><TabsTab className="t-p-sm-sans" value="stage">Build</TabsTab><TabsTab className="t-p-sm-sans" value="programs">Programs</TabsTab><TabsTab className="t-p-sm-sans" value="assets">Assets</TabsTab></TabsList>
      </div>

      <TabsPanel value="stage" data-panel="stage">
        <div className="builder-stage">
          {program ? <ProgramStage key={`${program.id}:${program.version}`} program={program} accountId={accountId} assetMime={currentAssetMime} onPlay={() => void trackEvent('channel_sandbox_interaction')} />
            : <div className="builder-empty">
              <h2 className="t-h3-sans text-balance">Launch to a live audience</h2>
              <p className="t-p-sm-sans tracking-wide italic">Interactive shows, Q&A's, and more put your audience in the story.</p>
              <div className="builder-starters">{examples.map(({title, prompt}, index) => <button key={title} onClick={() => setPrompt(prompt)}>{title}</button>)}</div>
            </div>}
          {(building || trace.length > 0) && <details className="builder-trace" open={building || undefined}>
            <summary>Build trace</summary><ol aria-live="polite">{trace.map(({ id, data }) => <li key={id}>{traceLabels[data.tool] || data.tool} · {data.state}</li>)}</ol>
            {building && <p role="status">Building your program…</p>}
          </details>}
        </div>
        {program && <div className="builder-actions builder-row">
          {!accountId && <button disabled={building} onClick={() => claim('save')}>Save to account</button>}
          <button disabled={working || building || currentRelease?.version === program.version} data-agent-confirm="Request a release" onClick={() => accountId ? setDialog('publish') : claim('publish')}>Publish to Channels</button>
          {currentRelease && <span role="status">{releaseStatus[currentRelease.state]}</span>}
          {currentRelease?.url && <a href={currentRelease.url} target="_blank" rel="noreferrer">Open in Channels</a>}
          <button onClick={exportSpec}>Export spec</button>
          {accountId && program.publishedVersion && <button disabled={working} onClick={() => void showHistory(program.id)}>Version history</button>}
        </div>}
      </TabsPanel>
      <TabsPanel value="programs" data-panel="programs">
        {state?.programs.length && state.programs.length > 0 ? <div className="builder-gallery">{state?.programs.map(item => <article key={item.id}>
          <p className="t-m2">{item.publishedVersion === item.version ? 'Published' : item.publishedVersion ? `Draft · v${item.publishedVersion} published` : 'Draft'} · v{item.version}</p><h2>{item.spec.title}</h2><p>{item.spec.tagline}</p>
          <div className="builder-row"><button disabled={building || working} onClick={() => openProgram(item)}>Open stage</button><button disabled={building || working} onClick={() => openProgram(item, true)}>Remix</button>
            {accountId && item.publishedVersion && <button disabled={working} onClick={() => void showHistory(item.id)}>Version history</button>}
            {accountId && <button disabled={building || working} onClick={() => void change(item.id, 'archive')}>Archive</button>}</div>
        </article>)}</div> : <ProgramsEmpty />}
        {undo && <p role="status">Program archived. <button disabled={working} onClick={() => void change(undo, 'restore')}>Undo</button></p>}
      </TabsPanel>
      <TabsPanel value="assets" data-panel="assets">
        <AssetsPanel uploadFunc={upload} state={state} suffix={suffix} />
      </TabsPanel>
    </Tabs>
    <form className="builder-composer" onSubmit={event => { event.preventDefault(); void build() }}>
          <button type="button" className="builder-attachment" onClick={() => setTab('assets')}>
              <span className="flex items-center"><Plus size={15} aria-hidden />{' '}Add your characters, products, or clips</span>
              <span className="text-[#c2c2c2] t-p-sm-sans text-sm">Up to 4</span>
              {/* ({selected.length}/4) */}
              </button>
          <textarea id="builder-prompt" required maxLength={2000} rows={3} value={prompt} placeholder={"Describe your show using natural language."}
            onChange={event => setPrompt(event.target.value)} onKeyDown={event => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void build() }
            }} />
          {/* <div className="builder-config">
            <label>Format<select value={config.format} onChange={e => setConfig({ ...config, format: e.target.value as typeof config.format })}>{Object.entries(formats).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label>Theme<select value={config.theme} onChange={e => setConfig({ ...config, theme: e.target.value as typeof config.theme })}><option value="portals">Portals navy & coral</option><option value="prism">Nocturnal prism</option><option value="cinematic">Cinematic dark</option></select></label>
            <label>Ratio<select value={config.ratio} onChange={e => setConfig({ ...config, ratio: e.target.value as typeof config.ratio })}>{['16:9', '9:16', '1:1'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label>Beats<select value={config.beats} onChange={e => setConfig({ ...config, beats: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6].map(value => <option key={value}>{value}</option>)}</select></label>
            <label>Build depth<select value={config.depth} onChange={e => setConfig({ ...config, depth: e.target.value as typeof config.depth })}><option value="prototype">Prototype</option><option value="production">Full production</option></select></label>
          </div> */}
          {/* <details className="builder-options"><summary>Mechanics, pacing and assets</summary>
            <fieldset className="builder-row"><legend>Mechanics</legend>{mechanics.map(mechanic => <label key={mechanic}><input type="checkbox" checked={config.mechanics.includes(mechanic)}
              onChange={event => setConfig({ ...config, mechanics: event.target.checked ? [...config.mechanics, mechanic] : config.mechanics.filter(item => item !== mechanic) })} /> {mechanic}</label>)}</fieldset>
            <label>Voting window: {config.seconds}s <input type="range" min={10} max={60} value={config.seconds} onChange={e => setConfig({ ...config, seconds: Number(e.target.value) })} /></label>
          </details> */}
          <div className="builder-submit builder-row">
            {/* <small className="t-m2">{accountId ? config.depth === 'production' ? '5–105 credits, depending on tools used' : '5 credits per build' : '1 sandbox turn per build'}</small> */}
            
            {building ? <CTAButton className="builder-primary" disabled={building || working} type="button" onClick={() => void stop()}>Stop</CTAButton> : <CTAButton className="builder-primary" data-agent-confirm="" disabled={!state || working || !prompt.trim()} type="submit">{program ? 'Send' : 'Build program'}</CTAButton>}
          </div>
        </form>
    </div>
    <Dialog open={!!dialog} onOpenChange={open => !open && setDialog(undefined)}>
      <DialogBackdrop className="builder-dialog-backdrop" />
      <DialogContent className="builder-dialog">
        <DialogTitle>{dialog === 'claim' ? 'Claim your program' : dialog === 'publish' ? 'Publish your program?' : dialog === 'history' ? 'Version history' : 'Credits and billing'}</DialogTitle>
        <DialogDescription>{dialog === 'claim' ? 'Open your secure link in this browser to move this sandbox into your account.' : dialog === 'publish' ? 'Request a Channels release for this draft. Publishing is free. A public link becomes available after the release is reviewed and deployed.' : dialog === 'history' ? 'Published versions of this program, newest first.' : 'You only spend paid credits when you build or generate media.'}</DialogDescription>
        {dialog === 'history' && history && (history.length > 0 ? <ol>
          {history.map(entry => <li key={entry.version}>Version {entry.version} · <time dateTime={entry.publishedAt}>{new Date(entry.publishedAt).toLocaleString()}</time></li>)}
        </ol> : <p>No publication history has been recorded for this program.</p>)}
        {dialog === 'claim' && <div onSubmitCapture={() => void trackEvent('channel_signup_started')}><MagicLinkForm next={`/account?${next}`} /></div>}
        {dialog === 'publish' && program && <button className="builder-primary" disabled={working} onClick={() => { setDialog(undefined); void change(program.id, 'publish', program.version) }}>Request release</button>}
        {dialog === 'credits' && <div className="builder-row">{accountId ? <>
          <button disabled={working} onClick={() => void checkout('starter')}>Buy 1,000 credits</button>
          <button disabled={working} onClick={() => void checkout('pro')}>Buy 5,000 credits</button>
        </> : <button onClick={() => claim('credits')}>Sign in to claim your work</button>}</div>}
        {error && <p className="builder-error" role="alert">{error}</p>}
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>
  </main>
}
