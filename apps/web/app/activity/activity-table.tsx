"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { useActivityQuery } from "@/lib/api-client"
import type { ActivityLogEntry } from "@workspace/types"

import { DataTable } from "../components/data-table"

const columns: ColumnDef<ActivityLogEntry>[] = [
  {
    accessorKey: "eventType",
    header: "Event",
    cell: ({ row }) => (
      <span className="font-medium">{row.original.eventType}</span>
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
]

export function ActivityTable() {
  const { data, isPending, isError } = useActivityQuery()

  if (isPending) {
    return <TableState message="Loading activity..." />
  }

  if (isError) {
    return <TableState message="Could not load activity." />
  }

  return (
    <DataTable
      columns={columns}
      data={data.activity}
      emptyMessage="No activity found."
    />
  )
}

function TableState({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-border bg-card p-6 text-sm text-muted-foreground">
      {message}
    </div>
  )
}
