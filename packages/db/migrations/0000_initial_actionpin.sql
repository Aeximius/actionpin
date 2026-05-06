CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE membership_role AS ENUM ('owner', 'admin', 'viewer');
CREATE TYPE installation_status AS ENUM ('active', 'deleted', 'suspended');
CREATE TYPE plan AS ENUM ('free', 'starter', 'team');
CREATE TYPE billing_status AS ENUM ('none', 'trialing', 'active', 'past_due', 'canceled', 'inactive');
CREATE TYPE scan_trigger AS ENUM ('installation', 'manual', 'push', 'pull_request', 'scheduled');
CREATE TYPE scan_status AS ENUM ('queued', 'running', 'succeeded', 'failed');
CREATE TYPE severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE finding_status AS ENUM ('open', 'fixed', 'muted', 'obsolete');
CREATE TYPE fix_pull_request_status AS ENUM ('open', 'merged', 'closed', 'failed');

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  github_user_id bigint NOT NULL UNIQUE,
  email text NOT NULL,
  name text NOT NULL,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  github_account_id bigint NOT NULL,
  github_login text NOT NULL,
  display_name text NOT NULL,
  plan plan NOT NULL DEFAULT 'free',
  billing_status billing_status NOT NULL DEFAULT 'none',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX organizations_github_account_id_idx ON organizations (github_account_id);

CREATE TABLE organization_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  user_id uuid NOT NULL REFERENCES users(id),
  role membership_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE installations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  github_installation_id bigint NOT NULL,
  github_account_type text NOT NULL,
  status installation_status NOT NULL DEFAULT 'active',
  installed_at timestamptz NOT NULL,
  suspended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX installations_github_installation_id_idx ON installations (github_installation_id);

CREATE TABLE repositories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  installation_id uuid NOT NULL REFERENCES installations(id),
  github_repo_id bigint NOT NULL,
  owner_login text NOT NULL,
  name text NOT NULL,
  full_name text NOT NULL,
  default_branch text NOT NULL,
  is_private boolean NOT NULL DEFAULT false,
  is_archived boolean NOT NULL DEFAULT false,
  is_disabled boolean NOT NULL DEFAULT false,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX repositories_github_repo_id_idx ON repositories (github_repo_id);

CREATE TABLE workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid NOT NULL REFERENCES repositories(id),
  path text NOT NULL,
  latest_blob_sha text,
  latest_commit_sha text,
  last_scanned_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX workflows_repository_id_path_idx ON workflows (repository_id, path);

CREATE TABLE scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid NOT NULL REFERENCES repositories(id),
  trigger_type scan_trigger NOT NULL,
  status scan_status NOT NULL DEFAULT 'queued',
  github_event_id text,
  head_sha text,
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX scans_repository_id_created_at_idx ON scans (repository_id, created_at);

CREATE TABLE findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid NOT NULL REFERENCES repositories(id),
  workflow_id uuid REFERENCES workflows(id),
  scan_id uuid REFERENCES scans(id),
  rule_key text NOT NULL,
  severity severity NOT NULL,
  status finding_status NOT NULL DEFAULT 'open',
  fingerprint text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  details_markdown text NOT NULL,
  file_path text NOT NULL,
  line_start integer,
  line_end integer,
  autofix_supported boolean NOT NULL DEFAULT false,
  autofix_state text,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX findings_repository_id_fingerprint_idx ON findings (repository_id, fingerprint);
CREATE INDEX findings_repository_id_status_severity_idx ON findings (repository_id, status, severity);

CREATE TABLE fix_pull_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid NOT NULL REFERENCES repositories(id),
  github_pr_number integer NOT NULL,
  github_pr_url text NOT NULL,
  branch_name text NOT NULL,
  status fix_pull_request_status NOT NULL DEFAULT 'open',
  created_by_user_id uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE fix_pull_request_findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fix_pull_request_id uuid NOT NULL REFERENCES fix_pull_requests(id),
  finding_id uuid NOT NULL REFERENCES findings(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE org_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  policy_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE repo_policy_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid NOT NULL REFERENCES repositories(id),
  override_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  repository_id uuid REFERENCES repositories(id),
  actor_type text NOT NULL,
  actor_id text NOT NULL,
  event_type text NOT NULL,
  metadata_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_logs_organization_id_created_at_idx ON activity_logs (organization_id, created_at);

CREATE TABLE subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  stripe_customer_id text NOT NULL,
  stripe_subscription_id text NOT NULL,
  plan plan NOT NULL,
  status billing_status NOT NULL,
  current_period_end timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
