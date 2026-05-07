CREATE TYPE ai_artifact_type AS ENUM (
  'finding_explainer',
  'remediation_plan',
  'pr_review_summary',
  'weekly_digest_summary',
  'policy_recommendation'
);

CREATE TYPE ai_artifact_status AS ENUM (
  'pending',
  'ready',
  'failed',
  'stale'
);

ALTER TABLE organizations
  ADD COLUMN ai_private_repo_opt_in boolean NOT NULL DEFAULT false;

CREATE TABLE ai_artifacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  repository_id uuid REFERENCES repositories(id),
  finding_id uuid REFERENCES findings(id),
  artifact_type ai_artifact_type NOT NULL,
  source_key text NOT NULL,
  input_hash text NOT NULL,
  status ai_artifact_status NOT NULL DEFAULT 'pending',
  title text,
  summary text,
  content_markdown text,
  structured_json jsonb NOT NULL,
  model text,
  last_error text,
  generated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ai_artifacts_type_source_key_idx
  ON ai_artifacts (artifact_type, source_key);

CREATE INDEX ai_artifacts_organization_type_idx
  ON ai_artifacts (organization_id, artifact_type);
