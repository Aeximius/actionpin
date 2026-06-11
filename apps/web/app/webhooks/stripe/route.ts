import { NextResponse, type NextRequest } from "next/server"

export const runtime = "nodejs"

export async function POST(request: NextRequest) {
  const payload = await request.text()
  const apiBaseUrl = getActionPinApiBaseUrl()

  try {
    const response = await fetch(`${apiBaseUrl}/webhooks/stripe`, {
      method: "POST",
      headers: {
        "content-type": request.headers.get("content-type") ?? "application/json",
        "stripe-signature": request.headers.get("stripe-signature") ?? "",
      },
      body: payload,
    })
    const responseText = await response.text()

    return new NextResponse(responseText, {
      status: response.status,
      headers: {
        "content-type":
          response.headers.get("content-type") ?? "application/json",
      },
    })
  } catch (error) {
    console.error("Stripe webhook proxy failed", {
      apiBaseUrl,
      error: error instanceof Error ? error.message : "Unknown error",
    })

    return NextResponse.json(
      { error: "Stripe webhook proxy failed" },
      { status: 502 }
    )
  }
}

function getActionPinApiBaseUrl() {
  return process.env.ACTIONPIN_API_BASE_URL ?? "https://actionpin-api.fly.dev"
}
