CREATE TABLE IF NOT EXISTS default_preferences (
  notification_type TEXT NOT NULL,
  channel TEXT NOT NULL,
  enabled BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (notification_type, channel)
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT NOT NULL,
  notification_type TEXT NOT NULL,
  channel TEXT NOT NULL,
  enabled BOOLEAN NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, notification_type, channel)
);

CREATE TABLE IF NOT EXISTS user_quiet_hours (
  user_id TEXT PRIMARY KEY,
  timezone TEXT NOT NULL,
  start_local_time TEXT NOT NULL,
  end_local_time TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS global_policies (
  id BIGSERIAL PRIMARY KEY,
  notification_type TEXT,
  channel TEXT,
  region TEXT NOT NULL,
  action TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (action IN ('deny'))
);

CREATE INDEX IF NOT EXISTS idx_global_policies_region
  ON global_policies (region);

DELETE FROM global_policies duplicate
USING global_policies original
WHERE duplicate.id > original.id
  AND COALESCE(duplicate.notification_type, '<<null>>') =
      COALESCE(original.notification_type, '<<null>>')
  AND COALESCE(duplicate.channel, '<<null>>') =
      COALESCE(original.channel, '<<null>>')
  AND duplicate.region = original.region
  AND duplicate.action = original.action
  AND duplicate.reason = original.reason;

CREATE UNIQUE INDEX IF NOT EXISTS uq_global_policies_identity
  ON global_policies (
    COALESCE(notification_type, '<<null>>'),
    COALESCE(channel, '<<null>>'),
    region,
    action,
    reason
  );

INSERT INTO default_preferences (notification_type, channel, enabled)
VALUES
  ('transactional_email', 'email', TRUE),
  ('transactional_sms', 'sms', TRUE),
  ('transactional_push', 'push', TRUE),
  ('marketing_email', 'email', FALSE),
  ('marketing_sms', 'sms', FALSE),
  ('marketing_push', 'push', TRUE)
ON CONFLICT (notification_type, channel) DO UPDATE
SET enabled = EXCLUDED.enabled,
    updated_at = NOW();

INSERT INTO global_policies (notification_type, channel, region, action, reason)
VALUES
  ('marketing_sms', 'sms', 'EU', 'deny', 'blocked_by_global_policy')
ON CONFLICT DO NOTHING;
