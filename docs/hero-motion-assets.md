# Homepage hero motion assets

The homepage hero shell is ready for an authored Aval bundle, but no source
footage or compiled `.avl` file is checked in. Until real sources are
configured, the hero deliberately renders labeled composition placeholders and
makes no media requests.

## Required authored states

Use these legal lowercase state identifiers in the final Aval state graph:

| State | Expected visual content |
| --- | --- |
| `idle` | An ordinary audience member reclines or floats in space while holding a glowing phone. The pose must compose vertically on mobile and retain transparent space for the DOM story UI. |
| `world` | Fantasy-world atmosphere and restrained environmental motion begin to surround the same audience member. |
| `choice` | The authored motion holds a composition that leaves the DOM sword and shield controls unobstructed. |
| `knight-sword` | The audience member transforms into a sword-oriented knight. This is the high-value authored transformation for the sword branch. |
| `knight-shield` | The audience member transforms into a shield-oriented knight. This is the corresponding high-value transformation for the shield branch. |
| `aftermath-sword` | The sword knight advances toward danger, such as a dragon or distant objective. The pose must make the earlier decision's consequence legible. |
| `aftermath-shield` | The shield knight protects a village, gate, or group. The pose must visibly differ from the sword aftermath. |

Character motion, transformation, authored world motion, and state-to-state
continuity belong in Aval. The social context remains DOM UI rather than baked
into the media: the `● LIVE` badge, audience presence count, participant
avatars/orbs, reaction pulses, vote accumulation around both options, the
visitor's joined vote, choice controls, story labels, and outcome copy are all
semantic or decorative DOM owned by the application.

## Authoring and compilation

Once final source footage exists, author a real `motion.json` using the footage's
exact frame ranges, transitions, ports, loops, dimensions, transparency mode,
and codec outputs. Do not infer frame ranges from the shell or use placeholder
timings as media timings.

Compile the authored project with:

```bash
npx @pixel-point/aval-compiler compile motion.json --out <output>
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
request. `AvalHeroMotion` passes the current hero phase to Aval's declarative
`state` option so restored branches initialize directly in `aftermath-sword` or
`aftermath-shield`. The lazy media slot and configuration validation sit inside
an application-owned error boundary; malformed configuration, a failed media
chunk, or a fatal Aval error renders the static placeholder while preserving the
story UI.

After adding real sources, test every branch in supported desktop and mobile
browsers, test reduced motion, and deliberately exercise Aval's fatal
`unsupported-browser` or `unsupported-profile` path. The application owns the
fallback presentation; a compiled bundle is not considered integrated until
those browser checks pass.
