import { z } from "zod"

const sharedEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
})

const githubEnvSchema = z.object({
  GITHUB_APP_ID: z.string().min(1),
  GITHUB_APP_CLIENT_ID: z.string().min(1),
  GITHUB_APP_CLIENT_SECRET: z.string().min(1),
  GITHUB_APP_PRIVATE_KEY: z.string().min(1),
  GITHUB_WEBHOOK_SECRET: z.string().min(1),
  GITHUB_APP_SLUG: z.string().min(1).default("actionpin"),
  GITHUB_OAUTH_CLIENT_ID: z.string().min(1),
  GITHUB_OAUTH_CLIENT_SECRET: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().optional(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
})

const commercialEnvSchema = z.object({
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().email(),
})

const observabilityEnvSchema = z.object({
  SENTRY_DSN: z.string().url().optional(),
  POSTHOG_KEY: z.string().optional(),
  POSTHOG_HOST: z.string().url().optional(),
})

const aiEnvSchema = z.object({
  AI_GATEWAY_API_KEY: z.string().min(1).optional(),
  ACTIONPIN_AI_MODEL_GENERAL: z.string().min(1).default("openai/gpt-5.4"),
  ACTIONPIN_AI_MODEL_FAST: z.string().min(1).default("openai/gpt-5.4-mini"),
})

export const serverEnvSchema = sharedEnvSchema
  .merge(githubEnvSchema)
  .merge(commercialEnvSchema)
  .merge(observabilityEnvSchema)
  .merge(aiEnvSchema)

export const queueEnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    DATABASE_URL: z.string().min(1),
    REDIS_URL: z.string().min(1),
    ACTIONPIN_WEEKLY_DIGEST_CRON: z.string().min(1).default("0 0 9 * * 1"),
  })
  .merge(aiEnvSchema)

export const githubWebhookEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  GITHUB_WEBHOOK_SECRET: z.string().min(1),
})

export const stripeWebhookEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1),
  EMAIL_FROM: z.string().email(),
  RESEND_API_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
})

export type ServerEnv = z.infer<typeof serverEnvSchema>
export type QueueEnv = z.infer<typeof queueEnvSchema>
export type GitHubWebhookEnv = z.infer<typeof githubWebhookEnvSchema>
export type StripeWebhookEnv = z.infer<typeof stripeWebhookEnvSchema>

export function parseServerEnv(env: NodeJS.ProcessEnv): ServerEnv {
  return serverEnvSchema.parse(env)
}

export function parseServerEnvOrThrow(
  env: NodeJS.ProcessEnv = process.env
): ServerEnv {
  const result = serverEnvSchema.safeParse(env)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ")
    throw new Error(`Invalid ActionPin environment: ${details}`)
  }

  return result.data
}

export function parseQueueEnvOrThrow(
  env: NodeJS.ProcessEnv = process.env
): QueueEnv {
  const result = queueEnvSchema.safeParse(env)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ")
    throw new Error(`Invalid ActionPin queue environment: ${details}`)
  }

  return result.data
}

export function parseGitHubWebhookEnvOrThrow(
  env: NodeJS.ProcessEnv = process.env
): GitHubWebhookEnv {
  const result = githubWebhookEnvSchema.safeParse(env)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ")
    throw new Error(`Invalid ActionPin GitHub webhook environment: ${details}`)
  }

  return result.data
}

export function parseStripeWebhookEnvOrThrow(
  env: NodeJS.ProcessEnv = process.env
): StripeWebhookEnv {
  const result = stripeWebhookEnvSchema.safeParse(env)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ")
    throw new Error(`Invalid ActionPin Stripe webhook environment: ${details}`)
  }

  return result.data
}
