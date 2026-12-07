# Local hero-motion playback debugging

The AVAL playback panel uses the same mounted player and `useAval` configuration
as the interactive hero. It is intentionally development-only and does not add
a second player or change the authored `.avl` assets.

## Enable the panel

Set the public, non-secret flag in `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_AVAL_DEBUG=true
```

Restart `next dev` after changing the value. The panel is rendered only when
`NODE_ENV` is `development` and this flag is exactly `true`; it cannot be
enabled in a production build.

## Use the state selector

The panel lists state names reported by the loaded AVAL module and displays the
controller phase, AVAL readiness, requested state, visible state, transition
status, and any runtime failure code. Select a currently routable authored state
to start playback there. Unknown module states remain visible but are disabled
because the hero controller has no phase mapping for them.

The selection enters through the existing hero reducer. The reducer clears the
previous visual-state acknowledgement, waits for AVAL to report the new state's
pixels, and then uses the existing body timers and branch progression. Debug
selections do not overwrite the visitor's persisted hero path. The selector
does not seek within a clip or replay a state that is already visibly active;
those operations are controlled by the AVAL asset/runtime.
Starting at `choice` uses the controller's normal default sword branch; starting
at a sword or shield state carries that branch through its downstream phases.

State-change `console.debug` messages and the phase-timer logs appear in the
browser's DevTools console because playback runs in a client component, not in
the Next.js server process.
