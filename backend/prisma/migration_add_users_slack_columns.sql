-- Add Slack integration columns to users
ALTER TABLE IF EXISTS users
  ADD COLUMN IF NOT EXISTS slack_user_id TEXT,
  ADD COLUMN IF NOT EXISTS slack_notify BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_users_slack_user_id ON users(slack_user_id);
