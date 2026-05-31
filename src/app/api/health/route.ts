import { NextResponse } from "next/server";

/**
 * Lightweight liveness probe for operators and CI.
 * Example: `curl -sf http://localhost:3000/api/health | jq .`
 */
export function GET() {
  return NextResponse.json({
    ok: true,
    service: "next-shadcn-admin-dashboard",
    checkedAt: new Date().toISOString(),
  });
}
