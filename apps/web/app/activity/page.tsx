import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { requireWorkspaceSession } from "../lib/server-session"
import { ActivityTable } from "./activity-table"

export default async function ActivityPage() {
  await requireWorkspaceSession("/activity")

  return (
    <AppShell>
      <PageHeader
        eyebrow="Activity log"
        title="Security workflow timeline"
        description="Webhook intake, scans, findings, policy changes, remediation PRs, billing events, and digest sends are logged here."
      />
      <section className="mt-5">
        <ActivityTable />
      </section>
    </AppShell>
  )
}
