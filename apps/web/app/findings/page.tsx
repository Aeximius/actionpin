import { GitPullRequestArrow } from "lucide-react"
import { revalidatePath } from "next/cache"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { queueOrganizationSafeHardening } from "../lib/data-access"
import { requireWorkspaceSession } from "../lib/server-session"
import { FindingsTable } from "./findings-table"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Workflow Findings",
  description:
    "Review GitHub Actions workflow security findings, recommended fixes, and remediation options in action pin.",
})

export default async function FindingsPage() {
  await requireWorkspaceSession("/findings")

  async function runSafeHardeningAction() {
    "use server"

    const session = await requireWorkspaceSession("/findings")
    await queueOrganizationSafeHardening({
      userEmail: session.user.email,
    })
    revalidatePath("/findings")
  }

  return (
    <AppShell>
      <PageHeader
        title="Workflow security findings"
        description="Each finding includes a rule explanation, exact workflow path, recommended action, and auto-fix eligibility."
      />
      <div className="mt-5 flex justify-end">
        <form action={runSafeHardeningAction}>
          <Button
            type="submit"
            size="app"
            className="bg-primary text-primary-foreground hover:bg-primary/80"
          >
            <GitPullRequestArrow className="size-4" />
            Fix all safe findings
          </Button>
        </form>
      </div>
      <section className="mt-5">
        <FindingsTable />
      </section>
    </AppShell>
  )
}
