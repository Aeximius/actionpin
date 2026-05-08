import { revalidatePath } from "next/cache"
import { Play } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { queueManualOrganizationScan } from "../lib/data-access"
import { requireWorkspaceSession } from "../lib/server-session"
import { RepositoriesTable } from "./repositories-table"

export default async function RepositoriesPage() {
  await requireWorkspaceSession("/repositories")

  async function runScanAction() {
    "use server"

    const session = await requireWorkspaceSession("/repositories")
    await queueManualOrganizationScan({
      userEmail: session.user.email,
    })
    revalidatePath("/repositories")
  }

  return (
    <AppShell>
      <PageHeader
        title="Connected repositories"
        description="Scan status, workflow inventory, private repo eligibility, and open findings by repository."
        action={
          <form action={runScanAction}>
            <Button
              type="submit"
              className="bg-primary text-primary-foreground hover:bg-primary/80"
            >
              <Play className="size-4" /> Run scan
            </Button>
          </form>
        }
      />
      <section className="mt-5">
        <RepositoriesTable />
      </section>
    </AppShell>
  )
}
