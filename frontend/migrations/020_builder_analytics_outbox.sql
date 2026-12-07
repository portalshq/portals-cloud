CREATE TABLE IF NOT EXISTS builder_analytics_outbox (
  event_id uuid PRIMARY KEY REFERENCES builder_events(id),
  actor_user_id text NOT NULL,
  claim_id uuid,
  available_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0,
  finished_at timestamptz,
  outcome text CHECK (outcome IN ('delivered', 'suppressed', 'dead'))
);

CREATE INDEX IF NOT EXISTS builder_analytics_outbox_due_idx
  ON builder_analytics_outbox (available_at) WHERE finished_at IS NULL;
