import { AppShell } from "../components/app-shell"
import { requirePageSession } from "../lib/server-session"
import { DashboardContent } from "./dashboard-content"

export default async function DashboardPage() {
  await requirePageSession("/dashboard")

  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  )
}
