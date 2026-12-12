// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { setSagaDarkVoidThemeActive } from './saga-dark-void'

afterEach(() => {
  delete window.__sagaDarkVoidTheme
})

describe('setSagaDarkVoidThemeActive', () => {
  it('forwards the active flag to the saga dark void theme API', () => {
    const setActive = vi.fn()
    window.__sagaDarkVoidTheme = { setActive }

    setSagaDarkVoidThemeActive(true)
    expect(setActive).toHaveBeenCalledWith(true)

    setSagaDarkVoidThemeActive(false)
    expect(setActive).toHaveBeenLastCalledWith(false)
    expect(setActive).toHaveBeenCalledTimes(2)
  })

  it('is a no-op when the WebGL engine has not installed its API', () => {
    expect(() => setSagaDarkVoidThemeActive(true)).not.toThrow()
  })
})
