# Homepage hero motion assets

The frontend uses an Aval bundle configured in
`frontend/src/components/interactive/heroMediaConfig.ts`, with hash-addressed
codec files under `frontend/public/media/interactive/hero/`. The authoritative
project and source footage live in the sibling `interactive-runtime-hero`
workspace. The audience selects a path during the logical choice phase while
the completed `world` body remains visible. The controller holds the resulting
Aval `choice` request until the world body reaches its boundary. Once the
locked `world` -> `choice` bridge actually starts, `AvalHeroMotion` queues the
selected path as the follow-on edge. Aval therefore uses `choice` only as the
routing and exact-continuity hub before the `choice` -> selected-path bridge;
the choice body is not presented as a scene. Both choices start unselected.
An explicit vote highlights the chosen option until the vote window expires.
Without a vote, the controller takes the Sword path without changing the vote
counts. The decision row switches to the centered outcome when the
controller requests the bridge, so the result is visible during the transition. The
outcome is prepared invisibly after selection, then fades in with a widening
reveal. The choices and hidden outcome variants share a grid cell that
reserves the height of the tallest layout at the current width, even before the panel is
visible. The vote hint appears only while the options are shown.

The full-bleed showcase is one viewport tall on desktop (64rem and up).
Its motion row fills the space left by the story indicators and reserved
decision panel. Below that breakpoint, the copy, media, and decision panel
stack in normal flow. The media slot uses the authored 16:9 canvas ratio where
the desktop full-bleed grid does not set its height, so mounting Aval does not
resize the slot.

## Required authored states

Use these legal lowercase state identifiers in the final Aval state graph:

| State | Expected visual content |
| --- | --- |
| `idle` | An ordinary audience member reclines or floats in space while holding a glowing phone. The pose must compose vertically on mobile and retain transparent space for the DOM story UI. |
| `world` | Fantasy-world atmosphere and restrained environmental motion begin to surround the same audience member. |
| `choice` | Audience choice body after the world-to-choice bridge and before the path-specific bridge. |
| `sword` | The audience member transforms into a sword-oriented knight. |
| `shield` | The audience member transforms into a shield-oriented knight. |
| `sword.aftermath` | The sword knight advances toward danger, such as a dragon or distant objective. |
| `shield.aftermath` | The shield knight protects a village, gate, or group. |
| `sword.end` | The sword knight's terminal body. |
| `shield.end` | The shield knight's terminal body. |

Character motion, transformation, authored world motion, and state-to-state
continuity belong in Aval. The social context remains DOM UI rather than baked
into the media: the `● LIVE` badge, audience presence count, participant
avatars/orbs, reaction pulses, vote accumulation around both options, the
visitor's joined vote, choice controls, story labels, and outcome copy are all
semantic or decorative DOM owned by the application.

## Authoring and compilation

When updating source footage, author `aval.json` using the footage's exact
frame ranges, transitions, ports, loops, dimensions, transparency mode, and
codec outputs. Do not infer frame ranges from the shell or use placeholder
timings as media timings.

Compile the authored project with:

```bash
npx @pixel-point/aval-compiler compile aval.json --out <output>
```

Copy the emitted bundle through the application's normal static-asset/CDN
pipeline. Preserve the compiler's codec declarations. Aval owns codec
selection and evaluates candidates in its documented fixed order:
AV1, VP9, H.265, then H.264. Source object or DOM order must not be used as a
preference mechanism.

## Application configuration

Add only the URLs that actually exist to `HERO_AVAL_SOURCES` in
`frontend/src/components/interactive/heroMediaConfig.ts`:

```ts
export const HERO_AVAL_SOURCES: AvalSources = {
  av1: 'https://cdn.example.com/hero/av1.avl',
  vp9: 'https://cdn.example.com/hero/vp9.avl',
  h265: 'https://cdn.example.com/hero/h265.avl',
  h264: 'https://cdn.example.com/hero/h264.avl',
}
```

At least one non-empty source is required before the Aval component mounts. An
empty configuration renders the placeholder and intentionally issues no `.avl`
request. `AvalHeroMotion` passes the controller target to Aval's declarative
`state` option. The controller holds `world` through its authored body while
the audience chooses, then requests the `choice` bridge. During the locked
world-to-choice transition, the component queues the selected `sword` or
`shield` result as Aval's follow-on request so the choice body is skipped
apart from its authored continuity entry frame. If a path is already stored
when the page loads, the controller resumes from Aval's authored `idle` state,
traverses `idle` -> `world` -> `choice` -> the saved path without reopening
the selector, then continues through that result's aftermath and end states.
Completion is determined by Aval's reported visual state; if a finite
aftermath completion edge reaches a branch end before the controller timer,
that reported end state advances the controller to the terminal phase. No
separate completion flag is persisted. Body timers begin only after Aval
reports the corresponding visual state, so bridge playback cannot consume body
time. A failed media chunk or fatal Aval error renders the idle fallback. The
controller still accepts votes and uses the same no-vote timeout, but shows the
final outcome without waiting for an Aval event. Reduced motion also keeps
the vote window while skipping the opening clip timers.

After adding real sources, test every branch in supported desktop and mobile
browsers, test reduced motion, and deliberately exercise Aval's fatal
`unsupported-browser` or `unsupported-profile` path. The application owns the
fallback presentation; a compiled bundle is not considered integrated until
those browser checks pass.
