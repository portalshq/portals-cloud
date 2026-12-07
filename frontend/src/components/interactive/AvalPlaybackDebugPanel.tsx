'use client'

import { useId, useState, type ChangeEvent } from 'react'
import type { AvalReactInstance } from '@pixel-point/aval-react'
import {
  isAvalHeroState,
  type AvalHeroState,
  type HeroPath,
  type HeroPhase,
} from '@/lib/interactive/hero-state'
import styles from './AvalPlaybackDebugPanel.module.css'

type AvalPlaybackDebugStatus = Pick<
  AvalReactInstance,
  | 'isTransitioning'
  | 'lastError'
  | 'mounted'
  | 'readiness'
  | 'readyFor'
  | 'requestedState'
  | 'stateNames'
  | 'visualState'
>

type AvalPlaybackDebugPanelProps = {
  readonly aval: AvalPlaybackDebugStatus
  readonly controllerReady: boolean
  readonly phase: HeroPhase
  readonly path: HeroPath | null
  readonly queuedDebugState: AvalHeroState | null
  readonly onStartAtState: (state: AvalHeroState) => void
}

export function AvalPlaybackDebugPanel({
  aval,
  controllerReady,
  phase,
  path,
  queuedDebugState,
  onStartAtState,
}: AvalPlaybackDebugPanelProps) {
  const stateSelectId = useId()
  const [selectionError, setSelectionError] = useState<string | null>(null)
  const isSelectDisabled =
    !controllerReady || !aval.mounted || aval.stateNames.length === 0

  function handleStateChange(event: ChangeEvent<HTMLSelectElement>) {
    const selectedState = event.currentTarget.value
    if (!selectedState) {
      return
    }

    if (!isAvalHeroState(selectedState)) {
      setSelectionError(
        `The state "${selectedState}" is not supported by the hero controller.`,
      )
      return
    }
    if (!controllerReady) {
      setSelectionError('The story controller is still initializing.')
      return
    }
    if (!aval.readyFor(selectedState)) {
      setSelectionError(
        `Aval has no available route to "${selectedState}" from its current state.`,
      )
      return
    }
    if (
      aval.requestedState === selectedState &&
      aval.visualState === selectedState &&
      !aval.isTransitioning
    ) {
      setSelectionError(
        `"${selectedState}" is already visible. Select another state to continue playback.`,
      )
      return
    }

    setSelectionError(null)
    console.trace('[homepage-hero:aval-debug] Requested authored state.', {
      selectedState,
      requestedState: aval.requestedState,
      visualState: aval.visualState,
      controllerPhase: phase,
    })
    onStartAtState(selectedState)
  }

  return (
    <details className={styles.panel}>
      <summary className={styles.summary}>
        <span>Aval debug</span>
        <span
          aria-atomic="true"
          aria-live="polite"
          className={styles.summaryState}
        >
          {aval.visualState ?? aval.readiness}
          {aval.isTransitioning ? ' · transitioning' : ''}
        </span>
      </summary>
      <div className={styles.content}>
        <dl className={styles.status}>
          <div>
            <dt>Controller</dt>
            <dd>
              {phase}
              {path ? ` / ${path}` : ''}
            </dd>
          </div>
          <div>
            <dt>Requested</dt>
            <dd>{aval.requestedState ?? 'none'}</dd>
          </div>
          <div>
            <dt>Visible</dt>
            <dd>{aval.visualState ?? 'none'}</dd>
          </div>
          <div>
            <dt>Readiness</dt>
            <dd>{aval.readiness}</dd>
          </div>
          <div>
            <dt>Queued</dt>
            <dd>{queuedDebugState ?? 'none'}</dd>
          </div>
        </dl>

        {aval.lastError ? (
          <p className={styles.error} role="status">
            Aval error: {aval.lastError.failure.code}
          </p>
        ) : null}

        <label className={styles.label} htmlFor={stateSelectId}>
          Start at authored state
        </label>
        <select
          className={styles.select}
          disabled={isSelectDisabled}
          id={stateSelectId}
          onChange={handleStateChange}
          value=""
        >
          <option disabled value="">
            {aval.stateNames.length > 0
              ? 'Select a state'
              : 'Waiting for Aval state graph'}
          </option>
          {aval.stateNames.map((stateName) => {
            const isSupportedState = isAvalHeroState(stateName)
            const isAvailable = isSupportedState && aval.readyFor(stateName)

            return (
              <option disabled={!isAvailable} key={stateName} value={stateName}>
                {stateName}
                {!isSupportedState
                  ? ' (not wired to hero phases)'
                  : !isAvailable
                  ? ' (not routable now)'
                  : ''}
              </option>
            )
          })}
        </select>
        {selectionError ? (
          <p className={styles.error} role="status">
            {selectionError}
          </p>
        ) : null}
      </div>
    </details>
  )
}
