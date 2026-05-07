import { createHmac, timingSafeEqual } from "node:crypto"

import { createAppAuth } from "@octokit/auth-app"
import { Octokit } from "@octokit/rest"

export interface GitHubAppConfig {
  appId: string
  privateKey: string
  clientId: string
  clientSecret: string
}

export interface VerifyWebhookSignatureInput {
  payload: string
  secret: string
  signature: string | null
}

export async function createWebhookSignature({
  payload,
  secret,
}: {
  payload: string
  secret: string
}): Promise<string> {
  const digest = createHmac("sha256", secret).update(payload).digest("hex")
  return `sha256=${digest}`
}

export async function verifyWebhookSignature({
  payload,
  secret,
  signature,
}: VerifyWebhookSignatureInput): Promise<boolean> {
  if (!signature?.startsWith("sha256=")) {
    return false
  }

  const expected = await createWebhookSignature({ payload, secret })
  const expectedBuffer = Buffer.from(expected)
  const actualBuffer = Buffer.from(signature)

  if (expectedBuffer.length !== actualBuffer.length) {
    return false
  }

  return timingSafeEqual(expectedBuffer, actualBuffer)
}

function normalizePrivateKey(privateKey: string): string {
  return privateKey
    .replace(/^['"]|['"]$/gu, "")
    .replace(/\\n/gu, "\n")
}

export function createAppOctokit({
  appConfig,
}: {
  appConfig: GitHubAppConfig
}): Octokit {
  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: appConfig.appId,
      privateKey: normalizePrivateKey(appConfig.privateKey),
      clientId: appConfig.clientId,
      clientSecret: appConfig.clientSecret,
    },
  })
}

export function createInstallationOctokit({
  appConfig,
  installationId,
}: {
  appConfig: GitHubAppConfig
  installationId: number
}): Octokit {
  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: appConfig.appId,
      privateKey: normalizePrivateKey(appConfig.privateKey),
      clientId: appConfig.clientId,
      clientSecret: appConfig.clientSecret,
      installationId,
    },
  })
}

export function buildInstallUrl({
  appSlug,
  state,
}: {
  appSlug: string
  state?: string
}): string {
  const url = new URL(`https://github.com/apps/${appSlug}/installations/new`)
  if (state) {
    url.searchParams.set("state", state)
  }
  return url.toString()
}

export function isWorkflowPath(path: string): boolean {
  return /^\.github\/workflows\/.+\.ya?ml$/u.test(path)
}

export function createCheckRunConclusion(blockingFindingCount: number) {
  return blockingFindingCount > 0 ? "failure" : "success"
}
