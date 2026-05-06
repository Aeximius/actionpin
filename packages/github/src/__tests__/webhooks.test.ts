import { describe, expect, it } from "vitest"

import { createWebhookSignature, verifyWebhookSignature } from "../index.js"

describe("GitHub webhook signatures", () => {
  it("accepts a valid sha256 signature and rejects an invalid one", async () => {
    const secret = "webhook-secret"
    const payload = JSON.stringify({ action: "created", installation: { id: 1 } })
    const signature = await createWebhookSignature({ payload, secret })

    await expect(
      verifyWebhookSignature({ payload, secret, signature })
    ).resolves.toBe(true)
    await expect(
      verifyWebhookSignature({
        payload,
        secret,
        signature: "sha256=0000000000000000000000000000000000000000",
      })
    ).resolves.toBe(false)
  })
})
