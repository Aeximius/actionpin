import { GitPullRequestArrow } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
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

  return (
    <AppShell>
      <PageHeader
        title="Workflow security findings"
        description="Each finding includes a rule explanation, exact workflow path, recommended action, and auto-fix eligibility."
      />
      <section className="mt-5">
        <FindingsTable />
      </section>
      <Button className="mt-5 bg-primary text-primary-foreground hover:bg-primary/80">
        <GitPullRequestArrow className="size-4" />
        Create grouped fix PR
      </Button>
    </AppShell>
  )
}
