"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"

import { useFindingsQuery } from "@/lib/api-client"
import type { WorkflowFinding } from "@workspace/types"

import { DataTable } from "../components/data-table"
import { DataTableSkeleton } from "../components/loading-skeletons"
import { RemediationBadge, SeverityBadge } from "../components/ui-blocks"

const columns: ColumnDef<WorkflowFinding>[] = [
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
    accessorKey: "filePath",
    header: "Workflow",
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.filePath}</span>
    ),
  },
  {
    accessorKey: "autofixSupported",
    header: "Remediation",
    cell: ({ row }) => (
      <RemediationBadge
        autofixSupported={row.original.autofixSupported}
        fixMode={row.original.fixMode}
      />
    ),
  },
]

export function FindingsTable() {
  const { data, isPending, isError } = useFindingsQuery()

  if (isPending) {
    return <DataTableSkeleton columns={4} rows={6} />
  }

  if (isError) {
    return <ErrorState message="Could not load findings." />
  }

  return (
    <DataTable
      columns={columns}
      data={data.findings}
      emptyMessage="No findings found."
    />
  )
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-border bg-card p-6 text-sm text-muted-foreground">
      {message}
    </div>
  )
}
