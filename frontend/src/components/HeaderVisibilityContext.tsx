'use client'

import { createContext, useContext, useState } from 'react'

type HeaderVisibility = {
  headerVisible: boolean
  setHeaderVisible: (value: boolean) => void
}

const HeaderVisibilityContext = createContext<HeaderVisibility>({
  headerVisible: true,
  setHeaderVisible: () => {},
})

export function HeaderVisibilityProvider({ children }: { children: React.ReactNode }) {
  const [headerVisible, setHeaderVisible] = useState(true)
  return (
    <HeaderVisibilityContext.Provider value={{ headerVisible, setHeaderVisible }}>
      {children}
    </HeaderVisibilityContext.Provider>
  )
}

export function useHeaderVisibility() {
  return useContext(HeaderVisibilityContext)
}
