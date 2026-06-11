ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cancel_at timestamptz;

CREATE TABLE IF NOT EXISTS billing_email_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  stripe_subscription_id text NOT NULL,
  event_type text NOT NULL,
  sent_to text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  error_message text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS billing_email_events_subscription_type_idx
  ON billing_email_events (stripe_subscription_id, event_type);

CREATE INDEX IF NOT EXISTS billing_email_events_organization_idx
  ON billing_email_events (organization_id);
