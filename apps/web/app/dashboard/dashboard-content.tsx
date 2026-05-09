"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertTriangle,
  BookOpenCheck,
  GitPullRequestArrow,
  Play,
  Radar,
} from "lucide-react"
import * as React from "react"

import { postJson, useDashboardQuery } from "@/lib/api-client"
import type { WorkflowFinding } from "@workspace/types"
import { Button } from "@workspace/ui/components/button"

import { DataTable } from "../components/data-table"
import { DashboardContentSkeleton } from "../components/loading-skeletons"
import { MetricTile, PageHeader, SeverityBadge } from "../components/ui-blocks"

const findingColumns: ColumnDef<WorkflowFinding>[] = [
  {
    accessorKey: "title",
    header: "Finding",
    cell: ({ row }) => (
      <Link
        href={`/findings/${row.original.fingerprint}`}
        prefetch={false}
        className="block font-medium text-inherit"
      >
        {row.original.title}
      </Link>
    ),
  },
  {
    accessorKey: "severity",
    header: "Severity",
    cell: ({ row }) => <SeverityBadge severity={row.original.severity} />,
  },
  {
    accessorKey: "autofixSupported",
    header: "Remediation",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.original.autofixSupported ? "Auto-fix ready" : "Manual review"}
      </span>
    ),
  },
]

export function DashboardContent() {
  const { data, isPending, isError } = useDashboardQuery()
  const queryClient = useQueryClient()
  const [isScanning, setIsScanning] = React.useState(false)
  const [scanError, setScanError] = React.useState<string | null>(null)

  async function runOrganizationScan() {
    setIsScanning(true)
    setScanError(null)

    try {
      await postJson<{ queued: boolean; scanCount: number }>(
        "/api/repositories/scan"
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["repositories"] }),
        queryClient.invalidateQueries({ queryKey: ["activity"] }),
      ])
    } catch (error) {
      setScanError(
        error instanceof Error ? error.message : "Could not queue scan."
      )
    } finally {
      setIsScanning(false)
    }
  }

  if (isPending) {
    return <DashboardContentSkeleton />
  }

  if (isError) {
    return (
      <div className="rounded-md border border-border bg-card p-6 text-sm text-muted-foreground">
        Could not load dashboard data.
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={data.orgSummary.displayName}
        description="Posture summary across connected repositories, recent findings, open remediation PRs, and scan activity."
        action={
          <Button
            className="bg-primary text-primary-foreground hover:bg-primary/80"
            disabled={isScanning}
            onClick={runOrganizationScan}
            size="app"
            type="button"
          >
            <Play className="size-4" />
            {isScanning ? "Queueing..." : "Run org scan"}
          </Button>
        }
      />
      {scanError ? (
        <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {scanError}
        </div>
      ) : null}
      <section className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricTile
          label="Risk score"
          value={String(data.orgSummary.riskScore)}
          detail="Lower needs attention"
          icon={Radar}
        />
        <MetricTile
          label="Repositories"
          value={String(data.orgSummary.repoCount)}
          detail={`${data.orgSummary.privateRepoCount} private`}
          icon={BookOpenCheck}
        />
        <MetricTile
          label="New this week"
          value={String(data.orgSummary.newFindingsThisWeek)}
          detail="Across all repos"
          icon={AlertTriangle}
        />
        <MetricTile
          label="Fix PRs"
          value={String(data.orgSummary.openFixPrCount)}
          detail="Open remediation"
          icon={GitPullRequestArrow}
        />
      </section>
      <section className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <DataTable
          columns={findingColumns}
          data={data.findings}
          emptyMessage="No open findings."
        />
        <div className="rounded-md border border-border bg-card p-4">
          <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Recent activity
          </p>
          <div className="mt-3 divide-y divide-border">
            {data.activity.map((item) => (
              <div key={item.id} className="py-3 text-sm">
                <p className="font-medium">{item.message}</p>
                <p className="mt-1 text-muted-foreground">
                  {item.repositoryName}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
