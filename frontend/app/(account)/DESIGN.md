# Account Workspace Design Language

## Scope and precedence

This document governs UI under `app/(account)/`. Read it after
`frontend/DESIGN.md`; its account-workspace rules override the broader
editorial marketing composition where they conflict.

The implemented sources remain authoritative. Before changing an account
surface, review the source that owns the pattern:

- Channel workspace and its controls:
  `src/components/builder/ChannelStudio.tsx` and
  `src/components/builder/builder-studio.css`.
- Account navigation shell:
  `src/components/account/AccountSidebar.tsx` and
  `src/components/account/AccountSidebar.module.css`.
- Account forms, feedback, and administrative lists:
  `src/components/account/`.
- Global interactive tokens and reduced-motion behavior:
  `app/globals.css`.

Do not restyle a shared account component from a route with one-off utility
classes. Extend the owning account or builder component so the pattern stays
consistent. When this guide and a source disagree, follow the source, then
update this guide if the difference is intentional.

## Direction

Account is a focused production workspace, not a marketing chapter. Its visual
language is a dark navy control room: a persistent account rail, a generous
live-work area, one coral action path, and restrained white structural lines.
Keep task UI direct and operational. The workspace has depth through nested
navy surfaces and translucent white states, never through drop shadows.

## Tokens and typography

Use the existing interactive tokens from `app/globals.css`:

| Role | Token/value |
| --- | --- |
| Canvas | `--interactive-navy` (`#010528`) |
| Surface | `--interactive-navy-surface` (`#070C3B`) |
| Elevated stage | `--interactive-navy-elevated` (`#0C134F`) |
| Deep stage gradient endpoint | `--interactive-navy-deep` (`#0E115F`) |
| Primary action and focus | `--interactive-coral` (`#F06C49`) |
| Primary-action hover | `--interactive-coral-hover` |
| Focus treatment | `--interactive-focus-ring` |
| Control timing | `--interactive-duration` (`180ms`) |
| Control easing | `--interactive-ease-out` |

- Set account workspace copy and icons in white. Use
  `rgb(255 255 255 / 0.50)` only for compact supporting metadata such as the
  builder's credit or trace context.
- Use the existing `t-h3-sans`, `t-p-sans`, `t-p-sm-sans`, and `t-m2` roles.
  The account UI does not introduce a route-local type scale or decorative
  editorial serif treatment.
- Preserve the account shell's white hairlines: `white/20` for passive
  structure, `white/30` for form controls, `white/50` for outlined navigation,
  and full white only for an active or intentionally high-emphasis boundary.
- Preserve the global no-shadow policy. Do not add box shadows or elevation
  utilities to communicate hierarchy.

## Shell and navigation

- Keep the desktop account shell as a two-column grid: a fixed `16rem`
  navigation rail and a `minmax(0, 1fr)` content column. Every child that can
  overflow needs `min-width: 0`.
- The rail is `#07112c`, uses generous clamp-based padding, and remains visible
  from `768px` upward. The rail owns account identity, account switching, and
  primary account navigation.
- Model account navigation as pill links: `9999px` radius, white/50 outline,
  `11px 16px` navigation padding, and white-on-`#07112c` inactive state. The
  active link inverts to a white fill with `#07112c` text.
- At narrow widths, replace rather than compress the rail: use the existing
  48px circular menu trigger and the dark mobile sheet. Do not allow a
  horizontal link row to widen the viewport.
- Keep account and account-switcher links semantic (`nav`, `aria-current`) and
  close the mobile sheet after navigation.

## Channel workspace

- Use the Channel Studio composition for creation work: a `100svh` flex
  workspace with `16px` outer padding, a compact header, and one resilient
  content row that changes to a column at `1024px`.
- Put the stage in a rounded `28px` navy field. The established stage treatment
  is a radial gradient from `--interactive-navy-deep` at the lower-right to
  `--interactive-navy-surface`.
- Use a rounded `28px` composer at `22rem` beside the stage; stack it beneath
  the stage at `1024px` and below. Composer controls use the surface navy and a
  `16px` backdrop blur.
- Use a compact segmented tab control for sibling workspace views: `3px`
  internal padding, a `999px` boundary, and a `white/18` selected fill. Keep
  the anchor-position sliding indicator where supported and its selected-fill
  fallback elsewhere.
- Keep the primary build action coral, at least `50px` high, pill-shaped, and
  visibly disabled when unavailable. Use coral for the credit affordance,
  publishing, and the single current primary task; do not scatter it across
  secondary actions.
- Treat starter prompts, program choices, and asset controls as quiet
  white/6 surfaces that strengthen to white/18 on hover. They are selectable
  options, not ornamental cards.

## Forms, lists, dialogs, and feedback

- Use one `1px` white structural boundary for inputs, list rows, explicit
  choices, and dialogs. Default account form controls use transparent fill,
  white/30 borders, and `8px 12px` internal padding.
- Reusable account secondary actions use the shared `buttonClass`: square
  corners, white/30 outline, `16px 8px` padding, `t-p-sm-sans`, and a
  white-border hover. Do not turn every administrative action into a coral
  button.
- Keep ordinary account list rows open, aligned, and functional. Add a
  white/20 bordered row only where it is a distinct managed entity such as a
  project, member, or API key.
- Dialogs use a full-screen `rgb(1 5 40 / .76)` blurred backdrop and a centered
  navy-surface content panel with a white/20 border. Preserve the `88dvh`
  maximum so long account actions remain scrollable on short screens.
- Report errors inline and adjacent to the action that failed. Builder errors
  use the coral left rule; account panel errors retain their concise
  `t-p-sm-sans` presentation. Do not use a global toast as the only error
  channel for a form.

## Interaction and accessibility

- Every interactive account control has a visible focus state. Builder controls
  use a `2px` coral outline with a `3px` offset; shared interactive utilities
  use `--interactive-focus-ring`.
- Controls remain usable with a `42px` minimum height in the builder and a
  `48px` circular mobile-menu target. Preserve disabled opacity and
  `not-allowed` cursor feedback.
- Restrict transitions to state feedback. Builder tab and surface color changes
  use short easing; do not add card lifts, bounce, parallax, or shadow motion
  to task-oriented account UI.
- Respect `prefers-reduced-motion`; the global interactive duration resolves to
  `1ms`. Do not introduce an account animation that bypasses that token.
- Keep dialogs, build traces, status messages, and form errors in their
  existing semantic roles (`role="status"`, `role="alert"`, native controls,
  labeled navigation).

## Responsive frame

- Use `min-h-[100dvh]` for route-level account pages. Use `100svh` only for
  the established Channel Studio application frame.
- Focused administration pages stay within the existing `max-w-3xl` reading
  column and use the established `px-24 py-40` page spacing.
- Recompose dense controls at `1024px`; do not rely on horizontal scrolling
  for the stage/composer layout. At mobile widths, preserve `16px` workspace
  padding and reserve space for the sheet trigger.

## Implementation checklist

- Read the owning account or builder component before choosing a visual
  pattern.
- Use the existing interactive tokens and typography roles rather than raw
  colors, bespoke fonts, or shadow utilities.
- Give one primary action coral treatment; keep secondary account actions
  quiet, outlined, and legible.
- Validate desktop rail, mobile sheet, stage/composer stacking, keyboard focus,
  and reduced-motion behavior after a visual change.
