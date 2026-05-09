import { afterEach, describe, expect, it, vi } from "vitest"

import { app } from "../app.js"

describe("production API authorization", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("blocks production queue endpoints without the internal token", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("ACTIONPIN_INTERNAL_API_TOKEN", "secret-token")

    const response = await app.request("/api/pr/changed-paths", {
      method: "POST",
      body: JSON.stringify({ paths: [".github/workflows/ci.yml"] }),
      headers: { "content-type": "application/json" },
    })

    expect(response.status).toBe(401)
  })

  it("allows production queue endpoints with the internal token", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("ACTIONPIN_INTERNAL_API_TOKEN", "secret-token")

    const response = await app.request("/api/pr/changed-paths", {
      method: "POST",
      body: JSON.stringify({
        paths: [".github/workflows/ci.yml", "README.md"],
      }),
      headers: {
        "content-type": "application/json",
        "x-actionpin-internal-token": "secret-token",
      },
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      workflowPaths: [".github/workflows/ci.yml"],
    })
  })

  it("blocks demo API endpoints unless demo mode is explicitly enabled", async () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("ACTIONPIN_ENABLE_DEMO_API", "false")

    const response = await app.request("/api/me")

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({
      error: "Demo API is not enabled",
    })
  })

  it("allows demo API endpoints only in explicit non-production demo mode", async () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("ACTIONPIN_ENABLE_DEMO_API", "true")

    const response = await app.request("/api/me")

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      user: { id: "user_demo" },
    })
  })
})
