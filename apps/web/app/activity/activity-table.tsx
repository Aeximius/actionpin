"use client"

import { useActivityQuery } from "@/lib/api-client"

import { DataTable, TableRow } from "../components/ui-blocks"

const columns = ["Event", "Message", "Repository"]

export function ActivityTable() {
  const { data, isPending, isError } = useActivityQuery()

  if (isPending) {
    return <TableState message="Loading activity..." />
  }

  if (isError) {
    return <TableState message="Could not load activity." />
  }

  return (
    <DataTable columns={columns}>
      {data.activity.map((entry) => (
        <TableRow key={entry.id}>
          <span className="font-medium">{entry.eventType}</span>
          <span>{entry.message}</span>
          <span className="text-[#66705f]">{entry.repositoryName}</span>
        </TableRow>
      ))}
    </DataTable>
  )
}

function TableState({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-6 text-sm text-[#66705f]">
      {message}
    </div>
  )
}
