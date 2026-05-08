export type PersistedFindingStatus = "open" | "fixed" | "muted" | "obsolete"

export function nextSeenFindingStatus(
  existingStatus: PersistedFindingStatus | undefined
) {
  return existingStatus === "muted" ? "muted" : "open"
}

export function findObsoleteOpenFingerprints({
  previousOpenFingerprints,
  currentFingerprints,
}: {
  previousOpenFingerprints: string[]
  currentFingerprints: string[]
}) {
  const currentFingerprintSet = new Set(currentFingerprints)

  return previousOpenFingerprints.filter(
    (fingerprint) => !currentFingerprintSet.has(fingerprint)
  )
}
