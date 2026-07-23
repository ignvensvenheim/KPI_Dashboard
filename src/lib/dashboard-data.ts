import "server-only";

import { addUtcDays, aggregateCreatedDates, aggregateDurationByCreatedDate, aggregateSeriesByCreatedDate, chooseGranularity } from "@/lib/date";
import { searchIssues } from "@/lib/jira";
import { PANELS } from "@/lib/panels";
import type { DashboardResponse, Granularity } from "@/lib/types";

function buildJql(baseJql: string, from: string, to: string, dateField: "created" | "resolved" = "created"): string {
  return `${baseJql} AND ${dateField} >= "${from}" AND ${dateField} < "${addUtcDays(to, 1)}" ORDER BY ${dateField} DESC`;
}

function getSlaElapsedMinutes(value: unknown): number | null {
  if (!value || typeof value !== "object") return null;
  const completedCycles = (value as { completedCycles?: unknown }).completedCycles;
  if (!Array.isArray(completedCycles) || completedCycles.length === 0) return null;
  const latestCycle = completedCycles[completedCycles.length - 1];
  if (!latestCycle || typeof latestCycle !== "object") return null;
  const elapsedTime = (latestCycle as { elapsedTime?: unknown }).elapsedTime;
  if (!elapsedTime || typeof elapsedTime !== "object") return null;
  const millis = (elapsedTime as { millis?: unknown }).millis;
  return typeof millis === "number" && Number.isFinite(millis) && millis >= 0 ? millis / 60_000 : null;
}

export async function fetchDashboardData(from: string, to: string, requestedGranularity?: Granularity): Promise<Omit<DashboardResponse, "cached">> {
  const granularity = requestedGranularity ?? chooseGranularity(from, to);
  const uniqueQueries = Array.from(new Map(PANELS.map((panel) => {
    const valueFields = [
      ...(panel.metric ? [panel.metric.fieldId] : []),
      ...(panel.dateField ? [panel.dateField] : []),
      ...(panel.resolutionBreakdown ? ["resolution"] : []),
      ...(panel.labelBreakdown ? ["labels"] : []),
    ];
    const key = `${panel.baseJql}::${valueFields.join(",")}`;
    return [key, { jql: buildJql(panel.baseJql, from, to, panel.dateField ? "resolved" : "created"), valueFields }] as const;
  })).entries());
  const results = await Promise.all(
    uniqueQueries.map(async ([key, query]) => [key, await searchIssues(query.jql, query.valueFields)] as const),
  );
  const issuesByQuery = new Map(results);

  const panels = PANELS.map((panel) => {
    const valueFields = [
      ...(panel.metric ? [panel.metric.fieldId] : []),
      ...(panel.dateField ? [panel.dateField] : []),
      ...(panel.resolutionBreakdown ? ["resolution"] : []),
      ...(panel.labelBreakdown ? ["labels"] : []),
    ];
    const issues = issuesByQuery.get(`${panel.baseJql}::${valueFields.join(",")}`) ?? [];
    const common = {
      id: panel.id,
      title: panel.title,
      description: panel.description,
      projectKey: panel.projectKey,
      color: panel.color,
      jql: buildJql(panel.baseJql, from, to, panel.dateField ? "resolved" : "created"),
    };

    if (panel.metric) {
      const durations = issues.flatMap((issue) => {
        const metricValue = issue.values[panel.metric!.fieldId];
        const durationMinutes = panel.metric!.type === "sla"
          ? getSlaElapsedMinutes(metricValue)
          : typeof metricValue === "string"
            ? (Date.parse(metricValue) - Date.parse(issue.created)) / 60_000
            : null;
        return durationMinutes !== null && Number.isFinite(durationMinutes) && durationMinutes >= 0 ? [{ created: issue.created, durationMinutes }] : [];
      });
      const totalMinutes = durations.reduce((sum, item) => sum + item.durationMinutes, 0);
      return {
        ...common,
        metric: "duration" as const,
        legend: panel.metric.label,
        total: durations.length ? totalMinutes / durations.length : 0,
        sampleCount: durations.length,
        points: aggregateDurationByCreatedDate(durations, from, to, granularity),
      };
    }

    if (panel.labelBreakdown) {
      const seriesKeys = panel.labelBreakdown.map((series) => series.key);
      const categorizedIssues = issues.flatMap((issue) => {
        const labels = Array.isArray(issue.values.labels) ? issue.values.labels : [];
        const series = panel.labelBreakdown!.find((item) => labels.includes(item.value));
        return series ? [{ created: issue.created, seriesKey: series.key }] : [];
      });
      const points = aggregateSeriesByCreatedDate(
        categorizedIssues,
        seriesKeys,
        from,
        to,
        granularity,
      ).map((point) => {
        const topSeriesKey = [...seriesKeys].reverse().find((key) => Number(point[key] ?? 0) > 0);
        const totalLabels = Object.fromEntries(
          seriesKeys.map((key) => [`totalLabel_${key}`, key === topSeriesKey ? point.value : undefined]),
        );
        return { ...point, ...totalLabels };
      });
      return {
        ...common,
        metric: "count" as const,
        legend: "Requests by avoidable label",
        total: categorizedIssues.length,
        sampleCount: categorizedIssues.length,
        series: panel.labelBreakdown.map(({ key, label, color }) => ({ key, label, color })),
        barLabelKeys: Object.fromEntries(seriesKeys.map((key) => [key, `totalLabel_${key}`])),
        points,
      };
    }

    if (panel.resolutionBreakdown) {
      const points = aggregateSeriesByCreatedDate(
        issues.map((issue) => ({
          created: issue.created,
          seriesKey: issue.values.resolution != null ? "resolved" : "unresolved",
        })),
        ["resolved", "unresolved"],
        from,
        to,
        granularity,
      ).map((point) => ({
        ...point,
        resolutionCountResolved: point.value > 0 && Number(point.unresolved ?? 0) === 0
          ? `${Number(point.resolved ?? 0)}/${point.value}`
          : undefined,
        resolutionCountUnresolved: Number(point.unresolved ?? 0) > 0
          ? `${Number(point.resolved ?? 0)}/${point.value}`
          : undefined,
      }));
      return {
        ...common,
        metric: "count" as const,
        legend: "All requests",
        total: issues.length,
        sampleCount: issues.length,
        series: [
          { key: "resolved" as const, label: "Resolved", color: panel.color },
          { key: "unresolved" as const, label: "Unresolved", color: panel.resolutionBreakdown.unresolvedColor },
        ],
        barLabelKeys: {
          resolved: "resolutionCountResolved",
          unresolved: "resolutionCountUnresolved",
        },
        showResolutionRate: true,
        points,
      };
    }

    const dates = issues.flatMap((issue) => {
      if (!panel.dateField) return [issue.created];
      const date = issue.values[panel.dateField];
      return typeof date === "string" ? [date] : [];
    });
    return {
      ...common,
      metric: "count" as const,
      legend: panel.dateField ? "Issues resolved" : "Issues created",
      total: dates.length,
      sampleCount: dates.length,
      points: aggregateCreatedDates(dates, from, to, granularity),
    };
  });

  return { panels, from, to, granularity, fetchedAt: new Date().toISOString() };
}
