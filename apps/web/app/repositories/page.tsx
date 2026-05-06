import { Play } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { DataTable, PageHeader, TableRow } from "../components/ui-blocks"
import { repositories } from "../lib/demo-data"

const columns = ["1.4fr", "120px", "120px", "140px", "120px"]

export default function RepositoriesPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Repositories"
        title="Connected repositories"
        description="Scan status, workflow inventory, private repo eligibility, and open findings by repository."
        action={<Button className="bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]"><Play className="size-4" /> Run scan</Button>}
      />
      <section className="mt-5">
        <DataTable columns={columns}>
          {repositories.map((repo) => (
            <TableRow key={repo.id} href={`/repositories/${repo.id}`} columns={columns}>
              <span className="font-medium">{repo.fullName}</span>
              <span>{repo.riskScore}</span>
              <span>{repo.workflowCount} workflows</span>
              <span className="text-[#66705f]">{repo.scanStatus}</span>
              <span>{repo.openFindings} findings</span>
            </TableRow>
          ))}
        </DataTable>
      </section>
    </AppShell>
  )
}
