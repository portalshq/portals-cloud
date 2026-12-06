'use client'

import {useEffect, useId, useState} from 'react'
import {type Program} from '@/lib/builder/spec'

export function ProgramStage({program, accountId, assetMime, onPlay}: {
  program: Pick<Program, 'spec' | 'config'>
  accountId?: string
  assetMime?: Record<string, string>
  onPlay?: () => void
}) {
  const [scene, setScene] = useState(0)
  const [ended, setEnded] = useState(false)
  const [seconds, setSeconds] = useState(program.config.seconds)
  const [started, setStarted] = useState(false)
  const choicesHeading = useId()
  const timed = program.config.mechanics.includes('Timed windows')
  const choicePanel = program.spec.components.find(component => component.kind === 'ChoiceBranchPanel' || component.kind === 'VotingOverlay')
  const character = program.spec.components.find(component => component.kind === 'CharacterCard')
  const countdown = program.spec.components.find(component => component.kind === 'CountdownBanner')
  const beat = program.spec.beats[scene]
  useEffect(() => {
    if (!started || !timed || ended || seconds <= 0) return
    const timeout = window.setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => window.clearTimeout(timeout)
  }, [started, timed, ended, seconds])
  const assetUrl = beat.assetId && `/api/builder/assets/${beat.assetId}${accountId ? `?accountId=${encodeURIComponent(accountId)}` : ''}`
  const isVideo = beat.assetId && assetMime?.[beat.assetId] === 'video/mp4'
  function reset() {
    setScene(0)
    setEnded(false)
    setStarted(true)
    setSeconds(program.config.seconds)
    onPlay?.()
  }
  return <div className="builder-preview" data-theme={program.config.theme} style={{aspectRatio: program.config.ratio.replace(':', '/')}}>
    {assetUrl && (isVideo
      ? <video key={assetUrl} src={assetUrl} controls playsInline preload="metadata" />
      : <img src={assetUrl} alt="" />)}
    <div className="builder-preview-copy">
      <div className="t-m2">Scene {scene + 1} / {program.spec.beats.length}{timed && ` · ${seconds}s`}</div>
      <h2 className="t-h3-sans">{ended ? 'End of transmission' : beat.title}</h2>
      <p>{ended ? program.spec.tagline : beat.body}</p>
      {character && !ended && <p className="builder-character"><span className="t-m2">Character</span> {character.label}</p>}
      {timed && !ended && started && <label className="builder-countdown">
        {countdown?.label ?? 'Time to choose'}
        <progress value={seconds} max={program.config.seconds} />
      </label>}
      {!ended && beat.choices.length > 0 && choicePanel && <p id={choicesHeading}>{choicePanel.label}</p>}
      {timed && !ended && seconds === 0 && <p role="status">Time is up. Restart to make another choice.</p>}
      <div className="builder-row" role={choicePanel && !ended && beat.choices.length ? 'group' : undefined}
        aria-labelledby={choicePanel && !ended && beat.choices.length ? choicesHeading : undefined}>
        {!ended && (!timed || (started && seconds > 0)) && beat.choices.map((choice, index) =>
          <button key={index} type="button" onClick={() => {
            onPlay?.()
            if (choice.next === null) setEnded(true)
            else { setScene(choice.next); setSeconds(program.config.seconds) }
          }}>{choice.label}</button>)}
        <button type="button" onClick={reset}>{ended ? 'Play again' : timed && !started ? 'Start timed play' : 'Restart preview'}</button>
      </div>
    </div>
  </div>
}
