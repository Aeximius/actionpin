import { notFound } from "next/navigation"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { getPolicyPageData } from "../lib/data-access"
import { requireWorkspaceSession } from "../lib/server-session"
import { AiSettingsPanel } from "./ai-settings-panel"
import { PoliciesTable } from "./policies-table"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Policies",
  description:
    "Tune GitHub Actions security rules, review policy recommendations, and control enforcement in action pin.",
})

export default async function PoliciesPage() {
  const session = await requireWorkspaceSession("/policies")
  const data = await getPolicyPageData(session.user.email)

  if (!data) {
    notFound()
  }

  return (
    <AppShell>
      <PageHeader
        title="Org rule configuration"
        description="Set default workflow hardening rules for future scans and enforcement. Detected repository issues live on the Findings page."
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
