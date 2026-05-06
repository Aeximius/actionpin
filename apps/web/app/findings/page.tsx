import { GitPullRequestArrow } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { requirePageSession } from "../lib/server-session"
import { FindingsTable } from "./findings-table"

export default async function FindingsPage() {
  await requirePageSession("/findings")

  return (
    <AppShell>
      <PageHeader
        eyebrow="Findings"
        title="Workflow security findings"
        description="Each finding includes a rule explanation, exact workflow path, recommended action, and auto-fix eligibility."
      />
      <section className="mt-5">
        <FindingsTable />
      </section>
      <Button className="mt-5 bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">
        <GitPullRequestArrow className="size-4" />
        Create grouped fix PR
      </Button>
    </AppShell>
  )
}
