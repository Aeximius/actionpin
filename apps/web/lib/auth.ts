import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { authSchema } from "@workspace/db/schema"
import { betterAuth } from "better-auth"
import { emailOTP } from "better-auth/plugins"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import { Resend } from "resend"

type SocialProviderConfig = {
  clientId: string
  clientSecret: string
  redirectURI?: string
  scope?: string[]
  disableDefaultScope?: boolean
}

type AuthGlobal = typeof globalThis & {
  actionPinAuthDb?: ReturnType<typeof drizzle>
  actionPinAuthPool?: Pool
}

function getRequiredEnv(name: string): string {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }

  return value
}

function getAuthBaseUrl() {
  if (process.env.BETTER_AUTH_URL) {
    return process.env.BETTER_AUTH_URL
  }

  if (process.env.NODE_ENV === "development") {
    return "http://localhost:3000"
  }

  return process.env.APP_URL ?? "http://localhost:3000"
}

function getAuthSecret() {
  return process.env.BETTER_AUTH_SECRET ?? getRequiredEnv("SESSION_SECRET")
}

function getTrustedOrigins(baseUrl: string) {
  const origins = new Set([
    baseUrl,
    process.env.APP_URL,
    "http://localhost:3000",
    "http://localhost:3001",
    "https://actionpin.dev",
    "https://www.actionpin.dev",
  ])

  return [...origins].filter((origin): origin is string => Boolean(origin))
}

function getAuthDb() {
  const globalForAuth = globalThis as AuthGlobal

  if (!globalForAuth.actionPinAuthDb) {
    globalForAuth.actionPinAuthPool = new Pool({
      connectionString: getRequiredEnv("DATABASE_URL"),
      max: 10,
    })
    globalForAuth.actionPinAuthDb = drizzle(globalForAuth.actionPinAuthPool, {
      schema: authSchema,
    })
  }

  return globalForAuth.actionPinAuthDb
}

function getSocialProviders(baseUrl: string) {
  const providers: {
    github?: SocialProviderConfig
    google?: SocialProviderConfig
  } = {}

  if (process.env.GITHUB_OAUTH_CLIENT_ID && process.env.GITHUB_OAUTH_CLIENT_SECRET) {
    providers.github = {
      clientId: process.env.GITHUB_OAUTH_CLIENT_ID,
      clientSecret: process.env.GITHUB_OAUTH_CLIENT_SECRET,
      redirectURI: `${baseUrl}/api/auth/callback/github`,
      disableDefaultScope: true,
      scope: ["read:user", "user:email", "read:org"],
    }
  }

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      redirectURI: `${baseUrl}/api/auth/callback/google`,
    }
  }

  return providers
}

async function sendOtpEmail({
  email,
  otp,
  type,
}: {
  email: string
  otp: string
  type: string
}) {
  const resendApiKey = process.env.RESEND_API_KEY
  const emailFrom = process.env.EMAIL_FROM ?? "updates@actionpin.dev"

  if (!resendApiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY is required to send authentication OTP email")
    }

    console.info(`ActionPin ${type} OTP for ${email}: ${otp}`)
    return
  }

  const resend = new Resend(resendApiKey)
  const subject =
    type === "sign-in" ? "Your ActionPin sign-in code" : "Your ActionPin verification code"

  await resend.emails.send({
    from: emailFrom,
    to: email,
    subject,
    text: `Your ActionPin code is ${otp}. It expires in 5 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #20241f;">
        <p>Your ActionPin code is:</p>
        <p style="font-size: 28px; font-weight: 700; letter-spacing: 4px;">${otp}</p>
        <p>This code expires in 5 minutes. If you did not request it, you can ignore this email.</p>
      </div>
    `,
  })
}

const baseURL = getAuthBaseUrl()

export const auth = betterAuth({
  baseURL,
  secret: getAuthSecret(),
  database: drizzleAdapter(getAuthDb(), {
    provider: "pg",
    schema: authSchema,
    transaction: true,
  }),
  trustedOrigins: getTrustedOrigins(baseURL),
  socialProviders: getSocialProviders(baseURL),
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 60 * 5,
      allowedAttempts: 3,
      resendStrategy: "rotate",
      storeOTP: "hashed",
      async sendVerificationOTP({ email, otp, type }) {
        await sendOtpEmail({ email, otp, type })
      },
    }),
  ],
})
