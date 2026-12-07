# Channel program releases

Studio no longer creates legacy watch snapshots for new publish requests.
Existing watch URLs are unchanged. Migration `021` adds a version-scoped
release request and status; it does not deploy a runtime. Leave
`BUILDER_CHANNELS_RELEASES_ENABLED=false` until a trusted worker can process
requests and record confirmed Channels promotions. Set `BUILDER_CHANNELS_ORIGIN`
to the HTTPS origin for public room links.

## Ownership and storage

- A channel owns programs; each program gets one private Portals-managed GitHub
  repository. The worker provisions it automatically on the first authorized
  build request, not per anonymous session. Use a scoped GitHub App; only the artifact service gets installation
  credentials. Pin source by repository ID and commit SHA, not a branch or tag.
- Build output includes the Channels client entrypoint, Node server entrypoint,
  validated channel registry, assets or immutable asset references, and a
  manifest with their digests. Attach releasable bundles to the private repository
  and use an OCI image pinned by digest to run the server. Use a restricted bucket
  for large media, referred to by immutable object key and digest.
- For new bundle-backed programs, PostgreSQL stores ownership, version,
  provenance, status, commit, artifact URI and digest, and audit metadata. Do not
  store code or media bytes there. Keep legacy programs and URLs as they are; do
  not backfill or drop legacy columns in this release.

## Build and preview

- The worker should dispatch a central GitHub Actions workflow on a trusted ref.
  Key jobs by program and version so different programs can build concurrently.
  Verify job identity and result before accepting a digest. Upload artifacts to
  the program's private repository from a separate trusted job; do not give
  the generated build repository credentials.
- Start with a pinned Portals template. The agent can change frontend and backend
  source through a validated file interface; users cannot submit code. Treat all
  agent-authored code as untrusted. Run builds outside the dashboard process with
  resource limits, no production credentials or Docker socket, constrained
  dependencies and network access, and independent artifact validation.
- Start with one Portals VM running Docker. Share the host, scheduler and
  reverse proxy, not the process that executes program code. Before admitting
  generated backend code, validate a hardened runtime boundary (for example
  gVisor on compatible Linux, or dedicated microVMs). Use separate identities,
  filesystem and network policy per program or preview instance. Never hand
  workspace, database, provider or GitHub credentials to generated code;
  broker access through scoped Portals capabilities.
- Deploy the same OCI digest to preview and production. A dashboard preview
  requires a signed-in creator and a credit cap; it uses real providers,
  not simulated content, but isolated data and no production writes. Reserve
  the budget before start; enforce admission and debit before provider calls or
  renewing runtime leases. Shut down on idle, cap, expiry or cancellation.
  Serve the preview from a separate origin with a short-lived program/version
  grant; do not forward account cookies to the app.
- Keep orchestration behind artifact, runtime, routing and metering interfaces.
  Use Pulumi for deployment configuration; the initial Docker/VM target and a
  later AWS target should consume the same OCI and object references, not require
  a new artifact format.

## Publish and roll back

- Publish is free and promotes the exact bundle digest reviewed in preview.
  Stage and health-check the deployment first, then update the existing Channels
  registration for the verified program and creator channel. Return its
  canonical `/<program-slug>` room URL, even when it is off air. Go Live is
  separate from publication.
- GitHub, compute and the Channels database cannot share a transaction. Use an
  idempotent release operation with persisted steps and recovery. Keep the
  previous version serving until promotion succeeds; record the verified actor,
  target, digest, outcome and timestamp. Roll back by routing to a prior
  verified digest; keep both releases in the history.
- The existing Channels JavaScript mount contract runs in the host context.
  Do not load generated application JavaScript through that path until isolation
  is enforced. Add a separate-origin room adapter with a narrow messaging bridge.
- Link to Channels admin first, once it can exchange a verified account identity
  for channel-scoped access. Existing schedule and session APIs use admin bearer
  tokens, not account sessions. Never put an admin token in a URL or embed it in
  Studio. Test that the new program appears in the catalog before any schedule
  exists, and that creators can add schedules only for their own channels.
- Validate with the live-story template and a reviewed Bears build. Exercise
  real provider preview in staging with explicit caps; verify exhaustion,
  cancellation, concurrent publish, ownership, failure recovery and rollback.
