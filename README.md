# Portals Platform — Capability Runtime & Channel Infrastructure

This repo is the **infrastructure layer** that powers `studio-app` and `25thChapter`,
extracted into reusable, versioned packages so any developer — internal or third-party —
can compose a new channel (audience-directed film, live game show, text/image narrative,
VR room, emergent series) out of the same primitives, instead of every channel type
being its own vertical stack.

## Why capability-first, not channel-first

The four target channel types (branching film, live game show, text/image narrative,
VR/social) are being built **in parallel with no prioritization**. That's only cheap if
none of them get a bespoke stack. Every channel type in this repo is assembled from the
same five capability packages — `realtime-fanout`, `video-delivery`,
`text-image-delivery`, `identity`, `narrative-engine-adapter` — plus the resolver/registry
control plane. Building a new channel type should mean writing a manifest, not writing
infrastructure.

## What's new here vs. what already exists

- **PX protocol (v0)** and the **Narrative Engine (v0, alpha)** already exist and are
  live in `studio-app` and `25thChapter`. This repo does **not** rebuild them. It wraps
  them in capability-contract adapters (`packages/resolver`,
  `packages/capabilities/narrative-engine-adapter`) so they become consumable by *any*
  channel through the same interface, instead of bespoke per-product integrations.
  See `docs/architecture-decision-records/0003-*.md` for the non-breaking integration
  plan.
- **Everything else in `packages/`** — the runtime, registry, real-time fan-out,
  delivery capabilities, identity, SDK — is genuinely greenfield. None of this existed
  before this repo.

## Pilot room internal reviewer

The pilot room displays each configured Portals team member as a system-managed **Portals team reviewer** (`portals_team_reviewer`), separate from customer review assignments. Team identity comes from the `PORTALS_TEAM_EMAILS` server variable (comma-separated; falls back to `LEADS_NOTIFICATION_EMAIL`), not an email-domain match. Customers cannot invite, assign customer roles to, remove, or claim internal members through reviewer controls or the pilot API. Team accounts auto-provision on first magic-link sign-in, including backfilled approver/admin access to pilots created before their address was configured.

## Repo layout

```
packages/
  contracts/                    # Capability contract types + channel manifest schema (zod)
  runtime-core/                 # Control plane: session orchestrator, data-plane gateway
  registry/                     # Capability registry (register/resolve/version)
  resolver/                     # PX address resolver — adapter over existing PX v0
  capability-identity/          # Cross-channel audience identity & session
  capability-interaction-orchestrator/  # Input windows, submissions, arbitration, lifecycle outbox
  capability-live-production/   # Live + VOD session abstraction
  capability-narrative-production/ # Narrative production capability
  capability-realtime-fanout*/  # Chat + polls + lobby control — one pub/sub primitive
  capability-chat-ingress/      # Chat ingress capability
  capability-email-notifications/ # Email notification capability
  capability-queue-broadcast/   # Queue broadcast capability
  capability-text-image-delivery/ # 25thChapter-style chapter/text/image delivery
  capability-video-delivery/    # Video delivery capability
  capabilities-redirect/        # Capabilities redirect helpers
  monetization/                 # Billing, purchases, Connect settlement, entitlements, outbox
  platform-billing/             # Platform billing surfaces
  analytics/                    # Event contracts, browser recorder, Segment adapter, delivery connector
  policy/                       # Policy evaluation
  channel-registry/             # Channel registry
  sdk/                          # Developer CLI + channel manifest loader
infra/
  terraform/linode/             # LKE cluster + Object Storage (cloud-agnostic via K8s)
  terraform/akamai-cdn/         # Edge/CDN config for video + asset delivery
  k8s/base/                     # Base manifests: namespace, runtime-core, registry, NATS
docs/
  architecture-decision-records/
```

## Channels ambient WebGL

The Channels Next.js app mounts an asset-free Three.js background across the feed, browse index, and channel rooms. `channels/components/background/` contains the thin React mount, GLSL shaders, deterministic animation math, and renderer lifecycle. Spectral ribbon meshes translate through perspective Z-depth over a procedural coral-and-cyan atmosphere; damped pointer and nested-feed scrolling provide depth-weighted parallax.

The scene is dynamically imported on the client, capped at 1.5 device pixel ratio, paused in hidden tabs, and disposed completely on unmount. Reduced-motion users receive a static composed frame. WebGL initialization failure or context loss reveals the CSS atmospheric fallback without affecting channel controls or playback. No models, textures, environment variables, or external asset requests are required.

Use `npm run dev --workspace channels` for local development, `npm run typecheck --workspace channels` for static checks, and `npm test --workspace channels -- --coverage` for the Vitest suite and coverage gate.

## Homepage interactive hero

The marketing homepage contains a responsive live-story shell in
`frontend/src/components/interactive/`. Its explicit state controller advances
from an ordinary audience member into a shared sword-or-shield decision, a
knight transformation, and a persistent branch-specific consequence. The
resolved `HeroPath` is available through the homepage hero context, mirrored as
`data-hero-path`, and retained in `sessionStorage` for same-session navigation.
Neither choice is preselected. If no vote is cast within the eight-second
window, the story continues on the Sword path without counting a visitor vote.
Reduced-motion visitors can vote without watching the opening sequence.
If Aval cannot play, the controls still show the chosen or automatic outcome.
During normal playback, the controller opens the vote over the `world` body
and requests Aval's `choice` route at the end of the window. Once the locked
world-to-choice bridge starts, the component queues the
selected `sword` or `shield` state as the follow-on edge. `choice` remains a
valid Aval visual state for graph routing, continuity, and runtime events, but
its body is skipped rather than presented as a separate scene.

Aval is integrated through `@pixel-point/aval-react` using the adapter's
declarative state boundary. The application owns lazy-media, malformed-source,
and fatal failure fallbacks. The four codec sources are hash-addressed files
under `frontend/public/media/interactive/hero/`, configured in
`frontend/src/components/interactive/heroMediaConfig.ts`. Live presence,
audience avatars and reactions, vote accumulation, the visitor's joined vote,
and outcome UI are DOM layers rather than authored media. See
[docs/hero-motion-assets.md](docs/hero-motion-assets.md) for the required
authored states, source configuration location, and compiler workflow.
For local clip playback debugging, set `NEXT_PUBLIC_AVAL_DEBUG=true` in
`frontend/.env.local`; see
[docs/hero-motion-debugging.md](docs/hero-motion-debugging.md).

The `/interactive` landing page uses a separate muted, inline hero video
(`group_hands.mp4`) from the public CDN. Its existing `group_hands.png` artwork
is the video poster and remains visible when reduced motion disables playback.
The title and actions sit below the film on phones and tablets, and overlay the
film on desktop. Format cards on the landing page and portfolio size to their
content instead of squeezing descriptions and actions into the image or viewport.

## Marketing metadata and social previews

`frontend/src/lib/seo.ts` is the source of truth for marketing metadata,
canonical URLs, Open Graph media, Twitter cards, and JSON-LD. The root
title is `Interactive Entertainment & Creator Platform`. The homepage hero
invites visitors to "Build and watch on the creator-driven interactive
entertainment network." The formal network positioning remains
"Portals is the creator-driven interactive entertainment network for audience
participation." in metadata and structured data, keeping its discoverability
description precise without repeating it verbatim in the hero.

Entertainment-facing routes opt into `TEASER_OG_SHARE_MEDIA`. The shared teaser
media pairs `https://cdn.portals.works/teaser.mp4`, constructed through
`cdnImageUrl('teaser.mp4')`, with the hosted 1200×630 `/teaser-poster.jpg`
poster. The poster supplies the `og:image` and Twitter large-image fallback on
platforms that do not render the `og:video` fields. `/production` and
`/production-memory` explicitly own the static `/og-image.jpg` production-memory
preview. The legacy `/resources/production-memory-brief` metadata uses the same
image even though that URL permanently redirects to `/production-memory#download`.
That image is not a global default, so new marketing pages must choose an
appropriate explicit share image or video rather than inheriting production
positioning accidentally.

Published blog posts are indexable by default. Sanity's `seo.noIndex` flag
controls the article's robots metadata and excludes flagged articles from
`/sitemap.xml`; the flag does not unpublish the article or remove it from the
blog listing.

The `/blog` hub and each article include the shared teaser `og:video` and
`/teaser-poster.jpg` fallback. Article-specific Sanity share images or cover
images take precedence for `og:image`, with the teaser poster used only when
both are absent. `/newsletter` uses the same teaser Open Graph video and poster
pair for platforms such as iMessage and Discord, while its Twitter metadata is
an experimental X Player Card. The player card points X at the lightweight,
noindexed `/embed/teaser` iframe route and uses the 640×360
`/teaser-player-poster.jpg` preview. That embed route permits framing only by
X/Twitter domains through `frame-ancestors`, omits `X-Frame-Options`, keeps the
longer teaser click-to-play rather than autoplaying it, and relies on the iframe
video element rather than the obsolete `twitter:player:stream` tags. Player
Cards remain platform-dependent: X may render the player only after activation
or may fall back to the poster, and cached posts can require a fresh URL.

## Infra target

Kubernetes-first on **Linode (LKE)**, CDN/edge on **Akamai**. Rationale in
`docs/architecture-decision-records/0001-*.md` — short version: standard K8s underneath
means this is portable to any provider later without a rewrite, Akamai's edge network is
materially cheaper for the video egress that dominates platform unit economics, and
Linode Object Storage is S3-API-compatible so nothing here is locked to a proprietary
storage API.

## Status

Pre-alpha. Contracts and runtime are scaffolds, not yet wired to live infra. Treat this
as the structural skeleton the team fills in, not a deployable system yet.

## Account SaaS and repository viewer

Signed-in users manage their team at `/account/<id>/...`: **Projects** (Lore repositories linked to the account, with an embedded repository and asset viewer), **Team** (members, roles, invitations), **Developers** (service-account API keys for CI), **Settings**, and **Preferences** (including connecting a Lore identity).

- Code: `frontend/src/lib/account/` (service, store, gateway adapters), API under `frontend/app/api/account/` and `frontend/app/api/repo-view/`, migration `frontend/migrations/017_account_saas.sql`. Tests: `npm run test:account` (vitest).
- Authorization reuses the auth gateway: a project is a Lore repository whose owner links it. A platform service account becomes an owner, and `reconcileAccess` grants every active member (with a connected Lore identity) and the account service account `collaborator` on each linked repository (gateway resource id `urc-<32 hex>`). Grants are recorded in `repo_access_grants` and reconciled idempotently; nothing is deleted.
- Members connect their Lore identity once (Account > Preferences or the link flow) so their gateway subject is known; until then the team page shows access as pending.
- The viewer is the dependency-free static app from the px repo (`px/viewer`), vendored into `frontend/public/viewer` by `npm run vendor:viewer` (`npm run check:viewer` verifies the manifest). It reads through `/api/repo-view/<account>/...`, which authorizes membership and forwards to the `px-view cloud` server.
- Environment: `AUTH_GATEWAY_GRPC_ADDRESS`, `AUTH_GATEWAY_GRPC_TLS`, `AUTH_GATEWAY_ADMIN_URL`, `AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN`, `PLATFORM_SERVICE_ACCOUNT_ID`, `PLATFORM_SERVICE_ACCOUNT_API_KEY`, `PX_VIEW_SERVER_URL`, `PX_VIEW_INTERNAL_TOKEN`. The gateway's login redirect allowlist must include the site origin.
- AWS Cognito is deprecated and unused in production; `application_users.cognito_subject` is only a database column.
- Future option: explicit per-repository grants (instead of account-wide sync) can reuse the same gateway relationship endpoints and the `repo_access_grants` ledger.

## Channel Studio

Open `/account` to build and play a private interactive program without signing in. `?new=1&format=interactive-stories` opens a fresh composer; `program=<id>` reopens an authorized draft. The browser receives a signed, seven-day sandbox cookie and five build attempts. Open the magic link in that browser to transfer the draft, its versions, and its assets to your owned account.

- Apply `frontend/migrations/018_channel_app_builder.sql` to the application database before enabling traffic. Set `LEADS_DATABASE_URL` and `LEADS_HASH_KEY`. The database owns the credit ledger, one-active-build rule, and daily build cap (`BUILDER_DAILY_BUILD_LIMIT`).
- The server uses AI SDK tools to produce validated branching scene documents, not executable code. Google is the default for text, image, and video tools. Configure server-only providers and keys using `frontend/.env.example`. `BUILDER_DRY_RUN=true` uses deterministic fixtures in development; it still needs a migrated test database.
- Accounts start with 500 credits. Prototypes use 5 credits, optional production media uses 20 for an image or 80 for a video, and publishing is free. Set the two builder Stripe Price IDs to enable top-ups; the existing signed webhook grants credits once per paid Checkout session.
- Studio no longer creates legacy watch URLs on publish; existing links still work. Migration `021` adds version-scoped Channels release requests. Leave the feature disabled until a trusted release worker and Channels promotion are deployed. Migration `019` retains new publication audit metadata; it does not backfill previous releases.
- Frontend browser, lead and PX analytics use `@portalshq/analytics` and Segment. Set server-only `SEGMENT_SERVER_WRITE_KEY` and a UTC `ANALYTICS_START_AT` for the lead outbox cutover. Browser events are best effort and opt-in. Migration `020` adds durable delivery of new authenticated builder events for opted-in users; the existing authenticated retry job drains up to ten due events per invocation. Configure its cadence for the expected event volume. Anonymous server events remain local. No historical replay or dual delivery is enabled.
- Run `npm run test:builder --workspace=frontend`. Set `BUILDER_TEST_DATABASE_URL` to a **disposable** database with the account and builder migrations through `021` applied.
- The [program release design](docs/channel-program-releases.md) describes GitHub-backed bundles, metered full-app previews and Channels promotion. The bundle validator is available; these workflows are not connected to Studio yet.

## Marketing lead qualification

The progressive AI production assessment, scoring/routing, encrypted lead persistence, Apollo projection, and self-serve pilot handoff are documented in [marketing/ASSESSMENT.md](marketing/ASSESSMENT.md). Follow the frontend and lead-folder guidance when editing this funnel. The specification includes current field IDs, branches, analytics/privacy, compatibility, and local validation commands.
