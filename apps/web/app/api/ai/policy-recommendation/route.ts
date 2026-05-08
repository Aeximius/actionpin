import { NextResponse } from "next/server"

import { createActionPinQueues, queueJobId } from "@workspace/queue"

import { buildPolicyRecommendationAiPayload } from "../../../lib/data-access"
import { requireApiSession } from "../../_lib/auth-guard"

function getRequiredEnv(name: string): string {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }

  return value
}

export async function POST() {
  const { response, session } = await requireApiSession()

  if (response) {
    return response
  }

  const payload = await buildPolicyRecommendationAiPayload(session.user.email)

  if (!payload) {
    return NextResponse.json(
      { error: "Organization not found" },
      { status: 404 }
    )
  }

  const queues = createActionPinQueues(getRequiredEnv("REDIS_URL"))
  await queues.aiGenerate.add("ai.generate", payload, {
    jobId: queueJobId(payload.artifactType, payload.sourceKey),
  })
  await Promise.all([
    queues.aiGenerate.close(),
    queues.connection.quit(),
  ])

  return NextResponse.json({ queued: true })
}
