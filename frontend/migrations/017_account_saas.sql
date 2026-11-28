-- Account SaaS: projects (linked Lore repositories), gateway identity
-- connections, repository access grants, account API-key metadata, and user
-- preferences. These extend the existing application identity model
-- (application_users, customer_accounts, customer_memberships); nothing here
-- creates a second users/tenants schema. Rows are retired with timestamps or
-- state columns and are never deleted.

-- A project is a Lore repository linked to a customer account. The Lore
-- repository id (32 lowercase hex characters) is the viewer's key; a
-- repository belongs to at most one live project across all accounts.
CREATE TABLE IF NOT EXISTS projects (
  id text PRIMARY KEY,
  customer_account_id text NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  lore_repository_id text NOT NULL CHECK (lore_repository_id ~ '^[0-9a-f]{32}$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  linked_by_user_id text NOT NULL REFERENCES application_users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  unlinked_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS projects_live_repository_unique_idx
  ON projects(lore_repository_id) WHERE unlinked_at IS NULL;
CREATE INDEX IF NOT EXISTS projects_account_live_idx
  ON projects(customer_account_id, created_at DESC) WHERE unlinked_at IS NULL;

-- A user's connection to the auth gateway (Lore identity). The renewable
-- refresh credential is stored encrypted and is cleared (not deleted) on
-- disconnect. subject_id is the gateway principal id used for repository
-- relationships.
CREATE TABLE IF NOT EXISTS gateway_credentials (
  user_id text PRIMARY KEY REFERENCES application_users(id) ON DELETE CASCADE,
  subject_id text NOT NULL,
  refresh_ciphertext text,
  connected_at timestamptz NOT NULL DEFAULT now(),
  disconnected_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS gateway_credentials_subject_unique_idx
  ON gateway_credentials(subject_id);

-- In-flight browser sign-ins to the gateway. client_state binds the session
-- to the requesting user; it is required again to redeem the session.
CREATE TABLE IF NOT EXISTS gateway_connect_sessions (
  client_state text PRIMARY KEY,
  user_id text NOT NULL REFERENCES application_users(id) ON DELETE CASCADE,
  session_code text NOT NULL,
  next_path text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gateway_connect_sessions_user_idx
  ON gateway_connect_sessions(user_id, expires_at);

-- Ledger of repository relationships this application granted at the gateway.
-- Reconciliation diffs desired access (active members x live projects) against
-- 'granted' rows, so a failed gateway call is simply retried on the next run.
CREATE TABLE IF NOT EXISTS repo_access_grants (
  customer_account_id text NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  repository_id text NOT NULL CHECK (repository_id ~ '^[0-9a-f]{32}$'),
  subject_type text NOT NULL CHECK (subject_type IN ('user', 'service_account')),
  subject_id text NOT NULL,
  state text NOT NULL DEFAULT 'granted' CHECK (state IN ('granted', 'revoked')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_account_id, repository_id, subject_type, subject_id)
);

-- One customer-facing service account per account (for CI / px --api-key).
CREATE TABLE IF NOT EXISTS account_service_principals (
  customer_account_id text PRIMARY KEY REFERENCES customer_accounts(id) ON DELETE CASCADE,
  service_account_id text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Metadata for keys issued by the gateway. The gateway returns the secret
-- exactly once; only a display prefix and the key id are retained here.
CREATE TABLE IF NOT EXISTS account_api_keys (
  key_id text PRIMARY KEY,
  customer_account_id text NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (length(label) BETWEEN 1 AND 80),
  key_prefix text NOT NULL,
  created_by_user_id text NOT NULL REFERENCES application_users(id) ON DELETE RESTRICT,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS account_api_keys_account_idx
  ON account_api_keys(customer_account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id text PRIMARY KEY REFERENCES application_users(id) ON DELETE CASCADE,
  notify_product_email boolean NOT NULL DEFAULT true,
  notify_security_email boolean NOT NULL DEFAULT true,
  analytics_consent boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
