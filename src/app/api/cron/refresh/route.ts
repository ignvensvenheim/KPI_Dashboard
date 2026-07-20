import { NextRequest, NextResponse } from "next/server";
import { getDefaultRange } from "@/lib/date";
import { refreshDashboardData } from "@/lib/dashboard-cache";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { from, to } = getDefaultRange();
    const data = await refreshDashboardData(from, to, "month");
    return NextResponse.json({ ok: true, fetchedAt: data.fetchedAt, panels: data.panels.length });
  } catch (error) {
    console.error("Scheduled Jira refresh failed", error);
    return NextResponse.json({ error: "Scheduled refresh failed." }, { status: 502 });
  }
}
