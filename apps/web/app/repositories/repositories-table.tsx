"use client"

import { useRepositoriesQuery } from "@/lib/api-client"

import { DataTable, TableRow } from "../components/ui-blocks"

const columns = ["Repository", "Risk", "Workflows", "Status", "Findings"]

export function RepositoriesTable() {
  const { data, isPending, isError } = useRepositoriesQuery()

  if (isPending) {
    return <TableState message="Loading repositories..." />
  }

  if (isError) {
    return <TableState message="Could not load repositories." />
  }

  return (
    <DataTable columns={columns}>
      {data.repositories.map((repo) => (
        <TableRow key={repo.id} href={`/repositories/${repo.id}`}>
          <span className="font-medium">{repo.fullName}</span>
          <span>{repo.riskScore}</span>
          <span>{repo.workflowCount} workflows</span>
          <span className="text-[#66705f]">{repo.scanStatus}</span>
          <span>{repo.openFindings} findings</span>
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
