'use client'

import { useCallback, useEffect, useReducer, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { ReactNode } from 'react'
import type { AvalVisualStateChangeDetail } from '@pixel-point/aval-react'
import { Castle, Flame, Heart, Shield, Sparkles, Sword } from 'lucide-react'
import { CTAButton } from '@/components/CTAButton'
import type { LinkAction } from '@/lib/interactive/content'
import { cn } from '@/lib/utils'
import { cdnImageUrl } from '@/lib/cdn'
import {
  INITIAL_HERO_CONTROLLER_STATE,
  getScheduledHeroTransition,
  isAvalHeroState,
  heroControllerReducer,
  heroControllerToAvalState,
  shouldDeferDebugStart,
  type AvalHeroState,
  type HeroControllerState,
  type HeroPath,
} from '@/lib/interactive/hero-state'
import { HeroMotionSlot } from './HeroMotion'
import { useHeroPath } from './HeroPathState'
import { setSagaDarkVoidThemeActive } from '@/lib/interactive/saga-dark-void'
import { HERO_DEMO_AUDIENCE, HERO_IDLE_VIDEO_SOURCES } from './heroMediaConfig'
import styles from './InteractiveHero.module.css'
import { HeroShaderOverlay } from './HeroShaderOverlay'

export type HeroSceneName = 'story' | 'idle'

type CinematicHeroMedia =
  | { readonly interactive: HeroSceneName; readonly preview?: never }
  | { readonly preview: ReactNode; readonly interactive?: never }
  | { readonly interactive?: undefined; readonly preview?: undefined }

type CinematicHeroProps = {
  contextLabel?: string
  headlineSansBefore?: string
  headlineSerif?: string
  subheadline?: ReactNode
  primaryCta: LinkAction
  secondaryCta?: LinkAction
  supportingLine?: string
  headingLevel?: 'd1' | 'd2'
} & CinematicHeroMedia

export function CinematicHero({
  interactive,
  preview,
  contextLabel,
  headlineSansBefore,
  headlineSerif,
  subheadline,
  primaryCta,
  secondaryCta,
  supportingLine,
  headingLevel = 'd1',
  className,
}: CinematicHeroProps & { className?: string }) {
  const sectionRef = useRef<HTMLElement>(null)
  const mediaVisible = useHeroVisibility(sectionRef)
  const hasMediaSlot = Boolean(interactive || preview)

  const headlineClass = headingLevel === 'd1' ? 't-d1-sans' : 't-d2-sans'
  const serifClass = headingLevel === 'd1' ? 't-d1-serif' : 't-d2-serif'

  return (
    <section
      ref={sectionRef}
      data-header-theme="light"
      className="relative flex h-screen items-center overflow-x-clip text-white"
    >
      <div className={cn("relative z-40 w-full flex-1 h-full h-[100svh] max-lg:h-[100svh] items-center gap-y-fluid-[30,52] flex max-lg:flex-col",
        hasMediaSlot ? 'px-sms' : 'px-0',
      )}>
        <div
          className={
            cn([
              'w-full p-sms h-full flex flex-col',
              hasMediaSlot
                ? 'max-lg:h-auto max-lg:min-h-0 lg:pt-[var(--Header-h)] sm:h-auto space-y-28 mx-auto md:max-w-[48em] lg:w-[90%] lg:max-w-[68em] justify-end lg:justify-center'
                : 'space-y-28 h-[100svh] lg:pt-[var(--Header-h)] py-fluid-[76,106] justify-center md:justify-end md:max-w-[68em] lg:max-w-[68em]',
              className
            ])
          }
        >
          {contextLabel ? (
            <p className="flex items-center gap-x-10 t-m2 text-white">
              <span
                aria-hidden="true"
                className="inline-block size-8 bg-[var(--interactive-coral)]"
              />
              <span>{contextLabel}</span>
            </p>
          ) : null}

          <h1 className={`${headlineClass} mx-auto text-balance`}>
            {headlineSansBefore}
            <strong className={`${serifClass} font-normal`}>{headlineSerif}</strong>
          </h1>

          {subheadline && <p className={cn("text-white text-balance",
            hasMediaSlot ? "t-h3-sans mx-auto" : "t-p-lg-sans"
          )}>
            {subheadline}
          </p>}

          {supportingLine ? (
            <p className="t-p-sm-sans text-sm w-[75%] text-white">{supportingLine}</p>
          ) : null}

          <div className={cn("w-full flex flex-wrap mx-auto gap-28",
            hasMediaSlot ? "justify-center lg:justify-start" : ""
          )}>
            {secondaryCta ? (<CTAButton
              href={secondaryCta.href}
              appearance="plain"
              analyticsLabel={secondaryCta.label}
              analyticsIntent={secondaryCta.analyticsIntent}
            >
              {secondaryCta.label}
            </CTAButton>) : null}
            <CTAButton
              href={primaryCta.href}
              appearance="interactive"
              analyticsLabel={primaryCta.label}
              analyticsIntent={primaryCta.analyticsIntent}
              className="tracking-normal"
            >
              {primaryCta.label}
            </CTAButton>
          </div>
        </div>

        {hasMediaSlot && (
          <div className={cn(styles.mediaFrame, 'lg:pt-[var(--Header-h)]')}>
            {interactive ? (
              <HeroSceneExperience scene={interactive} visible={mediaVisible} />
            ) : mediaVisible ? preview : null}
            {/* <div className="interactive-stage overflow-hidden">
              <div className="flex items-center justify-between gap-12 border-b border-white/15 px-20 py-14">
                <span className="t-p-sm-sans text-white">{simulation.scenario.statusLabel}</span>
                {selectedOption ? (
                  <button
                    type="button"
                    onClick={() => setSimulation(resetSimulation(simulation))}
                    className="t-p-sm-sans text-white underline decoration-1 underline-offset-4 transition-colors hover:text-[var(--interactive-coral-hover)] interactive-focus cursor-pointer"
                  >
                    Reset scene
                  </button>
                ) : (
                  <span className="t-m2 text-white">Try a choice</span>
                )}
              </div>

              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--interactive-navy)]">
                <img
                  src={activeImageSrc}
                  alt={activeImageAlt}
                  className="size-full object-cover transition-opacity duration-300 motion-reduce:transition-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#010528]/90 via-[#010528]/35 to-transparent"
                />
                <div className="absolute inset-x-16 bottom-14 flex flex-wrap items-center justify-between gap-8">
                  <span className="rounded bg-[#010528]/85 px-12 py-6 t-p-sm-sans text-white">
                    {selectedOption ? selectedOption.stateChangeLabel : 'Opening state · awaiting audience input'}
                  </span>
                  {selectedOption ? (
                    <span className="rounded bg-[#010528]/85 px-10 py-6 t-m2 text-white">
                      {selectedOption.entityReference}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="space-y-16 p-20">
                <p className="t-p-sans text-white">{currentStep.prompt}</p>
                <div className="grid gap-10" role="group" aria-label={currentStep.prompt}>
                  {currentStep.options.map((option) => {
                    const isSelected = simulation.selectedOptionId === option.id
                    const share = voteShares ? voteShares[option.id] : null
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSimulation(selectSimulationOption(simulation, option.id))}
                        className={`relative overflow-hidden rounded border px-16 py-14 text-left transition-colors duration-200 interactive-focus cursor-pointer ${
                          isSelected
                            ? 'border-[var(--interactive-coral)] bg-[var(--interactive-coral-soft)] text-white'
                            : 'border-white/20 bg-white/5 text-white hover:border-[var(--interactive-coral-border)] hover:bg-white/10'
                        }`}
                      >
                        {share !== null ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--interactive-coral)]/20 transition-transform duration-300 origin-left motion-reduce:transition-none"
                            style={{ width: `${share}%` }}
                          />
                        ) : null}
                        <span className="relative z-10 flex items-center justify-between gap-12">
                          <span className="t-p-sm-sans font-medium text-white">{option.label}</span>
                          {share !== null ? (
                            <span className="t-m2 tabular-nums text-white">{share}%</span>
                          ) : (
                            <span className="t-p-sm-sans text-[var(--interactive-coral-hover)]">
                              Choose
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <p className="t-p-sm-sans text-white">
                  {selectedOption ? selectedOption.outcomeDescription : simulation.scenario.disclaimer}
                </p>
              </div>
            </div> */}
          </div>
        )}
      </div>
    </section>
  )
}

function useReducedMotionPreference(): boolean {
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const query = globalThis.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(query.matches)
    updatePreference()
    query.addEventListener('change', updatePreference)
    return () => query.removeEventListener('change', updatePreference)
  }, [])

  return reducedMotion
}

function useHeroVisibility(sectionRef: RefObject<HTMLElement | null>): boolean {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '0px 0px 50% 0px', threshold: 0 },
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [sectionRef])

  return visible
}

function useHeroController(
  visible: boolean,
): readonly [
  HeroControllerState,
  (path: HeroPath) => void,
  (detail: Readonly<AvalVisualStateChangeDetail>) => void,
  () => void,
  (state: AvalHeroState) => void,
] {
  const { path: persistedPath, hydrated, commitPath } = useHeroPath()
  const reducedMotion = useReducedMotionPreference()
  const [state, dispatch] = useReducer(
    heroControllerReducer,
    INITIAL_HERO_CONTROLLER_STATE,
  )
  const hydratedController = useRef(false)
  const isDebugPlaybackActive = useRef(false)

  useEffect(() => {
    if (!hydrated || hydratedController.current) {
      return
    }
    hydratedController.current = true
    dispatch({
      type: 'hydrate',
      path: persistedPath,
      reducedMotion,
    })
  }, [hydrated, persistedPath, reducedMotion])

  useEffect(() => {
    if (!hydratedController.current) {
      return
    }
    dispatch({ type: 'motion-preference-changed', reducedMotion })
  }, [reducedMotion])

  useEffect(() => {
    if (
      isDebugPlaybackActive.current ||
      !state.path ||
      state.path === persistedPath
    ) {
      return
    }
    commitPath(state.path)
  }, [commitPath, persistedPath, state.path])

  useEffect(() => {
    if (!visible) {
      return
    }
    const transition = getScheduledHeroTransition(state)
    if (!transition) {
      return
    }

    if (process.env.NODE_ENV === 'development') {
      console.debug('[homepage-hero] Scheduling story transition.', {
        delayMs: transition.delayMs,
        event: transition.event.type,
        pendingDebugState: state.pendingDebugState,
        phase: state.phase,
        requestedState: heroControllerToAvalState(state),
      })
    }

    const timer = window.setTimeout(() => {
      if (process.env.NODE_ENV === 'development') {
        console.debug('[homepage-hero] Advancing story transition.', {
          event: transition.event.type,
          phase: state.phase,
          pendingDebugState: state.pendingDebugState,
        })
      }
      dispatch(transition.event)
    }, transition.delayMs)
    return () => window.clearTimeout(timer)
  }, [state.phase, state.visualState, state.reducedMotion, visible])

  const selectPath = useCallback(
    (path: HeroPath) => {
      if (state.pendingDebugState) {
        console.debug(
          '[homepage-hero:aval-debug] Canceling the queued debug state after an audience selection.',
          {
            pendingDebugState: state.pendingDebugState,
            selectedPath: path,
          },
        )
      }
      isDebugPlaybackActive.current = false
      dispatch({ type: 'select', path })
    },
    [state.pendingDebugState],
  )
  const startHeroPlaybackAtAvalState = useCallback(
    (debugState: AvalHeroState) => {
      if (state.phase === 'boot') {
        return
      }
      const willQueueUntilBodyCompletes = shouldDeferDebugStart(state)
      console.trace('[homepage-hero:aval-debug] Authored state selected.', {
        currentPhase: state.phase,
        currentVisualState: state.visualState,
        debugState,
        requestedState: heroControllerToAvalState(state),
        willQueueUntilBodyCompletes,
      })
      isDebugPlaybackActive.current = true
      dispatch({ type: 'debug-start', state: debugState })
    },
    [state],
  )
  const notifyVisualStateChange = useCallback(
    (detail: Readonly<AvalVisualStateChangeDetail>) => {
      if (!isAvalHeroState(detail.to)) {
        console.error('[homepage-hero] Aval reported an unknown visual state.', {
          state: detail.to,
        })
        dispatch({ type: 'motion-fatal' })
        return
      }
      dispatch({ type: 'visual-state-changed', state: detail.to })
    },
    [],
  )
  const notifyMotionFatal = useCallback(
    () => dispatch({ type: 'motion-fatal' }),
    [],
  )

  return [
    state,
    selectPath,
    notifyVisualStateChange,
    notifyMotionFatal,
    startHeroPlaybackAtAvalState,
  ]
}

function HeroCopy({
  headline,
  supportingCopy,
  primaryCta,
  secondaryCta,
}: {
  readonly headline?: string
  readonly supportingCopy?: string
  readonly primaryCta?: LinkAction
  readonly secondaryCta?: LinkAction
}) {
  if (!headline) return null;

  return (
    <div className={styles.copy}>
      <h1 id="homepage-hero-title" className="t-d1-sans text-balance max-w-[9.2em]">
        {headline}
      </h1>
      <p className={styles.supportingCopy}>
        {supportingCopy}
      </p>
      <div className={styles.ctas}>
        {secondaryCta ? (
          <CTAButton
            href={secondaryCta.href}
            appearance="plain"
            analyticsLabel={secondaryCta.label}
            analyticsIntent={secondaryCta.analyticsIntent}
            className="hidden md:flex"
          >
            {secondaryCta.label}
          </CTAButton>
        ) : null}
        {primaryCta ? (
          <CTAButton
            href={primaryCta.href}
            appearance="interactive"
            size="large"
            analyticsLabel={primaryCta.label}
            analyticsIntent={primaryCta.analyticsIntent}
            className={styles.primaryCta}
          >
            {primaryCta.label}
          </CTAButton>
        ) : null}
      </div>
    </div>
  )
}

function LiveAudienceLayer({ state }: { readonly state: HeroControllerState }) {
  const socialVisible =
    state.phase !== 'boot' && state.phase !== 'idle'
  const reactionsPeak = state.phase === 'sword' || state.phase === 'shield'

  return (
    <div
      className={styles.audienceLayer}
      data-social-visible={socialVisible}
      data-reactions-peak={reactionsPeak}
    >
      <div className={styles.audiencePresence}>
        <span>{HERO_DEMO_AUDIENCE.present} fans participated</span>
        <div className={styles.avatarStack} aria-hidden="true">
          {HERO_DEMO_AUDIENCE.participants.map((participant) => (
            <span
              className={styles.avatar}
              key={participant.id}
            >
              {participant.initials}
            </span>
          ))}
        </div>
      </div>
      <div className={styles.reactions} aria-hidden="true">
        <span><Heart /></span>
        <span><Sparkles /></span>
        <span>{state.path === 'shield' ? <Castle /> : <Flame />}</span>
      </div>
    </div>
  )
}

function voteCount(path: HeroPath, selectedPath: HeroPath | null): number {
  return HERO_DEMO_AUDIENCE.baseVotes[path] + (selectedPath === path ? 1 : 0)
}

function HeroDecisionPanel({
  state,
  onSelect,
}: {
  readonly state: HeroControllerState
  readonly onSelect: (path: HeroPath) => void
}) {
  const selectedPath = state.path
  const isChoicePhase = state.phase === 'choice'
  const showChoiceOptions =
    isChoicePhase && (selectedPath !== null || state.visualState === 'world')
  const showOutcome =
    selectedPath !== null && state.phase !== 'choice' && state.phase !== 'world'
  const prepareOutcome =
    selectedPath !== null && state.phase !== 'world'

  const showPanel = showChoiceOptions || showOutcome

  return (
    <div
      className={styles.choice}
      data-decision-visible={showPanel}
      aria-hidden={!showPanel}
      data-path={selectedPath}
      data-phase={state.phase}
      data-selection-phase={selectedPath ? 'resolved' : 'open'}
    >
      <fieldset
        className={styles.choiceControls}
        disabled={!showChoiceOptions || selectedPath !== null}
        data-choice-visible={showChoiceOptions}
      >
        <legend>Choose his path</legend>
        <p className={styles.choiceHint}>Chat votes</p>
        <div
          className={styles.choiceOptions}
          data-choice-options="true"
          data-selected-path={selectedPath ?? undefined}
          data-choice-closed={showOutcome}
        >
          {([
            ['sword', 'The sword', '56%'],
            ['shield', 'The shield', '44%'],
          ] as const).map(([path, label, share]) => (
            <button
              key={path}
              type="button"
              className={styles.choiceButton}
              aria-pressed={selectedPath === path}
              data-option={path}
              data-selected={selectedPath === path}
              onClick={() => onSelect(path)}
            >
              <span className={styles.choiceIcon} aria-hidden="true"><img src={cdnImageUrl(`${path}-choice.png`)} alt="" /></span>
              <span className={styles.choiceLabel}>{label}</span>
              <span className={styles.voteCount}>{voteCount(path, selectedPath)} choosing</span>
              <span className={styles.voteBar} style={{ '--vote-share': share } as CSSProperties} aria-hidden="true" />
            </button>
          ))}
        </div>
      </fieldset>
      <div className={styles.outcomeSizer} aria-hidden="true" inert>
        {(['sword', 'shield'] as const).flatMap((path) =>
          [true, false].map((transforming) => (
            <HeroOutcomeContent key={`${path}-${transforming}`} path={path} transforming={transforming} joined />
          )),
        )}
      </div>
      {prepareOutcome && selectedPath ? (
        <div
          className={styles.outcome}
          data-outcome-path={selectedPath}
          data-outcome-visible={showOutcome}
          aria-hidden={!showOutcome}
        >
          <HeroOutcomeContent
            path={selectedPath}
            transforming={
              state.phase === selectedPath ||
              state.phase === `${selectedPath}.aftermath`
            }
            joined={state.resolution === 'audience'}
          />
        </div>
      ) : null}
    </div>
  )
}

function HeroOutcomeContent({
  path,
  transforming,
  joined,
}: {
  readonly path: HeroPath
  readonly transforming: boolean
  readonly joined: boolean
}) {
  const isSword = path === 'sword'

  return (
    <div className={styles.outcomeContent}>
      <span className={styles.outcomeIcon} aria-hidden="true">
        <img src={cdnImageUrl(`${path}-choice.png`)} alt="" />
      </span>
      <div className={styles.outcomeResult}>
        <p className={styles.outcomeLabel}>
          {transforming ? 'Audience locked in' : 'Story consequence'}
        </p>
        <p className={styles.outcomeTitle}>
          {transforming
            ? isSword
              ? 'The path of the sword.'
              : 'The path of the shield.'
            : isSword
              ? 'Our hero gazes into the mouth of danger.'
              : 'Artie joins the village guard.'}
        </p>
        <div className={styles.resolvedVotes} aria-label="Resolved audience response">
          <span data-selected={isSword}>
            Sword {voteCount('sword', path)}
          </span>
          <span data-selected={!isSword}>
            Shield {voteCount('shield', path)}
          </span>
          {joined ? <strong>You joined</strong> : null}
        </div>
      </div>
    </div>
  )
}

function statusText(state: HeroControllerState): string {
  switch (state.phase) {
    case 'boot':
    case 'idle':
      return ''
    case 'world':
      return 'The story takes shape around the audience.'
    case 'choice':
      return 'Live audiences decide.'
    case 'sword':
      return 'The choice transforms the outcome.'
    case 'shield':
      return 'The choice transforms the outcome.'
    case 'sword.aftermath':
      return 'Outcomes unfold. There is no going back.' // The sword knight advances toward danger.
    case 'shield.aftermath':
      return 'Outcomes unfold. There is no going back.' // The shield knight protects the village gate.
    case 'sword.end':
      return 'What will be the conclusion?'
    case 'shield.end':
      return 'What will be the conclusion?'
  }
}

function HeroExperience({
  state,
  onSelect,
  idleOnly = false,
  visible,
  onAvalVisualStateChange,
  onDebugAvalStateSelect,
  onAvalFatalError,
}: {
  readonly state: HeroControllerState
  readonly onSelect: (path: HeroPath) => void
  readonly idleOnly?: boolean
  readonly visible: boolean
  readonly onAvalVisualStateChange?: (
    detail: Readonly<AvalVisualStateChangeDetail>,
  ) => void
  readonly onDebugAvalStateSelect?: (state: AvalHeroState) => void
  readonly onAvalFatalError?: () => void
}) {
  const visualPhase = heroControllerToAvalState(state)

  return (
    <div className={styles.experience}>
      <div className={styles.stage} >
        {!idleOnly && <LiveAudienceLayer state={state} />}
        <div data-state={visualPhase} data-path={state.path ?? undefined} className={styles.motionSlot}>
          <div className={styles.atmosphere} aria-hidden="true">
            {Array.from({ length: 7 }, (_, index) => (
              <span key={index} />
            ))}
          </div>
          {/* <HeroShaderOverlay /> */}
          {visible ? (
            <HeroMotionSlot
              phase={state.phase}
              path={state.path}
              avalState={visualPhase}
              pendingDebugState={state.pendingDebugState}
              scene={idleOnly ? 'idle' : 'story'}
              onVisualStateChange={onAvalVisualStateChange}
              onDebugStateSelect={onDebugAvalStateSelect}
              onFatalError={onAvalFatalError}
            />
          ) : null}
          {HERO_IDLE_VIDEO_SOURCES.length > 0 ? (
            <noscript>
              <video
                className={styles.idleVideo}
                autoPlay
                muted
                loop
                playsInline
                aria-hidden="true"
              >
                {HERO_IDLE_VIDEO_SOURCES.map((source) => (
                  <source key={source.src} src={source.src} type={source.type} />
                ))}
              </video>
            </noscript>
          ) : null}
        </div>
        {!idleOnly && <ol className={styles.causalLoop} aria-label="How the interactive story works">
        <li data-active={visualPhase === 'idle' || visualPhase === 'world'}>Live experiences</li>
        <li data-active={state.phase === 'choice' && (state.visualState === 'choice' || state.reducedMotion)}>Audience participation</li>
        <li data-active={visualPhase.includes('aftermath') || visualPhase.endsWith('.end')}>Story consequences</li>
        {/* <li data-active={visualPhase.startsWith('aftermath-')}>Persistent state</li> */}
      </ol>}
        {!idleOnly ? (
          <HeroDecisionPanel state={state} onSelect={onSelect} />
        ) : null}
        {/* <p className={styles.storyStatus} aria-hidden="true">
          {statusText(state)}
        </p> */}
        {!idleOnly && <p className="sr-only" role="status" aria-live="polite">
          {statusText(state)}
        </p>}
      </div>
    </div>
  )
}

export function InteractiveHero({
  headline,
  supportingCopy,
  primaryCta,
  secondaryCta,
  scene = 'story',
  embedded = false,
}: {
  readonly headline?: string
  readonly supportingCopy?: string
  readonly primaryCta?: LinkAction
  readonly secondaryCta?: LinkAction
  readonly scene?: HeroSceneName
  readonly embedded?: boolean
} = {}) {
  const sectionRef = useRef<HTMLElement>(null)
  const visible = useHeroVisibility(sectionRef)

  return (
    <section
      ref={sectionRef}
      className={embedded ? styles.embedded : styles.hero}
      data-header-theme="light"
      data-hero-visible={visible}
      aria-labelledby={embedded ? undefined : 'homepage-hero-title'}
    >
      {embedded ? (
        <>
          <HeroCopy
            headline={headline}
            supportingCopy={supportingCopy}
            primaryCta={primaryCta}
            secondaryCta={secondaryCta}
          />
          <HeroSceneExperience scene={scene} visible={visible} />
        </>
      ) : (
        <div className={styles.layout}>
          <HeroCopy
            headline={headline}
            supportingCopy={supportingCopy}
            primaryCta={primaryCta}
            secondaryCta={secondaryCta}
          />
          <HeroSceneExperience scene={scene} visible={visible} />
        </div>
      )}
      {scene !== 'idle' && <noscript>
        <p className={styles.noScript}>
          A live audience chooses the sword or shield. Either path creates a knight,
          and each decision changes what happens next.
        </p>
      </noscript>}
    </section>
  )
}

function HeroSceneExperience({
  scene,
  visible,
}: {
  readonly scene: HeroSceneName
  readonly visible: boolean
}) {
  if (scene === 'idle') {
    return (
      <HeroExperience
        state={{ ...INITIAL_HERO_CONTROLLER_STATE, phase: 'idle' }}
        onSelect={() => { }}
        idleOnly
        visible={visible}
      />
    )
  }
  return <ControlledHeroExperience visible={visible} />
}

function ControlledHeroExperience({ visible }: { readonly visible: boolean }) {
  const [
    state,
    selectPath,
    handleAvalVisualStateChange,
    notifyMotionFatal,
    startHeroPlaybackAtAvalState,
  ] = useHeroController(visible)

  // Pin the WebGL background to the Dark Void treatment only after Aval has
  // actually finished presenting its idle body. Keying off the controller
  // phase instead would dim the bands for returning visitors (who hydrate
  // straight into the world phase while Aval replays idle) before the idle
  // clip ever plays; a fatal motion fallback force-marks the visual state as
  // presented without any playback, so it must not dim the bands either.
  const motionFatalRef = useRef(false)
  const handleMotionFatal = useCallback(() => {
    motionFatalRef.current = true
    notifyMotionFatal()
  }, [notifyMotionFatal])
  const idlePlaybackFinished =
    !motionFatalRef.current &&
    state.visualState !== null &&
    state.visualState !== 'idle'
  useEffect(() => {
    if (!idlePlaybackFinished) return
    setSagaDarkVoidThemeActive(true)
    return () => setSagaDarkVoidThemeActive(false)
  }, [idlePlaybackFinished])

  return (
    <HeroExperience
      state={state}
      onSelect={selectPath}
      visible={visible}
      onAvalVisualStateChange={handleAvalVisualStateChange}
      onDebugAvalStateSelect={startHeroPlaybackAtAvalState}
      onAvalFatalError={handleMotionFatal}
    />
  )
}
