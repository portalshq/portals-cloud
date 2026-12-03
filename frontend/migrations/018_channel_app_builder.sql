CREATE TABLE builder_workspaces (
  owner_key text PRIMARY KEY,
  credits integer NOT NULL CHECK (credits >= 0),
  claimed_at timestamptz,
  active_run uuid,
  run_expires_at timestamptz,
  CHECK ((active_run IS NULL) = (run_expires_at IS NULL))
);

CREATE TABLE builder_credit_ledger (
  id text PRIMARY KEY,
  owner_key text NOT NULL REFERENCES builder_workspaces(owner_key),
  delta integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE builder_usage_days (
  day date PRIMARY KEY,
  builds integer NOT NULL CHECK (builds >= 0)
);

CREATE TABLE builder_programs (
  id uuid PRIMARY KEY,
  owner_key text NOT NULL REFERENCES builder_workspaces(owner_key),
  version integer NOT NULL,
  document jsonb NOT NULL,
  published_document jsonb,
  published_version integer,
  CHECK ((published_document IS NULL) = (published_version IS NULL)),
  archived_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX builder_programs_owner_idx ON builder_programs(owner_key, updated_at DESC);

CREATE TABLE builder_program_versions (
  program_id uuid NOT NULL REFERENCES builder_programs(id),
  version integer NOT NULL,
  document jsonb NOT NULL,
  PRIMARY KEY (program_id, version)
);

CREATE TABLE builder_assets (
  id uuid PRIMARY KEY,
  owner_key text NOT NULL REFERENCES builder_workspaces(owner_key),
  mime text NOT NULL,
  bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 20971520),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX builder_assets_owner_idx ON builder_assets(owner_key, created_at DESC);

CREATE TABLE builder_events (
  id uuid PRIMARY KEY,
  event text NOT NULL,
  owner_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
