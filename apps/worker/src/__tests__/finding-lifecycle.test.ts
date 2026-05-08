import { describe, expect, it } from "vitest"

import {
  findObsoleteOpenFingerprints,
  nextSeenFindingStatus,
} from "../finding-lifecycle.js"

describe("finding lifecycle", () => {
  it("reopens fixed or obsolete findings when the same fingerprint is seen again", () => {
    expect(nextSeenFindingStatus(undefined)).toBe("open")
    expect(nextSeenFindingStatus("fixed")).toBe("open")
    expect(nextSeenFindingStatus("obsolete")).toBe("open")
  })

  it("preserves muted findings across repeated scans", () => {
    expect(nextSeenFindingStatus("muted")).toBe("muted")
  })

  it("marks only previously open findings missing from the current scan obsolete", () => {
    expect(
      findObsoleteOpenFingerprints({
        previousOpenFingerprints: ["a", "b", "c"],
        currentFingerprints: ["b", "d"],
      })
    ).toEqual(["a", "c"])
  })
})
