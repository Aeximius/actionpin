type GitHubInstallState = {
  returnOrigin: string
  userId?: string
}

function encodeBase64Url(value: string) {
  return Buffer.from(value, "utf8").toString("base64url")
}

function decodeBase64Url(value: string) {
  return Buffer.from(value, "base64url").toString("utf8")
}

export function encodeGitHubInstallState(state: GitHubInstallState) {
  return encodeBase64Url(JSON.stringify(state))
}

export function decodeGitHubInstallState(
  encodedState: string | null
): GitHubInstallState | null {
  if (!encodedState) {
    return null
  }

  try {
    const parsedState = JSON.parse(decodeBase64Url(encodedState)) as unknown

    if (
      typeof parsedState === "object" &&
      parsedState !== null &&
      "returnOrigin" in parsedState &&
      typeof parsedState.returnOrigin === "string" &&
      (!("userId" in parsedState) || typeof parsedState.userId === "string")
    ) {
      return {
        returnOrigin: parsedState.returnOrigin,
        userId:
          "userId" in parsedState && typeof parsedState.userId === "string"
            ? parsedState.userId
            : undefined,
      }
    }
  } catch {
    return null
  }

  return null
}
