import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import { fetchDashboardData } from "@/lib/dashboard-data";
import type { DashboardResponse, Granularity } from "@/lib/types";

const DASHBOARD_CACHE_TAG = "jira-dashboard-data";
const DAILY_REVALIDATION_SECONDS = 24 * 60 * 60;

const getCachedDashboardData = unstable_cache(
  async (from: string, to: string, granularity?: Granularity) => fetchDashboardData(from, to, granularity),
  ["jira-dashboard-data-v1"],
  {
    tags: [DASHBOARD_CACHE_TAG],
    revalidate: DAILY_REVALIDATION_SECONDS,
  },
);

export function getDashboardData(
  from: string,
  to: string,
  granularity?: Granularity,
): Promise<Omit<DashboardResponse, "cached">> {
  return getCachedDashboardData(from, to, granularity);
}

export function invalidateDashboardCache(): void {
  revalidateTag(DASHBOARD_CACHE_TAG, { expire: 0 });
}

export async function refreshDashboardData(
  from: string,
  to: string,
  granularity?: Granularity,
): Promise<Omit<DashboardResponse, "cached">> {
  invalidateDashboardCache();
  return fetchDashboardData(from, to, granularity);
}
