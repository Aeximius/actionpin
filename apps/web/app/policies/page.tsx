import { defaultOrgPolicy } from "@workspace/types"

import { AppShell } from "../components/app-shell"
import { DataTable, PageHeader, SeverityBadge, TableRow } from "../components/ui-blocks"

const columns = ["1.2fr", "120px", "120px", "120px"]

export default function PoliciesPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Policy settings"
        title="Org policy defaults"
        description="All MVP rules are enabled by default, with repo overrides available for rollout, muting, severity, and blocking mode."
      />
      <section className="mt-5">
        <DataTable columns={columns}>
          {Object.entries(defaultOrgPolicy.rules).map(([ruleKey, policy]) => (
            <TableRow key={ruleKey} columns={columns}>
              <span className="font-medium">{ruleKey}</span>
              <SeverityBadge severity={policy.severity} />
              <span>{policy.mode}</span>
              <span>{policy.autofixEnabled ? "auto-fix" : "manual"}</span>
            </TableRow>
          ))}
        </DataTable>
      </section>
    </AppShell>
  )
}
