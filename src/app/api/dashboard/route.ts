import { NextRequest, NextResponse } from "next/server";
import { daysBetween, getDefaultRange, isValidDateInput } from "@/lib/date";
import { getDashboardData, refreshDashboardData } from "@/lib/dashboard-cache";
import type { Granularity } from "@/lib/types";

export const runtime = "nodejs";

const refreshAttempts = new Map<string, number>();
const REFRESH_COOLDOWN_MS = 30_000;

function isRateLimited(request: NextRequest): boolean {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const lastAttempt = refreshAttempts.get(ip) ?? 0;
  if (now - lastAttempt < REFRESH_COOLDOWN_MS) return true;
  refreshAttempts.set(ip, now);

  if (refreshAttempts.size > 1_000) {
    for (const [key, value] of refreshAttempts) {
      if (now - value > REFRESH_COOLDOWN_MS) refreshAttempts.delete(key);
    }
  }
  return false;
}

export async function GET(request: NextRequest) {
  const defaults = getDefaultRange();
  const from = request.nextUrl.searchParams.get("from") ?? defaults.from;
  const to = request.nextUrl.searchParams.get("to") ?? defaults.to;
  const force = request.nextUrl.searchParams.get("refresh") === "true";
  const granularityParam = request.nextUrl.searchParams.get("granularity");
  const granularity: Granularity | undefined = granularityParam === "day" || granularityParam === "week" || granularityParam === "month"
    ? granularityParam
    : undefined;

  if (!isValidDateInput(from) || !isValidDateInput(to) || from > to) {
    return NextResponse.json({ error: "Provide a valid date range." }, { status: 400 });
  }
  if (daysBetween(from, to) > 1_825) {
    return NextResponse.json({ error: "The maximum supported range is five years." }, { status: 400 });
  }
  if (force && isRateLimited(request)) {
    return NextResponse.json({ error: "Please wait 30 seconds before refreshing Jira again." }, { status: 429 });
  }

  try {
    const data = force
      ? await refreshDashboardData(from, to, granularity)
      : await getDashboardData(from, to, granularity);
    return NextResponse.json(
      { ...data, cached: !force },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Dashboard data request failed", error);
    const message = error instanceof Error ? error.message : "Unable to load Jira data.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
