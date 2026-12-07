CREATE TABLE IF NOT EXISTS builder_release_requests (
  program_id uuid NOT NULL,
  version integer NOT NULL,
  owner_key text NOT NULL REFERENCES builder_workspaces(owner_key),
  actor_user_id text NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  state text NOT NULL DEFAULT 'queued'
    CHECK (state IN ('queued', 'building', 'review_required', 'failed', 'published')),
  channels_slug text CHECK (channels_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(channels_slug) <= 100),
  CHECK ((state = 'published') = (channels_slug IS NOT NULL)),
  PRIMARY KEY (program_id, version),
  FOREIGN KEY (program_id, version) REFERENCES builder_program_versions(program_id, version)
);
