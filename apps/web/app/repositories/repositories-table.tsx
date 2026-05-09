"use client"

import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"

import { useRepositoriesQuery } from "@/lib/api-client"
import type { RepositorySummary } from "@workspace/types"

import { DataTable } from "../components/data-table"
import { DataTableSkeleton } from "../components/loading-skeletons"

const columns: ColumnDef<RepositorySummary>[] = [
  {
    accessorKey: "fullName",
    header: "Repository",
    cell: ({ row }) => (
      <Link
        href={`/repositories/${row.original.id}`}
        prefetch={false}
        className="block font-medium text-inherit"
      >
        {row.original.fullName}
      </Link>
    ),
  },
  {
    accessorKey: "riskScore",
    header: "Risk",
  },
  {
    accessorKey: "workflowCount",
    header: "Workflows",
    cell: ({ row }) => `${row.original.workflowCount} workflows`,
  },
  {
    accessorKey: "scanStatus",
    header: "Status",
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.scanStatus}</span>
    ),
  },
  {
    accessorKey: "openFindings",
    header: "Findings",
    cell: ({ row }) => `${row.original.openFindings} findings`,
  },
]

export function RepositoriesTable() {
  const { data, isPending, isError } = useRepositoriesQuery()

  if (isPending) {
    return <DataTableSkeleton columns={5} rows={6} />
  }

  if (isError) {
    return <ErrorState message="Could not load repositories." />
  }

  return (
    <DataTable
      columns={columns}
      data={data.repositories}
      emptyMessage="No repositories found."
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
