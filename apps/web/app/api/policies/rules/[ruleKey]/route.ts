import { NextResponse } from "next/server"

import {
  policyModeSchema,
  ruleKeySchema,
  severitySchema,
  type RulePolicy,
} from "@workspace/types"

import { updateOrganizationRulePolicy } from "../../../../lib/data-access"
import { requireApiSession } from "../../../_lib/auth-guard"

function parseRulePolicyUpdate(body: unknown): RulePolicy | null {
  if (typeof body !== "object" || body === null) {
    return null
  }

  const candidate = body as Record<string, unknown>
  const severity = severitySchema.safeParse(candidate.severity)
  const mode = policyModeSchema.safeParse(candidate.mode)

  if (
    typeof candidate.enabled !== "boolean" ||
    typeof candidate.autofixEnabled !== "boolean" ||
    !severity.success ||
    !mode.success
  ) {
    return null
  }

  return {
    enabled: candidate.enabled,
    severity: severity.data,
    mode: mode.data,
    autofixEnabled: candidate.autofixEnabled,
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ ruleKey: string }> }
) {
  const { response, session } = await requireApiSession()

  if (response) {
    return response
  }

  const { ruleKey: rawRuleKey } = await params
  const ruleKey = ruleKeySchema.safeParse(rawRuleKey)

  if (!ruleKey.success) {
    return NextResponse.json({ error: "Invalid rule key" }, { status: 400 })
  }

  const body = parseRulePolicyUpdate(await request.json())

  if (!body) {
    return NextResponse.json(
      { error: "Invalid rule policy update" },
      { status: 400 }
    )
  }

  const policy = await updateOrganizationRulePolicy({
    userEmail: session.user.email,
    ruleKey: ruleKey.data,
    rulePolicy: body,
  })

  if (!policy) {
    return NextResponse.json(
      { error: "Organization not found" },
      { status: 404 }
    )
  }

  return NextResponse.json({ policy })
}
