import { AppShell } from "../components/app-shell"
import { requireWorkspaceSession } from "../lib/server-session"
import { DashboardContent } from "./dashboard-content"

export default async function DashboardPage() {
  await requireWorkspaceSession("/dashboard")

  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  )
}
