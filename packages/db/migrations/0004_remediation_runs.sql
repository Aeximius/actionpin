ALTER TYPE ai_artifact_type ADD VALUE IF NOT EXISTS 'assisted_remediation';
--> statement-breakpoint
CREATE TYPE remediation_run_status AS ENUM (
  'queued',
  'running',
  'succeeded',
  'partial',
  'failed',
  'skipped',
  'blocked'
);
--> statement-breakpoint
CREATE TYPE remediation_run_scope AS ENUM (
  'repository',
  'organization'
);
--> statement-breakpoint
CREATE TABLE remediation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  repository_id uuid REFERENCES repositories(id),
  requested_by_user_id uuid REFERENCES users(id),
  scope remediation_run_scope NOT NULL,
  status remediation_run_status NOT NULL DEFAULT 'queued',
  summary_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX remediation_runs_organization_created_at_idx
  ON remediation_runs (organization_id, created_at);
--> statement-breakpoint
CREATE INDEX remediation_runs_repository_status_idx
  ON remediation_runs (repository_id, status);
--> statement-breakpoint
CREATE TABLE remediation_run_findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  remediation_run_id uuid NOT NULL REFERENCES remediation_runs(id),
  finding_id uuid NOT NULL REFERENCES findings(id),
  result text NOT NULL DEFAULT 'queued',
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX remediation_run_findings_run_finding_idx
  ON remediation_run_findings (remediation_run_id, finding_id);
