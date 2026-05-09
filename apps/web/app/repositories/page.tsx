import { revalidatePath } from "next/cache"
import { Play } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { queueManualOrganizationScan } from "../lib/data-access"
import { requireWorkspaceSession } from "../lib/server-session"
import { RepositoriesTable } from "./repositories-table"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Repositories",
  description:
    "Review connected repositories, workflow inventory, scan status, and GitHub Actions security coverage in action pin.",
})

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
        description="Review scan status, workflow inventory, private repository eligibility, and open GitHub Actions findings by repository."
        action={
          <form action={runScanAction}>
            <Button
              type="submit"
              size="app"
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
