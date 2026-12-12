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

The selection enters through the existing hero reducer. Normal path selection
keeps the current world request active until the current loop cycle completes,
then requests the authored choice bridge. When that locked bridge starts, the
component queues the selected branch as its follow-on edge so the choice body
is skipped rather than played as a separate scene. Debug selections are queued
until the current controller body finishes; the panel shows the queued state
while the current clip continues. After the new state is presented, normal
phase timers and branch progression resume. Debug selections do not overwrite
the visitor's persisted hero path. The selector does not seek within a clip or
replay a state that is already visibly active; those operations are controlled
by the AVAL asset/runtime. Starting at `choice` uses the controller's normal
default sword branch; starting at a sword or shield state carries that branch
through its downstream phases.

## Controller timing and loop audit

The authored project is 24 fps. Its looping `world` body is 192 frames, while
the controller's choice window continues displaying that world body. The
controller now holds the world state for one full 192-frame cycle before
requesting the choice bridge. Previously, the 185-frame choice-body length was
used for this window, requesting the bridge seven frames before the world loop
boundary. AVAL's portal edge could then start another world cycle before
transitioning.

| Controller phase           | Scheduled frames | Reason                                                                            |
| -------------------------- | ---------------: | --------------------------------------------------------------------------------- |
| `idle`                     |              191 | Matches the authored idle body                                                    |
| `world`                    |              192 | Matches one authored world loop                                                   |
| `choice`                   |              192 | Choice UI remains over the looping world body                                     |
| `sword`                    |               85 | Arms the aftermath route inside the six-frame window before the frame-90 portal |
| `shield`                   |               85 | Arms the aftermath route inside the six-frame window before the frame-90 portal |
| `sword.aftermath`          |              138 | Requests the authored finish route six frames before its 144-frame body completes |
| `shield.aftermath`         |              138 | Requests the authored finish route six frames before its 144-frame body completes |
| `sword.end` / `shield.end` |         no timer | Terminal bodies intentionally loop                                                |

The branch-body adjustments change when the controller requests each aftermath
route. AVAL still starts the locked bridge at the frame-90 portal, so the
compiled bridge clips themselves are neither retimed nor truncated; the early
requests prevent timer jitter from missing that portal and carrying a branch
body into another loop segment. The aftermath adjustments likewise change
when the controller requests each end state; they do not retime or truncate the
compiled 144-frame aftermath bodies. The authored completion edge remains
responsible for finishing that clip cleanly before the end body appears. If a
finite aftermath completion edge reaches `sword.end` or `shield.end` before the
controller timer fires, the controller adopts that reported end phase rather
than remaining in the aftermath. Idle, world, and choice retain full authored
loop timing, and terminal end loops have no automatic controller advance.

State-change `console.debug` messages and the phase-timer logs appear in the
browser's DevTools console because playback runs in a client component, not in
the Next.js server process.
