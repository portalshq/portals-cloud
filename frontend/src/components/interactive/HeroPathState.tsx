'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  HERO_PATH_STORAGE_KEY,
  parseHeroPath,
  type HeroPath,
} from '@/lib/interactive/hero-state'
import { cn } from '@/lib/utils'

type HeroPathContextValue = {
  readonly path: HeroPath | null
  readonly hydrated: boolean
  readonly commitPath: (path: HeroPath) => void
}

const HeroPathContext = createContext<HeroPathContextValue | null>(null)

export function HeroPathRoot({
  children,
  className,
}: {
  readonly children: ReactNode
  readonly className?: string
}) {
  const [path, setPath] = useState<HeroPath | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const pathStored = parseHeroPath(
        globalThis.sessionStorage.getItem(HERO_PATH_STORAGE_KEY),
      )
      setPath(pathStored)
    } catch (error) {
      console.error('[homepage-hero] Invalid persisted path; resetting session state.', {
        error,
        storageKey: HERO_PATH_STORAGE_KEY,
      })
      try {
        globalThis.sessionStorage.removeItem(HERO_PATH_STORAGE_KEY)
      } catch (cleanupError) {
        console.error('[homepage-hero] Invalid path state could not be cleared.', {
          cleanupError,
          storageKey: HERO_PATH_STORAGE_KEY,
        })
      }
    } finally {
      setHydrated(true)
    }
  }, [])

  const commitPath = useCallback((pathNext: HeroPath) => {
    setPath(pathNext)
    try {
      globalThis.sessionStorage.setItem(HERO_PATH_STORAGE_KEY, pathNext)
    } catch (error) {
      console.error('[homepage-hero] The path could not be persisted for this session.', {
        error,
        path: pathNext,
        storageKey: HERO_PATH_STORAGE_KEY,
      })
    }
  }, [])

  const contextValue = useMemo(
    () => ({ path, hydrated, commitPath }),
    [commitPath, hydrated, path],
  )

  return (
    <HeroPathContext.Provider value={contextValue}>
      <main
        className={cn(className)}
        data-webgl-theme="dark-void"
        data-hero-hydrated={hydrated}
        data-hero-path={path ?? undefined}
      >
        {children}
      </main>
    </HeroPathContext.Provider>
  )
}

export function useHeroPath(): HeroPathContextValue {
  const context = useContext(HeroPathContext)
  if (!context) {
    throw new Error('useHeroPath must be used inside HeroPathRoot.')
  }
  return context
}
