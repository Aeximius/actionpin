import { AppShell } from "../components/app-shell"
import { requireWorkspaceSession } from "../lib/server-session"
import { DashboardContent } from "./dashboard-content"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Workspace Overview",
  description:
    "Review repository posture, workflow findings, remediation activity, and GitHub Actions security trends in action pin.",
})

export default async function DashboardPage() {
  await requireWorkspaceSession("/dashboard")

  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  )
}
