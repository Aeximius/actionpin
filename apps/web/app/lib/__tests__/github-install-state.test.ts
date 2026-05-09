import { describe, expect, it } from "vitest"

import {
  decodeGitHubInstallState,
  encodeGitHubInstallState,
} from "../github-install-state"

describe("github install state", () => {
  it("round-trips the return origin and user id", () => {
    const state = {
      returnOrigin: "http://localhost:3000",
      userId: "auth-user-1",
    }

    expect(decodeGitHubInstallState(encodeGitHubInstallState(state))).toEqual(
      state
    )
  })

  it("supports install state before an app account exists", () => {
    const state = {
      returnOrigin: "http://localhost:3000",
    }

    expect(decodeGitHubInstallState(encodeGitHubInstallState(state))).toEqual(
      state
    )
  })

  it("returns null for invalid state", () => {
    expect(decodeGitHubInstallState("not-json")).toBeNull()
    expect(decodeGitHubInstallState(null)).toBeNull()
  })
})
