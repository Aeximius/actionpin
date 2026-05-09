"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { useActivityQuery } from "@/lib/api-client"
import type { ActivityLogEntry } from "@workspace/types"

import { DataTable } from "../components/data-table"
import { DataTableSkeleton } from "../components/loading-skeletons"

function formatCompletedAt(value: string) {
  const completedAt = new Date(value)

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(completedAt)
}

const columns: ColumnDef<ActivityLogEntry>[] = [
  {
    accessorKey: "eventLabel",
    header: "Event",
    cell: ({ row }) => (
      <span className="font-medium">{row.original.eventLabel}</span>
    ),
  },
  {
    accessorKey: "message",
    header: "Message",
  },
  {
    accessorKey: "repositoryName",
    header: "Repository",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.original.repositoryName ?? "Organization"}
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Completed",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {formatCompletedAt(row.original.createdAt)}
      </span>
    ),
  },
]

export function ActivityTable() {
  const { data, isPending, isError } = useActivityQuery()

  if (isPending) {
    return <DataTableSkeleton columns={4} rows={8} />
  }

  if (isError) {
    return <ErrorState message="Could not load activity." />
  }

  return (
    <DataTable
      columns={columns}
      data={data.activity}
      emptyMessage="No activity found."
      pagination={{
        initialPageSize: 10,
        pageSizeOptions: [10, 25, 50],
      }}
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
