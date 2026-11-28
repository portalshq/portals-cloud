import {
  heroPhaseToAvalState,
  type HeroPath,
  type HeroPhase,
} from '@/lib/interactive/hero-state'
import styles from './InteractiveHero.module.css'

export function HeroMotionPlaceholder({
  phase,
  path,
  unavailable = false,
}: {
  readonly phase: HeroPhase
  readonly path: HeroPath | null
  readonly unavailable?: boolean
}) {
  const avalState = heroPhaseToAvalState(phase)

  return (
    <div
      className={styles.placeholder}
      data-placeholder-state={avalState}
      data-placeholder-path={path ?? undefined}
      aria-hidden="true"
    >
      <div className={styles.placeholderOrbit} />
      <div className={styles.placeholderFigure}>
        <span className={styles.placeholderHead} />
        <span className={styles.placeholderBody} />
        <span className={styles.placeholderPhone} />
        <span className={styles.placeholderSword} />
        <span className={styles.placeholderShield} />
      </div>
      <p className={styles.placeholderLabel}>
        MEDIA: hero / {avalState}
      </p>
      {unavailable ? (
        <p className={styles.placeholderFallbackLabel}>Static fallback</p>
      ) : null}
    </div>
  )
}
