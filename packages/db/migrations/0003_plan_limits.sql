ALTER TYPE plan ADD VALUE IF NOT EXISTS 'enterprise';
ALTER TYPE scan_status ADD VALUE IF NOT EXISTS 'skipped';

ALTER TABLE repositories
  ADD COLUMN IF NOT EXISTS scan_enabled boolean NOT NULL DEFAULT false;

ALTER TABLE repositories
  ALTER COLUMN scan_enabled SET DEFAULT false;

WITH ranked_repositories AS (
  SELECT
    repositories.id,
    organizations.plan,
    organizations.billing_status,
    repositories.is_private,
    row_number() OVER (
      PARTITION BY repositories.organization_id, repositories.is_private
      ORDER BY repositories.full_name
    ) AS repository_rank
  FROM repositories
  INNER JOIN organizations ON organizations.id = repositories.organization_id
  WHERE repositories.is_archived = false
    AND repositories.is_disabled = false
)
UPDATE repositories
SET scan_enabled = CASE
  WHEN ranked_repositories.is_private = true THEN
    CASE
      WHEN ranked_repositories.plan = 'enterprise'
        AND ranked_repositories.billing_status IN ('active', 'trialing') THEN true
      WHEN ranked_repositories.plan = 'team'
        AND ranked_repositories.billing_status IN ('active', 'trialing')
        AND ranked_repositories.repository_rank <= 10 THEN true
      WHEN ranked_repositories.plan = 'starter'
        AND ranked_repositories.billing_status IN ('active', 'trialing')
        AND ranked_repositories.repository_rank <= 3 THEN true
      ELSE false
    END
  ELSE
    CASE
      WHEN ranked_repositories.plan = 'free'
        OR ranked_repositories.billing_status NOT IN ('active', 'trialing')
        THEN ranked_repositories.repository_rank <= 1
      ELSE true
    END
  END
FROM ranked_repositories
WHERE repositories.id = ranked_repositories.id;

CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_stripe_subscription_id_idx
  ON subscriptions (stripe_subscription_id);
