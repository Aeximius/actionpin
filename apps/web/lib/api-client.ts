import { useQuery } from "@tanstack/react-query"
import type {
  ActivityLogEntry,
  BillingPlan,
  BillingStatus,
  DashboardOrgSummary,
  RepositorySummary,
  WorkflowFinding,
} from "@workspace/types"

type DashboardResponse = {
  orgSummary: DashboardOrgSummary
  findings: WorkflowFinding[]
  activity: ActivityLogEntry[]
}

type RepositoriesResponse = {
  repositories: RepositorySummary[]
}

type FindingsResponse = {
  findings: WorkflowFinding[]
}

type ActivityResponse = {
  activity: ActivityLogEntry[]
}

type ShellResponse = {
  user: {
    name: string
    email: string
    avatarUrl: string | null
  }
  organization: {
    displayName: string
    plan: BillingPlan
    billingStatus: BillingStatus
  }
  hasActiveInstallation: boolean
}

class UnauthorizedError extends Error {
  constructor() {
    super("Unauthorized")
    this.name = "UnauthorizedError"
  }
}

async function fetchJson<TResponse>(path: string): Promise<TResponse> {
  const response = await fetch(path, {
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  })

  if (response.status === 401) {
    throw new UnauthorizedError()
  }

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }

  return response.json() as Promise<TResponse>
}

export async function postJson<TResponse>(path: string): Promise<TResponse> {
  const response = await fetch(path, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  })

  if (response.status === 401) {
    throw new UnauthorizedError()
  }

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }

  return response.json() as Promise<TResponse>
}

export function useShellQuery() {
  return useQuery({
    queryKey: ["shell"],
    queryFn: () => fetchJson<ShellResponse>("/api/shell"),
    retry: (failureCount, error) =>
      !(error instanceof UnauthorizedError) && failureCount < 1,
  })
}

export function useDashboardQuery() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: () => fetchJson<DashboardResponse>("/api/dashboard"),
    retry: (failureCount, error) =>
      !(error instanceof UnauthorizedError) && failureCount < 1,
  })
}

export function useRepositoriesQuery() {
  return useQuery({
    queryKey: ["repositories"],
    queryFn: () => fetchJson<RepositoriesResponse>("/api/repositories"),
    retry: (failureCount, error) =>
      !(error instanceof UnauthorizedError) && failureCount < 1,
  })
}

export function useFindingsQuery() {
  return useQuery({
    queryKey: ["findings"],
    queryFn: () => fetchJson<FindingsResponse>("/api/findings"),
    retry: (failureCount, error) =>
      !(error instanceof UnauthorizedError) && failureCount < 1,
  })
}

export function useActivityQuery() {
  return useQuery({
    queryKey: ["activity"],
    queryFn: () => fetchJson<ActivityResponse>("/api/activity"),
    retry: (failureCount, error) =>
      !(error instanceof UnauthorizedError) && failureCount < 1,
  })
}
