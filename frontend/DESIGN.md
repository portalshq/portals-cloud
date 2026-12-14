---
name: Portals
description: Immersive editorial design system for the Portals production repository
sourceOfTruth: "src/views/vcs/a.tsx"
theme:
  direction: "cinematic, editorial, fluid, immersive"
  foreground: "#ffffff"
  fallbackBackground: "#010528"
  canvas:
    type: "animated WebGL color field"
    baseColors:
      deepIndigo: "#0E115F"
      violet: "#726DD2"
    transitionColors:
      cobalt: "#3A87CB"
      paleBlueGray: "#AAB5C3"
      magenta: "#DD30C9"
      dustyPink: "#C243A7"
      mutedGreen: "#8BBFAF"
  translucentSurface: "rgb(255 255 255 / 0.10)"
  translucentSurfaceHover: "rgb(255 255 255 / 0.20)"
  subtleBorder: "rgb(255 255 255 / 0.50)"
  structuralBorder: "rgb(255 255 255 / 0.50)"
  quoteBorder: "rgb(255 255 255 / 0.50)"
typography:
  displaySans: "DieGroteskC"
  textSans: "DieGroteskB"
  editorialSerif: "StkBureau"
  utilityMono: "AeonikFono"
layout:
  columns: 24
  headerHeight: "78px"
  siteMargin: "clamp(14.74px, calc(9px + 1.79375vw), 54.92px)"
  siteGutter: "clamp(6.74px, calc(1px + 1.79375vw), 46.92px)"
  sectionPadding: "clamp(76px, calc(67.429px + 1.339vw), 106px)"
shape:
  controlRadius: "4px"
  defaultRadius: "0px"
motion:
  standardDuration: "240ms"
  overviewEnter: "1250ms"
  overviewExit: "400ms"
  overviewStagger: "150ms"
---

# Portals Design Language

Always read the root DESIGN.md for core tokens. When editing UI inside a specific directory (e.g., (account) or (marketing)), also check for a local DESIGN.md in that directory and prioritize its layout and component overrides.

## 1. Creative direction

Portals is presented as a living creative environment rather than a conventional software interface. The page combines production-system precision with the scale and pacing of an editorial campaign: precise display headings size and positions, long full-viewport chapters, sparse white UI, and a continuously changing field of color behind the content.

The defining impression is **continuous immersive slate**. The background, typography, scroll pacing, and pinned transitions make the page feel like one evolving composition instead of a stack of isolated marketing sections.

The current design language is:

- Immersive rather than card-based for the editorial marketing narrative; focused transaction flows may use explicit selection cards.
- Editorial rather than dashboard-like.
- Color-rich rather than achromatic.
- Fluid and responsive rather than governed by a small fixed type scale.
- Mostly flat, with translucent glass used selectively for controls and grouped content.
- Precise in its grid and typography, expressive in its background and motion.

## 2. Canvas and color

### The canvas

The default HTML fallback is deep navy `#010528`. In the full experience, a fixed WebGL layer sits behind the page and supplies the visual atmosphere. Its ramps move through indigo, violet, cobalt, pale blue-gray, magenta, dusty pink, and muted green.

Color progression is a core part of the identity and gives each scroll chapter a distinct mood while preserving continuity.

### Foreground

White is the universal foreground:

- Primary text and icons: `#ffffff`
- Text is fully opaque white by default. `text-white/80` is the primary translucent text treatment; use it sparingly for labels or compact secondary metadata.
- Disabled-control opacity is an interaction state, not a text-hierarchy token; do not apply opacity to supporting copy to make it recede.
- Quiet fills: white at 10% opacity, 20% hover opacity.
- Borders : white at 50% opacity

The system does not use a separate brand accent for calls to action. Text hierarchy comes from type role, scale, spacing, and placement—not progressively weaker opacity. Surface and border opacity remain separate tools and do not set a precedent for translucent text.

### Translucency

Translucent white surfaces are intentionally used over the animated canvas:

- Overview list items: `white / 10%` with `20px` backdrop blur
- Capability group: `20%` white separators with `12px` backdrop blur

These treatments should remain sparse. They are functional lenses over the moving background, not a universal container style.

### Color rules

- Keep text white across all color-ramp states.
- Keep text fully white by default. Reserve `text-white/80` for sparse, short labels or metadata that genuinely needs a quieter tier; do not reduce paragraph, helper, or explanatory-copy opacity.
- Preserve enough darkness or saturation behind text to maintain contrast.
- Treat the WebGL palette as a continuous environmental field, not as discrete section background tokens.
- Do not introduce amber, slate, beige, or solid charcoal themes; they are not part of this page.

## 3. Typography

Typography carries most of the hierarchy. Four purpose-built families create a strong editorial contrast.

### Display sans — Die Grotesk C

Used for hero and section-scale statements.

- `t-d1-sans`: fluid `43.8–114.12px`, weight 300, line-height 95%, slightly positive tracking
- `t-d2-sans`: fluid `33.7–107.36px`, weight 300, line-height 100%, slightly positive tracking

The display sans is airy, light, and monumental. Large headings should usually be sentence case or lowercase, constrained by `em`-based max widths, and allowed to establish their own line breaks.

### Editorial serif — STK Bureau

Used inside major statements to change voice and emphasis rather than merely weight.

- `t-d1-serif`: fluid `45.8–116.12px`, weight 400, line-height 95%, tight negative tracking
- `t-d2-serif`: fluid `34.65–109.98px`, weight 400, line-height 100%, tight negative tracking
- `t-p-lg-serif`: fluid `19.69–29.73px`, weight 400, line-height 120%

The serif is the emotional register of the page. Use it for decisive phrases, lead copy, explanatory prose, and quotes.

### Text sans — Die Grotesk B

Used for supporting copy, headings, branding, controls, tables, and lists.

- `t-h3-sans`: fluid `25.48–42.22px`, weight 400, line-height 104%
- `t-p-sans`: fluid `15.69–25.73px`, weight 400, line-height 120%
- `t-button`: `18px`, weight 500
- Global CTA heading: fluid `37.91–104.87px`, weight 300, line-height 100%

### Utility mono — Aeonik Fono

`t-m2` is a fluid `13.74–22.11px`, 100% line-height utility style. Use its mono voice for:

- Two-digit overview indices
- Problem-card numbers
- Comparison labels
- Pricing periods
- Citations and compact metadata

Utility mono should remain terse. It is not a body or navigation font.
Number markers use single padding: `01`, `02`, `03`, not `001`, `002`, `003`.

### Type rules

- Build hierarchy with font role, scale, and placement—not many weights.
- Use the serif to create tonal shifts inside large sans statements.
- Preserve deliberately tight display leading.
- Keep large copy widths expressed in `em` so measure scales with type.
- Prefer sentence case or the brand's intentional lowercase voice. Do not use uppercase as a generic styling device, including for utility labels; avoid all-caps copy and wide tracking.
- Do not add decorative eyebrow/kicker labels above headings. Begin with the actual page or section heading; use a concise contextual label only when it conveys necessary information (for example, a form field name or status).
- Avoid generic system fonts and conventional 72px display ceilings; this page intentionally scales beyond them.

## 4. Layout and spatial system

### Grid

The primary layout is a responsive 24-column grid (`ui-grid`). Content frequently spans asymmetric subsets of that grid:

- Lead statement: 20 columns, offset by 2
- Overview: icon in 3 columns, title and copy across the remaining 21
- Workflow: copy on the left, ordered actions beginning around column 13
- Supporting hero label: narrow block offset from the left

Do not collapse desktop compositions into centered single-column containers by default. Offset, asymmetry, and wide negative space are essential.

### Fluid margins

- Site margin: `14.74–54.92px`
- Site gutter: `6.74–46.92px`
- Standard section block padding: `76–106px`
- Common section row gap: `30–52px`

Spacing is continuous across viewport sizes through `clamp()`. Fixed values are used mainly for component internals (`8`, `16`, `18`, `20`, `24`, `34`, and `36px`).

### Vertical pacing

Major chapters use generous vertical duration:

- Hero: at least one viewport high
- Lead, problem, and solution chapters: one viewport on desktop where appropriate
- Overview: a `900vh` scroll stage with a sticky full-screen composition and a dedicated mobile item layout
- Closing CTA: one viewport high

The page should breathe in chapters. Avoid compressing it into a conventional sequence of compact content bands.

### Responsive behavior

Desktop begins at `64rem`.

- Below desktop, complex grids become single-column or two-column arrangements.
- The overview keeps the existing mobile item composition within a pinned scroll sequence, sharing desktop's progress bar and blur timings. Mobile grid items fill the stage height; supporting copy reveals cumulatively in separate rows within a 400px-high scrolling text area. Every visible lineage node blurs on entry and exit. The lineage fills the remaining space and aligns with the text's starting column.
- Oversized decorative media may extend beyond its designed composition, but must be clipped by that composition rather than expanding the document viewport. Prefer `overflow-x: clip` on the owning section; avoid using page-wide overflow suppression to hide component-level overflow.
- In mobile app shells, constrain grid children with `min-width: 0`. Keep horizontally scrollable navigation inside its own viewport so its intrinsic link width cannot widen the sidebar or main content column.
- The shared header is fixed at the top at every breakpoint, transparent, and borderless.
- Comparison rows stack their metric and both states; contextual column labels appear inside each row.
- Pricing, cards, and audience groups stack to one column.

On `/interactive`, the hero stacks film and copy below `64rem` and layers the copy
over a scrim on desktop. A hero without media does not reserve an empty column.
Keep format card text in flow beneath the art, and let the formats section grow
with the grid. In the Bears simulation, keep the prompt and voting controls
below the scene so wrapping text cannot clip inside the media frame.
On `/production`, the mobile sticky introduction starts after the hero actions.
Use the homepage background poster as a decorative CSS layer so
an unavailable image never frames the viewport with broken-image chrome.

Mobile is a recomposition of the same narrative, not a miniaturized desktop layout.

## 5. Components and recurring patterns

### Header

The header is `78px` high, fixed, transparent, borderless, and overlays the page. It contains:

- Lowercase `portals` wordmark in the sans heading face
- An optional breadcrumb for page context
- A `Get started` action that links to pricing (same-page `#pricing` on the homepage, `/#pricing` elsewhere)

Keep navigation minimal. The moving canvas and hero need visual room. Do not add an opaque fill, blur, or divider line to the shared header.

### CTA button

The primary CTA is a compact glass control:

- Minimum width `180px` from the medium breakpoint
- Height `48px`
- Horizontal padding `18px` left and `12px` right
- `4px` radius
- `1px` text-white/50 border
- White/8 fill
- `32px` backdrop blur
- White text in medium sans
- 240ms backdrop transition; hover fill moves to bg-white/20 and border to border-white/80

There is no solid accent button, shadow, lift, or transform.

### Number labels

Sequence labels pair:

- An `8px × 8px` solid white square
- A utility-mono number, generally single padded (`01`, `02`, …)
- A wide `32px` horizontal gap in the overview; tighter variants may use `8px`

This square-plus-number construction is the recurring marker language.

### Editorial content groups

Problem cards and audience entries rely on shared grid alignment and whitespace rather than independent filled cards. Pricing tiers may use restrained tier-specific translucent fills and clear outlines to make commercial choices easy to compare. Use a bordered, selectable surface when a repeated item is an actual choice; otherwise prefer the open editorial-group pattern.

Do not automatically add borders around every item. Some groups are intentionally open; separators appear only where the composition needs them.

### Comparison table

The comparison is a typographic three-column matrix:

- Metric
- Without Portals
- With Portals

### Capability group

Capabilities form a two-column glass-adjacent grid on desktop:

- `1px` gaps created by a bg-white/20 parent background
- `4px` group radius
- `12px` backdrop blur
- `24px` item padding

Items themselves remain transparent so the animated field reads through.

### Workflow items

Workflow steps are simple bordered rows:

- `1px` inherited white border
- `4px` radius
- `18px` padding
- `8px` vertical separation

The treatment is quieter and more compact than the capability group.

### Quotes

Quotes use a single white left rule with `18px` left padding, large editorial serif copy, and a mono citation below. A side rule is appropriate here because it denotes quotation, not decoration.

### Icons

Overview icons are abstract, geometric SVG line/forms rendered in the current text color. Their width scales fluidly from `44–86px`. Icons are editorial anchors, not small badges inside cards.

## 6. Motion and scroll behavior

Motion is a principal design material.

### Environmental motion

The fixed WebGL layer responds to scroll markers and changes color ramps across the narrative. Page content remains transparent so this background can unify every section.

The homepage hero uses the Aval experience's idle clip without audience controls. The showcase reuses the interactive experience and starts it only when visible; its player and story timer stop while it is offscreen.

### Overview chapter

On desktop, the overview is pinned while five concepts advance through scroll:

- Repository
- Identity
- History
- Provenance
- Collaboration

Each state replaces the previous one in place. Content exits with opacity and `10px` blur over `400ms`, then enters over `1250ms` using an expressive ease-out curve. Four content layers stagger by `150ms`: title/icon, first copy column, middle copy/list column, and final statement. A thin horizontal progress line scales from the left.

On mobile, the existing `OverviewMobileItem` composition shares desktop's pinned scroll sequence, active-stage state, progress bar, and bidirectional blur transitions. Each item fills the available stage height. Supporting copy occupies separate rows; scroll progress reveals each row while retaining earlier rows, as on desktop. The lineage uses two visible nodes and remains available on short mobile screens with tighter spacing. Reduced-motion preferences disable mobile transitions. Desktop behavior is unchanged, including hiding the lineage and its grid row on viewports 760px high or shorter.

### Interaction motion

- Use `240ms` as the default for simple control color/backdrop feedback. Use a slower transition only when the motion is perceptible and intentional; staged overview choreography uses its separately specified timings.
- Do not add routine card lifts, bounce, parallax text, or shadow animation.
- Preserve `prefers-reduced-motion`: overview transitions are disabled when reduced motion is requested.

## 7. Composition patterns

Use these patterns when extending the page:

1. **Monumental statement:** a light-weight display sans sentence with one strategically chosen serif phrase.
2. **Asymmetric explanation:** title or lead copy occupying 9–16 of the 24 columns, balanced by negative space or supporting content.
3. **Open grid:** repeated content aligned by the parent grid without compulsory card chrome.
4. **Hairline matrix:** comparisons organized with white/20 one-pixel rules.
5. **Glass lens:** a small interactive control or grouped module that lightly blurs the animated canvas.
6. **Full-screen chapter:** one key idea with enough vertical space to feel like a scene rather than a section.
7. **Square and index:** compact sequence metadata paired with the white square marker.

## 8. Do and do not

### Do

- Let the animated color field remain visible through the page.
- Use full-opacity white for text by default. `text-white` is the only translucent text class, reserved sparingly for brief labels or compact metadata; never use lower-opacity text classes.
- Write labels and headings in sentence case or intentional lowercase. Do not style text in all caps or add wide tracking as a generic hierarchy cue.
- Start pages and sections with their real heading, not a decorative eyebrow or kicker. Add a short label only when it carries functional context.
- Pair Die Grotesk and STK Bureau within important statements.
- Use the 24-column grid to create offset and asymmetric compositions.
- Scale typography and spacing fluidly.
- Give major narrative moments viewport-scale breathing room.
- Use translucent blur selectively for CTAs, compact lists, and grouped capability content.
- Use one-pixel white rules for tables and deliberate structural divisions.
- Preserve the sticky overview’s staged blur-and-opacity rhythm.
- Recompose complex interactions for mobile.

### Do not

- Do not use Geist or JetBrains Mono; they are not the page’s typefaces.
- Do not describe the system as brutalist, achromatic, or zero-radius.
- Do not prohibit backdrop blur; it is part of the implemented component language.
- Do not place content on opaque dark cards; transparent outlined selection controls and restrained translucent fills are appropriate when a surface has a functional grouping or choice role.
- Do not add shadows or elevation to create hierarchy.
- Do not turn every repeated editorial item into a bordered card. Use borders to signal real grouping, boundaries, or explicit choices.
- Do not add gradients as isolated CSS decoration; color belongs to the shared WebGL environment.
- Do not add a conventional navigation bar full of links.
- Do not standardize all headings into one sans style; serif contrast is fundamental.
- Do not shorten the desktop overview into a static card grid.
- Do not use bright accent colors for individual controls that compete with the canvas.

## 9. Source-of-truth rule

`src/views/vcs/a.tsx`, together with `src/saga-repro.css`, `src/saga.css`, and `public/saga-webgl.js`, defines the marketing visual foundation. Shared component source defines reusable controls and page shells. This document turns those into repeatable principles for new components and pages. If implementation and documentation diverge, verify whether the source is an intentional local variant before updating the shared rule.

## 10. Marketing subpages (everything under `app/(marketing)/` except `/`)

Subpages reuse homepage tokens without depending on the WebGL canvas. The canvas may
tint the background where present; the flat fallback is `#010528` and must hold
contrast on its own.

- Type: pillar H1s use `t-d2-sans`. `t-d1-sans` is reserved for `/` and the
  `/use-cases` hub. Use sentence case or intentional lowercase throughout; do
  not add uppercase eyebrow labels. Keep supporting copy fully white, with
  `text-white` used only for sparse, brief labels or metadata.
- Surfaces: hairlines `white/20`, fills `white/10`, hover `white/20`.
  One primary glass CTA + one quiet `plain` secondary per viewport.
- Banned on subpages (do not reintroduce): solid `#343434`, `#101010`, amber/beige
  `#d4a15c`, `bg-white/8`, forced `!lowercase` on containers, per-page bespoke
  headers. Use `src/components/marketing/MarketingPageShell.tsx`.
- Page shell: `ui-grid`, section padding `py-fluid-[76,106]`, hero `min-h-[70vh]`,
  H1 `max-w-5xl`, lede `max-w-3xl`, shared `MarketingHeader` breadcrumbs.

## 11. Reusable styling reference

Use these principles as the default when creating any new page or component. They define the shared visual grammar; the page's purpose determines its composition and exact spacing.

### Text and hierarchy

- Set primary and supporting text in full-opacity white. The only permitted translucent text utility is `text-white`, used sparingly for short field names, compact metadata, or similarly minor labels. Never use weaker text opacity to manufacture hierarchy.
- Establish hierarchy through semantic role, typeface, size, weight, line-height, measure, and whitespace. Use the defined Die Grotesk and STK Bureau families; mono is for concise utility information, not paragraphs.
- Prefer sentence case or intentional lowercase. Do not use all-caps labels, arbitrary uppercase, or wide tracking as a default styling technique.
- Do not add decorative eyebrow/kicker text above headings. Lead with the actual page or section heading. Add a label only when it communicates useful context such as a field name, status, or sequence.
- Keep explanatory and helper copy readable at full opacity. Reserve color changes for meaning (for example, errors), not generic secondary ranking.

### Layout and spacing

- Choose the layout to fit the content: use the 24-column asymmetric grid and fluid margins for editorial/marketing compositions; use a readable constrained column for focused tasks and forms. Do not force every page into one template.
- Use whitespace to group related content and distinguish hierarchy. Prefer the existing fluid spacing tokens for page-level rhythm and a consistent compact scale (`8`, `12`, `16`, `20`, `24`, `32`) inside controls and groups.
- Fluid spacing utilities accept any `[min,max]` pair in px: `p-fluid-[76,106]`, `p-x-fluid-[30,52]`/`px-fluid-[30,52]` (padding-inline), `p-y-fluid`/`py-fluid` (padding-block), `pt`/`pr`/`pb`/`pl`/`ps`/`pe-fluid`, `m*`/`gap*`/`space-x`/`space-y`/`w`/`h`/`min-w`/`min-h`/`max-w`/`max-h`/`size`/`inset*`/`top`/`right`/`bottom`/`left-fluid`. They emit `clamp(min - 0.0523Δ, vw-linear, max + 0.6218Δ)` interpolated across the 320–2560px viewport range, matching the saga scale values exactly. Generated by `src/lib/fluid-spacing-plugin.js` (registered via `@plugin` in `app/globals.css`); the vendored `src/saga.css` also ships a fixed, enumerable subset of the same classes.
- Align repeated elements to a shared grid or edge. Stack controls on narrow screens and introduce columns only when they remain legible and comfortably operable.
- Let the ambient background remain visible. Do not add a panel simply to contain content; a surface needs a clear grouping, interaction, or readability purpose.

### Surfaces, borders, and shape

- Keep default surfaces transparent or subtly translucent. Use white fills around 5–12% for quiet grouping and hover states; stronger fills should be reserved for a clearly selected or emphasized state. Surface opacity does not license translucent text.
- Use hairline borders (`white/10–20`) for structural separation, and stronger outlines (`white/50` or above) when a control must read as an explicit boundary or choice. Do not outline every content group.
- Use the 4px control radius for interactive elements; keep general editorial surfaces flat unless the source pattern calls for grouping. Avoid shadows, elevation, and decorative gradients.
- Keep focus, hover, pressed/selected, disabled, and error states distinguishable. State changes must preserve text contrast and be perceivable without relying on opacity alone; use semantic HTML and ARIA state where applicable.

### Controls and interaction

- Buttons and links should look and behave like their function: primary actions use the shared compact glass CTA; secondary actions may use the plain underlined appearance; choices should present a clear boundary and selected state without disguising one option as body copy.
- Keep labels and action copy concise, in sentence case or intentional lowercase. Avoid ornamental all-caps microcopy.
- Use `240ms` as the default duration for simple color, border, or backdrop feedback. Limit transitions to the properties that change. Use longer choreography only for deliberate narrative motion, following the overview pattern above.
- Provide visible keyboard focus, adequate hit areas, disabled feedback, and reduced-motion behavior for substantial animation. Do not add routine lift, bounce, or shadow effects.

### Page frame and navigation

- Use semantic landmarks and a clear heading order. A page begins with its actual title, not a decorative label. Keep task flows direct; editorial pages may use the more expansive chapter-based composition.
- The shared site header stays fixed, transparent, and borderless, with minimal navigation and a clear path to pricing. Do not add an opaque bar, divider, or per-page header variant.
- On small screens, preserve hierarchy and breathing room while recomposing complex grids and interactions; do not merely shrink desktop layouts.
