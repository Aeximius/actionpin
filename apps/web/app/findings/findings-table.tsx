"use client"

import { useFindingsQuery } from "@/lib/api-client"

import { DataTable, SeverityBadge, TableRow } from "../components/ui-blocks"

const columns = ["Finding", "Severity", "Workflow", "Remediation"]

export function FindingsTable() {
  const { data, isPending, isError } = useFindingsQuery()

  if (isPending) {
    return <TableState message="Loading findings..." />
  }

  if (isError) {
    return <TableState message="Could not load findings." />
  }

  return (
    <DataTable columns={columns}>
      {data.findings.map((finding) => (
        <TableRow key={finding.fingerprint} href={`/findings/${finding.fingerprint}`}>
          <span className="font-medium">{finding.title}</span>
          <SeverityBadge severity={finding.severity} />
          <span className="text-[#66705f]">{finding.filePath}</span>
          <span>{finding.autofixSupported ? "Auto-fix ready" : "Manual review"}</span>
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
