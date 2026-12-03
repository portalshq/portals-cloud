'use client'

import {useChat} from '@ai-sdk/react'
import {DefaultChatTransport, type UIMessage} from 'ai'
import {Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle} from '@ui-sdk/react/dialog'
import {Tabs, TabsList, TabsPanel, TabsTab} from '@ui-sdk/react/tabs'
import {Clapperboard, Plus, Radio, Sparkles} from 'lucide-react'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {MagicLinkForm} from '@/components/account/MagicLinkForm'
import {costs, formats, mechanics, queryConfig, type BuilderQuery, type BuildData, type Draft} from '@/lib/builder/spec'
import {trackEvent} from '@/lib/leads/analytics-client'
import {ProgramStage} from './ProgramStage'
import './builder-studio.css'

type State = {credits: number; programs: Draft[]; assets: {id: string; mime: string}[]}
type Message = UIMessage<unknown, BuildData>
type Tab = 'stage' | 'programs' | 'assets'
const examples = ['An orbital station mystery where the audience decides which signal to follow', 'A live music trivia show with three rounds and a final audience vote', 'An interactive brand reveal where viewers choose the next scene']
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

export function ChannelStudio({accountId, query}: {accountId?: string; query: BuilderQuery}) {
  const seed = useMemo(() => queryConfig(query), [query])
  const [state, setState] = useState<State>()
  const [prompt, setPrompt] = useState(seed.prompt)
  const [config, setConfig] = useState(seed.config)
  const [selected, setSelected] = useState<string[]>([])
  const [program, setProgram] = useState<Draft>()
  const [tab, setTab] = useState<Tab>('stage')
  const [dialog, setDialog] = useState<'claim' | 'credits' | 'publish'>()
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const [undo, setUndo] = useState<string>()
  const [shareUrl, setShareUrl] = useState('')
  const [claimPending, setClaimPending] = useState(query.claim === '1')
  const refreshing = useRef<Promise<State> | undefined>(undefined)
  const suffix = accountId ? `?accountId=${encodeURIComponent(accountId)}` : ''
  const transport = useMemo(() => new DefaultChatTransport<Message>({api: '/api/builder/agent'}), [])
  const report = useCallback((cause: unknown) => {
    const message = cause instanceof Error ? cause.message : 'Please try again.'
    try {
      const data = JSON.parse(message)
      if (data.code === 'auth_required') {setDialog('claim'); void trackEvent('channel_claim_gate_shown'); return}
      if (data.code === 'insufficient_credits') {setDialog('credits'); void trackEvent('channel_credits_paywall_shown'); return}
      setError(data.error || message)
    } catch { setError(message) }
  }, [])
  const refresh = useCallback(async () => {
    if (refreshing.current) return refreshing.current
    const run = async () => {
      const url = `/api/builder${suffix}`
      let next = await payload<State & {initialized?: boolean}>(await fetch(url, {cache: 'no-store'}))
      if (next.initialized) next = await payload<State>(await fetch(url, {cache: 'no-store'}))
      if (!Array.isArray(next.programs)) throw new Error('Please enable cookies to use the private sandbox.')
      setState(next)
      return next
    }
    refreshing.current = run().finally(() => {refreshing.current = undefined})
    return refreshing.current
  }, [suffix])
  const {sendMessage, messages, setMessages, status, stop} = useChat<Message>({
    transport,
    onData(part) {
      if (part.type === 'data-credits') setState(previous => previous && {...previous, credits: part.data})
      if (part.type === 'data-program') {
        setProgram(part.data)
        setShareUrl('')
        const url = new URL(window.location.href)
        url.searchParams.set('program', part.data.id)
        url.searchParams.delete('new')
        window.history.replaceState(null, '', url)
        void trackEvent('channel_program_build_completed', {format: part.data.config.format})
      }
    },
    onError: report,
    onFinish() {void refresh().catch(report)},
  })
  const building = status === 'streaming' || status === 'submitted'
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
    void trackEvent('channel_builder_viewed', {format: seed.config.format})
    return () => {active = false}
  }, [refresh, report, seed])
  useEffect(() => {
    if (!undo) return
    const timeout = window.setTimeout(() => setUndo(undefined), 6000)
    return () => window.clearTimeout(timeout)
  }, [undo])
  function claim(action: string) {
    setDialog('claim')
    void trackEvent('channel_claim_gate_shown', {action})
  }
  function newProgram() {
    const url = new URL(window.location.href)
    url.searchParams.set('new', '1')
    url.searchParams.delete('program')
    window.history.replaceState(null, '', url)
    setTab('stage'); setProgram(undefined); setMessages([]); setPrompt(seed.prompt); setConfig(seed.config)
    setSelected([]); setShareUrl(''); setError('')
  }
  function openProgram(item: Draft, remix = false) {
    setProgram(remix ? undefined : item); setConfig(item.config); setPrompt(item.prompt)
    setTab('stage'); setMessages([]); setError(''); setShareUrl('')
    setSelected([...new Set(item.spec.beats.flatMap(beat => beat.assetId ? [beat.assetId] : []))].slice(0, 4))
    const url = new URL(window.location.href)
    if (remix) {url.searchParams.set('new', '1'); url.searchParams.delete('program')}
    else {url.searchParams.delete('new'); url.searchParams.set('program', item.id)}
    window.history.replaceState(null, '', url)
  }
  async function build() {
    if (!state || building || working || !prompt.trim()) return
    if (!accountId && (state.credits === 0 || config.depth === 'production')) return claim('build')
    if (accountId && state.credits < costs.build) {
      setDialog('credits'); void trackEvent('channel_credits_paywall_shown', {action: 'build'}); return
    }
    setError(''); setMessages([])
    void trackEvent('channel_program_build_started', {format: config.format, depth: config.depth})
    try {
      await sendMessage({text: prompt.trim()}, {body: {accountId, programId: program?.id, config, prompt: prompt.trim(), assets: selected}})
    } catch (cause) {report(cause)}
  }
  async function change(id: string, action: 'publish' | 'archive' | 'restore', version?: number) {
    if (!accountId) return claim(action)
    setWorking(true); setError('')
    try {
      await payload(await fetch('/api/builder', {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({id, action, accountId, version})}))
      const next = await refresh()
      if (action === 'archive') {setUndo(id); if (program?.id === id) setProgram(undefined)}
      if (action === 'restore') setUndo(undefined)
      if (action === 'publish') {
        setProgram(next.programs.find(item => item.id === id))
        setShareUrl(`${location.origin}/account/watch/${id}`)
        void trackEvent('channel_program_published')
      }
    } catch (cause) {report(cause)}
    finally {setWorking(false)}
  }
  async function retryClaim() {
    setWorking(true); setError('')
    try {
      const {programId} = await payload<{programId?: string}>(await fetch('/api/builder', {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({accountId, programId: seed.programId}),
      }))
      const next = await refresh()
      const claimed = next.programs.find(item => item.id === programId)
      if (claimed) openProgram(claimed)
      const url = new URL(window.location.href)
      url.searchParams.delete('claim')
      window.history.replaceState(null, '', url)
      setClaimPending(false)
    } catch (cause) {report(cause)}
    finally {setWorking(false)}
  }
  async function upload(file?: File) {
    if (!file) return
    setWorking(true); setError('')
    try {
      const asset = await payload<{id: string}>(await fetch(`/api/builder/assets${suffix}`, {
        method: 'POST', body: file, headers: {'Content-Type': file.type},
      }))
      await refresh()
      setSelected(previous => [...previous.slice(-3), asset.id])
    } catch (cause) {report(cause)}
    finally {setWorking(false)}
  }
  async function checkout(pack: 'starter' | 'pro') {
    setWorking(true); setError('')
    try {
      const result = await payload<{url: string}>(await fetch('/api/stripe/checkout/credits', {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({accountId, pack}),
      }))
      void trackEvent('channel_credits_checkout_started', {pack})
      location.assign(result.url)
    } catch (cause) {report(cause)}
    finally {setWorking(false)}
  }
  function exportSpec() {
    if (!accountId) return claim('export')
    if (!program) return
    const url = URL.createObjectURL(new Blob([JSON.stringify({config: program.config, spec: program.spec}, null, 2)], {type: 'application/json'}))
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
    <header className="builder-header">
      <div><p className="t-m2 builder-kicker"><Radio size={14} aria-hidden /> Portals channel studio</p><h1>Channel</h1></div>
      <button className="builder-credits t-m2" onClick={() => setDialog('credits')} aria-label="Credits and billing" aria-busy={building}>
        <span aria-hidden />{!state ? 'Checking credits' : accountId ? `${state.credits.toLocaleString()} credits` : `Sandbox · ${state.credits}/${costs.sandbox} builds`}
      </button>
    </header>
    {error && <p className="builder-error" role="alert">{error} {!state && <button onClick={() => void refresh().then(() => setError('')).catch(report)}>Retry</button>}</p>}
    {claimPending && accountId && <p role="status">Your sandbox has not transferred yet. <button disabled={working || building} onClick={() => void retryClaim()}>Finish claiming</button></p>}
    <Tabs value={tab} onValueChange={value => value && setTab(value as Tab)}>
      <div className="builder-navbar">
        <TabsList aria-label="Studio views"><TabsTab value="stage">Build stage</TabsTab><TabsTab value="programs">Programs</TabsTab><TabsTab value="assets">Assets</TabsTab></TabsList>
        <button type="button" onClick={newProgram} disabled={building || working}><Plus size={16} aria-hidden /> New program</button>
      </div>
      <TabsPanel value="stage">
        <div className="builder-stage">
          {program ? <ProgramStage key={`${program.id}:${program.version}`} program={program} accountId={accountId} assetMime={currentAssetMime} onPlay={() => void trackEvent('channel_sandbox_interaction')} />
            : <div className="builder-empty"><Clapperboard size={30} aria-hidden /><p className="t-m2">Private sandbox</p><h2>Put your audience<br />in the story.</h2><p>Describe a program and play the first draft right here.</p>
              <div className="builder-starters">{examples.map((example, index) => <button key={example} onClick={() => setPrompt(example)}>{['Orbital mystery', 'Music trivia', 'Brand reveal'][index]}</button>)}</div>
            </div>}
          {(building || trace.length > 0) && <details className="builder-trace" open={building || undefined}>
            <summary>Build trace</summary><ol aria-live="polite">{trace.map(({id, data}) => <li key={id}>{traceLabels[data.tool] || data.tool} · {data.state}</li>)}</ol>
            {building && <p role="status">Building your program…</p>}
          </details>}
        </div>
        {program && <div className="builder-actions builder-row">
          {!accountId && <button disabled={building} onClick={() => claim('save')}>Save to account</button>}
          <button disabled={working || building || program.publishedVersion === program.version} data-agent-confirm="Publish this version for credits" onClick={() => accountId ? setDialog('publish') : claim('publish')}>Publish program</button>
          <button disabled={building} onClick={() => {
            if (!accountId) return claim('share')
            if (!program.publishedVersion) return setDialog('publish')
            setShareUrl(`${location.origin}/account/watch/${program.id}`)
          }}>Share link</button>
          <button onClick={exportSpec}>Export spec</button>
          {shareUrl && <a href={shareUrl} target="_blank" rel="noreferrer">Open public program</a>}
        </div>}
        <form className="builder-composer" onSubmit={event => {event.preventDefault(); void build()}}>
          <label htmlFor="builder-prompt" className="t-m2">Program brief</label>
          <textarea id="builder-prompt" required maxLength={2000} rows={3} value={prompt} placeholder="What should your audience be able to do?"
            onChange={event => setPrompt(event.target.value)} onKeyDown={event => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {event.preventDefault(); void build()}
            }} />
          <div className="builder-config">
            <label>Format<select value={config.format} onChange={e => setConfig({...config, format: e.target.value as typeof config.format})}>{Object.entries(formats).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label>Theme<select value={config.theme} onChange={e => setConfig({...config, theme: e.target.value as typeof config.theme})}><option value="portals">Portals navy & coral</option><option value="prism">Nocturnal prism</option><option value="cinematic">Cinematic dark</option></select></label>
            <label>Ratio<select value={config.ratio} onChange={e => setConfig({...config, ratio: e.target.value as typeof config.ratio})}>{['16:9', '9:16', '1:1'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label>Beats<select value={config.beats} onChange={e => setConfig({...config, beats: Number(e.target.value)})}>{[1, 2, 3, 4, 5, 6].map(value => <option key={value}>{value}</option>)}</select></label>
            <label>Build depth<select value={config.depth} onChange={e => setConfig({...config, depth: e.target.value as typeof config.depth})}><option value="prototype">Prototype</option><option value="production">Full production</option></select></label>
          </div>
          <details className="builder-options"><summary>Mechanics, pacing and assets</summary>
            <fieldset className="builder-row"><legend>Mechanics</legend>{mechanics.map(mechanic => <label key={mechanic}><input type="checkbox" checked={config.mechanics.includes(mechanic)}
              onChange={event => setConfig({...config, mechanics: event.target.checked ? [...config.mechanics, mechanic] : config.mechanics.filter(item => item !== mechanic)})} /> {mechanic}</label>)}</fieldset>
            <label>Voting window: {config.seconds}s <input type="range" min={10} max={60} value={config.seconds} onChange={e => setConfig({...config, seconds: Number(e.target.value)})} /></label>
            <button type="button" onClick={() => setTab('assets')}>Choose assets ({selected.length}/4)</button>
          </details>
          <div className="builder-submit builder-row"><small className="t-m2">{accountId ? config.depth === 'production' ? '5–105 credits, depending on tools used' : '5 credits per build' : '1 sandbox turn per build'}</small>
            {building ? <button type="button" onClick={() => void stop()}>Stop build</button> : <button className="builder-primary" data-agent-confirm="" disabled={!state || working || !prompt.trim()} type="submit"><Sparkles size={15} aria-hidden /> {program ? 'Iterate program' : 'Build program'}</button>}
          </div>
        </form>
      </TabsPanel>
      <TabsPanel value="programs">
        <div className="builder-gallery">{state?.programs.map(item => <article key={item.id}>
          <p className="t-m2">{item.publishedVersion === item.version ? 'Published' : item.publishedVersion ? `Draft · v${item.publishedVersion} published` : 'Draft'} · v{item.version}</p><h2>{item.spec.title}</h2><p>{item.spec.tagline}</p>
          <div className="builder-row"><button disabled={building || working} onClick={() => openProgram(item)}>Open stage</button><button disabled={building || working} onClick={() => openProgram(item, true)}>Remix</button>
            {accountId && <button disabled={building || working} onClick={() => void change(item.id, 'archive')}>Archive</button>}</div>
        </article>)}</div>
        {state?.programs.length === 0 && <p>No programs yet. Start with a new program.</p>}
        {undo && <p role="status">Program archived. <button disabled={working} onClick={() => void change(undo, 'restore')}>Undo</button></p>}
      </TabsPanel>
      <TabsPanel value="assets">
        <div className="builder-asset-bar"><label>Upload reference media <input type="file" accept="image/png,image/jpeg,image/webp,video/mp4" disabled={!state || working || building}
          onChange={event => {void upload(event.target.files?.[0]); event.target.value = ''}} /></label><span>4 MB per upload</span></div>
        <div className="builder-gallery">{state?.assets.map((asset, index) => {
          const url = `/api/builder/assets/${asset.id}${suffix}`
          return <article key={asset.id}>{asset.mime.startsWith('video') ? <video controls src={url} preload="none" /> : <img src={url} alt="" loading="lazy" decoding="async" />}
            <button aria-pressed={selected.includes(asset.id)} disabled={!selected.includes(asset.id) && selected.length >= 4}
              onClick={() => setSelected(items => items.includes(asset.id) ? items.filter(id => id !== asset.id) : [...items, asset.id])}>{selected.includes(asset.id) ? 'Remove' : 'Attach'} asset {index + 1}</button></article>
        })}</div>
      </TabsPanel>
    </Tabs>
    <Dialog open={!!dialog} onOpenChange={open => !open && setDialog(undefined)}>
      <DialogBackdrop className="builder-dialog-backdrop" />
      <DialogContent className="builder-dialog">
        <DialogTitle>{dialog === 'claim' ? 'Claim your program' : dialog === 'publish' ? 'Publish your program?' : 'Credits and billing'}</DialogTitle>
        <DialogDescription>{dialog === 'claim' ? 'Open your secure link in this browser to move this sandbox into your account.' : dialog === 'publish' ? `${costs.live} credits to publish this version. Anyone with the link can play it and view its scene assets.` : 'You only spend paid credits when you build, generate media, or publish.'}</DialogDescription>
        {dialog === 'claim' && <div onSubmitCapture={() => void trackEvent('channel_signup_started')}><MagicLinkForm next={`/account?${next}`} /></div>}
        {dialog === 'publish' && program && <button className="builder-primary" disabled={working} onClick={() => {setDialog(undefined); void change(program.id, 'publish', program.version)}}>Publish for {costs.live} credits</button>}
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
