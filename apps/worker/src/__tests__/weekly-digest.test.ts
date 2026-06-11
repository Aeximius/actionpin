import { describe, expect, it } from "vitest"

import { buildWeeklyDigestEmail } from "../processors.js"

describe("weekly digest email", () => {
  it("builds a deliverable email without leaking raw HTML from findings", async () => {
    const email = await buildWeeklyDigestEmail({
      aiDigestMarkdown: "Review the high severity finding first.",
      organizationContext: {
        organizationId: "org_123",
        organizationName: "Acme <Engineering>",
        recipients: ["owner@example.com"],
        newFindingsCount: 2,
        resolvedFindingsCount: 1,
        openFixPrCount: 1,
        topFindings: [
          {
            title: "Pin action <script>alert(1)</script>",
            ruleKey: "unpinned-third-party-action",
            severity: "high",
            repository: "acme/app",
            filePath: ".github/workflows/release.yml",
            summary: "release.yml uses a mutable tag.",
            autofixSupported: true,
          },
        ],
      },
    })

    expect(email).toMatchObject({
      organizationId: "org_123",
      recipients: ["owner@example.com"],
      subject: "ActionPin weekly digest for Acme <Engineering>",
    })
    expect(email.text).toContain("New open findings: 2")
    expect(email.text).toContain("Resolved findings: 1")
    expect(email.text).toContain("Open fix PRs: 1")
    expect(email.html).toContain("Weekly security digest")
    expect(email.html).toContain("Acme &lt;Engineering&gt;")
    expect(email.html).toContain(
      "Pin action &lt;script&gt;alert(1)&lt;/script&gt;"
    )
    expect(email.html).not.toContain("<script>alert(1)</script>")
  })
})
