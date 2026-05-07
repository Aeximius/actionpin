import { notFound } from "next/navigation"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { getPolicyPageData } from "../lib/data-access"
import { requireWorkspaceSession } from "../lib/server-session"
import { AiSettingsPanel } from "./ai-settings-panel"
import { PoliciesTable } from "./policies-table"

export default async function PoliciesPage() {
  const session = await requireWorkspaceSession("/policies")
  const data = await getPolicyPageData(session.user.email)

  if (!data) {
    notFound()
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Policy settings"
        title="Org policy defaults"
        description="All MVP rules are enabled by default, with repo overrides available for rollout, muting, severity, and blocking mode."
      />
      <section className="mt-5">
        <AiSettingsPanel
          aiSettings={data.aiSettings}
          policyRecommendation={data.policyRecommendation}
        />
      </section>
      <section className="mt-5">
        <PoliciesTable policy={data.policy} />
      </section>
    </AppShell>
  )
}
