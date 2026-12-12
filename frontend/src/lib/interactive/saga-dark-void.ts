declare global {
  interface Window {
    __sagaDarkVoidTheme?: {
      setActive(on: boolean): void
    }
  }
}

/**
 * Pins the saga-webgl Dark Void treatment while the interactive hero's story
 * is playing. `true` dims the background until `false` releases control back
 * to the scroll markers. Safe to call before the WebGL engine finishes
 * loading; the engine replays the latest value on init.
 */
export function setSagaDarkVoidThemeActive(active: boolean): void {
  window.__sagaDarkVoidTheme?.setActive(active)
}
