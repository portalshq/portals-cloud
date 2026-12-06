'use client'

import { HERO_IDLE_VIDEO_SOURCES } from './heroMediaConfig'
import styles from './InteractiveHero.module.css'

export function HeroMotionLoading({
  exiting = false,
  onExitComplete,
}: {
  readonly exiting?: boolean
  readonly onExitComplete?: () => void
} = {}) {
  return (
    <div
      className={`${styles.motionLoading} ${exiting ? styles.motionLoadingHidden : ''}`}
      onAnimationEnd={
        exiting
          ? (event) => {
              if (event.target === event.currentTarget) {
                onExitComplete?.()
              }
            }
          : undefined
      }
      aria-hidden="true"
    >
      <svg className={styles.motionSparkle} viewBox="0 0 24 24" role="presentation">
        <defs>
          <radialGradient id="hero-motion-sparkle" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fcfcbb" />
            <stop offset="100%" stopColor="#fcfcbb" stopOpacity="0.2" />
          </radialGradient>
        </defs>
        <path
          d="M12 0 C13.2 8.4 15.6 10.8 24 12 C15.6 13.2 13.2 15.6 12 24 C10.8 15.6 8.4 13.2 0 12 C8.4 10.8 10.8 8.4 12 0 Z"
          fill="url(#hero-motion-sparkle)"
        />
      </svg>
    </div>
  )
}

export function HeroIdleVideoSources() {
  return (
    <>
      {HERO_IDLE_VIDEO_SOURCES.map((source) => (
        <source key={source.src} src={source.src} type={source.type} />
      ))}
    </>
  )
}

export function HeroIdleVideo() {
  if (HERO_IDLE_VIDEO_SOURCES.length === 0) {
    return null
  }

  return (
    <video
      className={styles.idleVideo}
      autoPlay
      muted
      loop
      playsInline
      aria-hidden="true"
    >
      <HeroIdleVideoSources />
    </video>
  )
}
