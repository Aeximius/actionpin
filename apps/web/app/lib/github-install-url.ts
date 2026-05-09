import { encodeGitHubInstallState } from "./github-install-state"

function getAppOrigin() {
  return (
    process.env.BETTER_AUTH_URL ??
    process.env.APP_URL ??
    "http://localhost:3000"
  )
}

export function buildGitHubInstallUrl({
  userId,
}: {
  userId?: string
} = {}) {
  const appSlug = process.env.GITHUB_APP_SLUG ?? "actionpin"
  const installUrl = new URL(
    `https://github.com/apps/${appSlug}/installations/new`
  )

  installUrl.searchParams.set(
    "state",
    encodeGitHubInstallState({
      returnOrigin: getAppOrigin(),
      userId,
    })
  )

  return installUrl.toString()
}
