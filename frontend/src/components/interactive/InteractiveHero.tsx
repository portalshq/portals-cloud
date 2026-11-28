'use client'

import {
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'
import { Castle, Flame, Heart, Shield, Sparkles, Sword } from 'lucide-react'
import { CTAButton } from '@/components/CTAButton'
import {
  INITIAL_HERO_CONTROLLER_STATE,
  getScheduledHeroTransition,
  heroControllerReducer,
  heroPhaseToAvalState,
  type HeroControllerState,
  type HeroPath,
} from '@/lib/interactive/hero-state'
import { HeroMotionSlot } from './HeroMotion'
import { useHeroPath } from './HeroPathState'
import { HERO_DEMO_AUDIENCE } from './heroMediaConfig'
import styles from './InteractiveHero.module.css'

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
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || typeof IntersectionObserver === 'undefined') {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.08 },
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [sectionRef])

  return visible
}

function useHeroController(
  visible: boolean,
): readonly [HeroControllerState, (path: HeroPath) => void] {
  const { path: persistedPath, hydrated, commitPath } = useHeroPath()
  const reducedMotion = useReducedMotionPreference()
  const [state, dispatch] = useReducer(
    heroControllerReducer,
    INITIAL_HERO_CONTROLLER_STATE,
  )
  const hydratedController = useRef(false)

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
    if (!state.path || state.path === persistedPath) {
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
        phase: state.phase,
      })
    }

    const timer = window.setTimeout(() => {
      if (process.env.NODE_ENV === 'development') {
        console.debug('[homepage-hero] Advancing story transition.', {
          event: transition.event.type,
          phase: state.phase,
        })
      }
      dispatch(transition.event)
    }, transition.delayMs)
    return () => window.clearTimeout(timer)
  }, [state, visible])

  return [state, (path) => dispatch({ type: 'select', path })]
}

function HeroCopy() {
  return (
    <div className={styles.copy}>
      <h1 id="homepage-hero-title" className={styles.headline}>
        adaptive entertainment that earns every fan
      </h1>
      <p className={styles.supportingCopy}>
        Ship live experiences. Explore audience participation. Create emergent stories.
      </p>
      <div className={styles.ctas}>
        <CTAButton
          href="/interactive"
          appearance="interactive"
          analyticsLabel="Launch a channel"
          analyticsIntent="interactive_discovery"
          className={styles.primaryCta}
        >
          Launch a channel
        </CTAButton>
        <CTAButton
          href="/production"
          appearance="plain"
          analyticsLabel="Explore production"
          analyticsIntent="production_discovery"
        >
          Explore production
        </CTAButton>
      </div>
    </div>
  )
}

function LiveAudienceLayer({ state }: { readonly state: HeroControllerState }) {
  const socialVisible =
    state.phase !== 'boot' && state.phase !== 'idle'
  const reactionsPeak = state.phase.startsWith('knight-')

  return (
    <div
      className={styles.audienceLayer}
      data-social-visible={socialVisible}
      data-reactions-peak={reactionsPeak}
    >
      <div className={styles.liveBadge}>
        <span className={styles.liveDot} aria-hidden="true" />
        <span>LIVE</span>
      </div>
      <div className={styles.audiencePresence}>
        <div className={styles.avatarStack} aria-hidden="true">
          {HERO_DEMO_AUDIENCE.participants.map((participant) => (
            <span
              className={styles.avatar}
              key={participant.id}
              title={participant.label}
            >
              {participant.initials}
            </span>
          ))}
        </div>
        <span>{HERO_DEMO_AUDIENCE.present} shaping this story</span>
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

function HeroChoice({
  state,
  onSelect,
}: {
  readonly state: HeroControllerState
  readonly onSelect: (path: HeroPath) => void
}) {
  if (state.phase !== 'choice') {
    return null
  }

  return (
    <fieldset className={styles.choice}>
      <legend>Choose his path</legend>
      <div className={styles.choiceOptions}>
        <button
          type="button"
          className={styles.choiceButton}
          aria-pressed={state.path === 'sword'}
          onClick={() => onSelect('sword')}
        >
          <span className={styles.choiceIcon} aria-hidden="true"><Sword /></span>
          <span className={styles.choiceLabel}>Take the sword</span>
          <span className={styles.voteCount}>
            {voteCount('sword', state.path)} choosing
          </span>
          <span className={styles.voteBar} style={{ '--vote-share': '56%' } as CSSProperties} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.choiceButton}
          aria-pressed={state.path === 'shield'}
          onClick={() => onSelect('shield')}
        >
          <span className={styles.choiceIcon} aria-hidden="true"><Shield /></span>
          <span className={styles.choiceLabel}>Take the shield</span>
          <span className={styles.voteCount}>
            {voteCount('shield', state.path)} choosing
          </span>
          <span className={styles.voteBar} style={{ '--vote-share': '44%' } as CSSProperties} aria-hidden="true" />
        </button>
      </div>
      <p className={styles.choiceHint}>
        Your choice joins the live audience. The story continues automatically.
      </p>
    </fieldset>
  )
}

function HeroOutcome({ state }: { readonly state: HeroControllerState }) {
  if (!state.path) {
    return null
  }

  const transforming = state.phase.startsWith('knight-')
  const isSword = state.path === 'sword'

  return (
    <div className={styles.outcome} data-outcome-path={state.path}>
      <div className={styles.outcomeResult}>
        <span className={styles.outcomeIcon} aria-hidden="true">
          {isSword ? <Sword /> : <Shield />}
        </span>
        <div>
          <p className={styles.outcomeLabel}>
            {transforming ? 'Audience response locked' : 'Story consequence'}
          </p>
          <p className={styles.outcomeTitle}>
            {transforming
              ? isSword
                ? 'The sword path becomes a knight.'
                : 'The shield path becomes a knight.'
              : isSword
                ? 'The knight advances toward the dragon.'
                : 'The knight holds the village gate.'}
          </p>
        </div>
      </div>
      <div className={styles.resolvedVotes} aria-label="Resolved audience response">
        <span data-selected={isSword}>
          Sword {voteCount('sword', state.path)}
        </span>
        <span data-selected={!isSword}>
          Shield {voteCount('shield', state.path)}
        </span>
        {state.resolution === 'audience' ? <strong>You joined</strong> : null}
      </div>
    </div>
  )
}

function statusText(state: HeroControllerState): string {
  switch (state.phase) {
    case 'boot':
    case 'idle':
      return 'An audience member floats through the opening scene.'
    case 'world':
      return 'The live story world and its audience are arriving.'
    case 'choice':
      return 'The live audience is choosing a sword or a shield.'
    case 'knight-sword':
      return 'The sword choice transforms the audience member into a knight.'
    case 'knight-shield':
      return 'The shield choice transforms the audience member into a knight.'
    case 'aftermath-sword':
      return 'The sword knight advances toward danger.'
    case 'aftermath-shield':
      return 'The shield knight protects the village gate.'
  }
}

function HeroExperience({
  state,
  onSelect,
}: {
  readonly state: HeroControllerState
  readonly onSelect: (path: HeroPath) => void
}) {
  const visualPhase = heroPhaseToAvalState(state.phase)

  return (
    <div className={styles.experience}>
      <div className={styles.stage} data-state={visualPhase} data-path={state.path ?? undefined}>
        <div className={styles.atmosphere} aria-hidden="true">
          {Array.from({ length: 7 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
        <div className={styles.worldFragments} aria-hidden="true">
          <span className={styles.fragmentMoon} />
          <span className={styles.fragmentTower} />
          <span className={styles.fragmentPath} />
          <span className={styles.fragmentConsequence}>
            {state.path === 'shield' ? 'village gate' : 'danger ahead'}
          </span>
        </div>
        <div className={styles.motionSlot}>
          <HeroMotionSlot phase={state.phase} path={state.path} />
        </div>
        <LiveAudienceLayer state={state} />
        <HeroChoice state={state} onSelect={onSelect} />
        <HeroOutcome state={state} />
        <p className={styles.storyStatus} aria-hidden="true">
          {statusText(state)}
        </p>
        <p className="sr-only" role="status" aria-live="polite">
          {statusText(state)}
        </p>
      </div>
      <ol className={styles.causalLoop} aria-label="How the interactive story works">
        <li data-active={visualPhase === 'idle' || visualPhase === 'world'}>Live experience</li>
        <li data-active={visualPhase === 'choice'}>Audience participation</li>
        <li data-active={visualPhase.startsWith('knight-')}>Story consequence</li>
        <li data-active={visualPhase.startsWith('aftermath-')}>Persistent state</li>
      </ol>
    </div>
  )
}

export function InteractiveHero() {
  const sectionRef = useRef<HTMLElement>(null)
  const visible = useHeroVisibility(sectionRef)
  const [state, selectPath] = useHeroController(visible)

  return (
    <section
      ref={sectionRef}
      className={styles.hero}
      data-header-theme="light"
      data-hero-state={heroPhaseToAvalState(state.phase)}
      data-hero-visible={visible}
      data-hero-path={state.path ?? undefined}
      aria-labelledby="homepage-hero-title"
    >
      <div className={styles.layout}>
        <HeroCopy />
        <HeroExperience state={state} onSelect={selectPath} />
      </div>
      <noscript>
        <p className={styles.noScript}>
          A live audience chooses the sword or shield. Either path creates a knight,
          and each decision changes what happens next.
        </p>
      </noscript>
    </section>
  )
}
