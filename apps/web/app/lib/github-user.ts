export type GitHubUserProfile = {
  id: number
  login: string
  email: string | null
  name: string | null
  avatarUrl: string | null
}

type GitHubUserEmail = {
  email: string
  primary: boolean
  verified: boolean
}

type GitHubOrganization = {
  login: string
}

async function fetchGitHubApi<T>(path: string, accessToken: string): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
  })

  if (!response.ok) {
    throw new Error(`GitHub API request failed for ${path} with ${response.status}`)
  }

  return (await response.json()) as T
}

export async function fetchGitHubUserProfile(
  accessToken: string
): Promise<GitHubUserProfile> {
  const [user, emails] = await Promise.all([
    fetchGitHubApi<{
      id: number
      login: string
      email: string | null
      name: string | null
      avatar_url: string | null
    }>("/user", accessToken),
    fetchGitHubApi<GitHubUserEmail[]>("/user/emails", accessToken).catch(() => []),
  ])

  const primaryEmail =
    emails.find((email) => email.primary && email.verified)?.email ??
    emails.find((email) => email.verified)?.email ??
    user.email

  return {
    id: user.id,
    login: user.login,
    email: primaryEmail,
    name: user.name,
    avatarUrl: user.avatar_url,
  }
}

export async function fetchGitHubUserOrganizations(accessToken: string) {
  return fetchGitHubApi<GitHubOrganization[]>("/user/orgs", accessToken).catch(
    () => []
  )
}
