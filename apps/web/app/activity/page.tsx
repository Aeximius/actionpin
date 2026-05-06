import { AppShell } from "../components/app-shell"
import { DataTable, PageHeader, TableRow } from "../components/ui-blocks"
import { activity } from "../lib/demo-data"

const columns = ["150px", "1fr", "180px"]

export default function ActivityPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Activity log"
        title="Security workflow timeline"
        description="Webhook intake, scans, findings, policy changes, remediation PRs, billing events, and digest sends are logged here."
      />
      <section className="mt-5">
        <DataTable columns={columns}>
          {activity.map((entry) => (
            <TableRow key={entry.id} columns={columns}>
              <span className="font-medium">{entry.eventType}</span>
              <span>{entry.message}</span>
              <span className="text-[#66705f]">{entry.repositoryName}</span>
            </TableRow>
          ))}
        </DataTable>
      </section>
    </AppShell>
  )
}
