import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { requireWorkspaceSession } from "../lib/server-session"
import { ActivityTable } from "./activity-table"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Activity",
  description:
    "Review scans, remediation events, policy changes, and workflow security activity in action pin.",
})

export default async function ActivityPage() {
  await requireWorkspaceSession("/activity")

  return (
    <AppShell>
      <PageHeader
        title="Security workflow timeline"
        description="Webhook intake, scans, findings, policy changes, remediation PRs, billing events, and digest sends are logged here."
      />
      <section className="mt-5">
        <ActivityTable />
      </section>
    </AppShell>
  )
}
