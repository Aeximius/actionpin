import { GitPullRequestArrow } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { DataTable, PageHeader, SeverityBadge, TableRow } from "../components/ui-blocks"
import { findings } from "../lib/demo-data"

const columns = ["1.2fr", "120px", "1fr", "150px"]

export default function FindingsPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Findings"
        title="Workflow security findings"
        description="Each finding includes a rule explanation, exact workflow path, recommended action, and auto-fix eligibility."
      />
      <section className="mt-5">
        <DataTable columns={columns}>
          {findings.map((finding) => (
            <TableRow key={finding.fingerprint} href={`/findings/${finding.fingerprint}`} columns={columns}>
              <span className="font-medium">{finding.title}</span>
              <SeverityBadge severity={finding.severity} />
              <span className="text-[#66705f]">{finding.filePath}</span>
              <span>{finding.autofixSupported ? "Auto-fix ready" : "Manual review"}</span>
            </TableRow>
          ))}
        </DataTable>
      </section>
      <Button className="mt-5 bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">
        <GitPullRequestArrow className="size-4" />
        Create grouped fix PR
      </Button>
    </AppShell>
  )
}
