import { Play } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { requirePageSession } from "../lib/server-session"
import { RepositoriesTable } from "./repositories-table"

export default async function RepositoriesPage() {
  await requirePageSession("/repositories")

  return (
    <AppShell>
      <PageHeader
        eyebrow="Repositories"
        title="Connected repositories"
        description="Scan status, workflow inventory, private repo eligibility, and open findings by repository."
        action={<Button className="bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]"><Play className="size-4" /> Run scan</Button>}
      />
      <section className="mt-5">
        <RepositoriesTable />
      </section>
    </AppShell>
  )
}
