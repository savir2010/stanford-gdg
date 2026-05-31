import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Synthetic operations pulse. Use `?simulate=error` to force a non-2xx response
 * so shell checks can validate failure handling:
 * `curl -sS -o /dev/null -w "%{http_code}" "http://localhost:3000/api/operations/pulse?simulate=error"`
 */
export function GET(request: NextRequest) {
  const simulate = request.nextUrl.searchParams.get("simulate");

  if (simulate === "error") {
    return NextResponse.json(
      {
        ok: false,
        code: "SIMULATED_OUTAGE",
        message: "Pulse check failed (simulated).",
        checkedAt: new Date().toISOString(),
      },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    status: "nominal",
    region: "us-east",
    checks: [
      { id: "queue", state: "pass", detail: "Depth within SLO" },
      { id: "webhooks", state: "pass", detail: "Last delivery < 30s" },
      { id: "db_replica", state: "pass", detail: "Lag 120ms" },
    ],
    checkedAt: new Date().toISOString(),
  });
}
