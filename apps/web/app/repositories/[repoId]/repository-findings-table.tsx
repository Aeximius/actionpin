"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"

import type { WorkflowFinding } from "@workspace/types"

import { DataTable } from "../../components/data-table"
import { RemediationBadge, SeverityBadge } from "../../components/ui-blocks"

const columns: ColumnDef<WorkflowFinding>[] = [
  {
    accessorKey: "ruleKey",
    header: "Rule",
    cell: ({ row }) => (
      <Link
        href={`/findings/${row.original.fingerprint}`}
        prefetch={false}
        className="block font-medium text-inherit"
      >
        {row.original.ruleKey}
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

export function RepositoryFindingsTable({
  findings,
}: {
  findings: WorkflowFinding[]
}) {
  return (
    <DataTable
      columns={columns}
      data={findings}
      emptyMessage="No open findings."
    />
  )
}
