import type { DataPoint, Granularity } from "@/lib/types";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function dateInVilnius(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Vilnius",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function addUtcDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function rangeForCalendarMonths(months: number, to = dateInVilnius()): { from: string; to: string } {
  const firstMonth = new Date(`${to}T00:00:00Z`);
  firstMonth.setUTCDate(1);
  firstMonth.setUTCMonth(firstMonth.getUTCMonth() - months + 1);
  return { from: firstMonth.toISOString().slice(0, 10), to };
}

export function isValidDateInput(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function daysBetween(from: string, to: string): number {
  return Math.floor((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
}

export function chooseGranularity(from: string, to: string): Granularity {
  const days = daysBetween(from, to);
  if (days <= 45) return "day";
  if (days <= 120) return "week";
  return "month";
}

function mondayOf(date: string): string {
  const value = new Date(`${date}T00:00:00Z`);
  const offset = (value.getUTCDay() + 6) % 7;
  value.setUTCDate(value.getUTCDate() - offset);
  return value.toISOString().slice(0, 10);
}

function bucketKey(date: string, granularity: Granularity): string {
  if (granularity === "day") return date;
  if (granularity === "week") return mondayOf(date);
  return `${date.slice(0, 7)}-01`;
}

function advance(date: string, granularity: Granularity): string {
  const value = new Date(`${date}T00:00:00Z`);
  if (granularity === "day") value.setUTCDate(value.getUTCDate() + 1);
  if (granularity === "week") value.setUTCDate(value.getUTCDate() + 7);
  if (granularity === "month") value.setUTCMonth(value.getUTCMonth() + 1);
  return value.toISOString().slice(0, 10);
}

function formatLabel(date: string, granularity: Granularity): string {
  const value = new Date(`${date}T00:00:00Z`);
  if (granularity === "month") {
    const month = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(value);
    return `${value.getUTCFullYear()} ${month}`;
  }
  const formatted = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(value);
  return granularity === "week" ? `Wk ${formatted}` : formatted;
}

export function aggregateCreatedDates(createdDates: string[], from: string, to: string, granularity: Granularity): DataPoint[] {
  const firstBucket = bucketKey(from, granularity);
  const lastBucket = bucketKey(to, granularity);
  const counts = new Map<string, number>();

  for (let cursor = firstBucket; cursor <= lastBucket; cursor = advance(cursor, granularity)) {
    counts.set(cursor, 0);
  }

  for (const created of createdDates) {
    const date = created.slice(0, 10);
    if (date < from || date > to) continue;
    const key = bucketKey(date, granularity);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts, ([key, value]) => ({ key, label: formatLabel(key, granularity), value }));
}

export function aggregateSeriesByCreatedDate(
  items: Array<{ created: string; seriesKey: string }>,
  seriesKeys: string[],
  from: string,
  to: string,
  granularity: Granularity,
): DataPoint[] {
  const points: DataPoint[] = aggregateCreatedDates([], from, to, granularity).map((point) => {
    const seriesValues = Object.fromEntries(seriesKeys.map((key) => [key, 0]));
    return { ...point, ...seriesValues };
  });
  const pointsByKey = new Map(points.map((point) => [point.key, point]));

  for (const item of items) {
    const date = item.created.slice(0, 10);
    if (date < from || date > to) continue;
    const point = pointsByKey.get(bucketKey(date, granularity));
    if (!point) continue;
    point[item.seriesKey] = Number(point[item.seriesKey] ?? 0) + 1;
    point.value += 1;
  }

  return points;
}

export function aggregateDurationByCreatedDate(
  values: Array<{ created: string; durationMinutes: number }>,
  from: string,
  to: string,
  granularity: Granularity,
): DataPoint[] {
  const firstBucket = bucketKey(from, granularity);
  const lastBucket = bucketKey(to, granularity);
  const buckets = new Map<string, { total: number; samples: number }>();

  for (let cursor = firstBucket; cursor <= lastBucket; cursor = advance(cursor, granularity)) {
    buckets.set(cursor, { total: 0, samples: 0 });
  }

  for (const item of values) {
    const date = item.created.slice(0, 10);
    if (date < from || date > to || !Number.isFinite(item.durationMinutes) || item.durationMinutes < 0) continue;
    const key = bucketKey(date, granularity);
    const bucket = buckets.get(key) ?? { total: 0, samples: 0 };
    bucket.total += item.durationMinutes;
    bucket.samples += 1;
    buckets.set(key, bucket);
  }

  return Array.from(buckets, ([key, bucket]) => ({
    key,
    label: formatLabel(key, granularity),
    value: bucket.samples ? bucket.total / bucket.samples : 0,
    samples: bucket.samples,
  }));
}

export function getDefaultRange(): { from: string; to: string } {
  return rangeForCalendarMonths(6);
}
