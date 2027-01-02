BEGIN;
CREATE SCHEMA IF NOT EXISTS elite_private;
REVOKE ALL ON SCHEMA elite_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS elite_private.documents (
  key text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS elite_private.members (
  pass_id text PRIMARY KEY,
  access_hash text UNIQUE,
  profile jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','declined')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS elite_private.registrations (
  event_id bigint NOT NULL,
  pass_id text NOT NULL REFERENCES elite_private.members ON DELETE CASCADE,
  registered_at timestamptz NOT NULL DEFAULT now(),
  attended_at timestamptz,
  PRIMARY KEY (event_id, pass_id)
);
REVOKE ALL ON ALL TABLES IN SCHEMA elite_private FROM PUBLIC;
COMMIT;
