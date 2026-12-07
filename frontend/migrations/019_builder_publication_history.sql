CREATE TABLE IF NOT EXISTS builder_publication_history (
  program_id uuid NOT NULL,
  version integer NOT NULL,
  owner_key text NOT NULL REFERENCES builder_workspaces(owner_key),
  actor_user_id text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (program_id, version),
  FOREIGN KEY (program_id, version) REFERENCES builder_program_versions(program_id, version)
);

CREATE INDEX IF NOT EXISTS builder_publication_history_owner_idx
  ON builder_publication_history (owner_key, published_at DESC);
