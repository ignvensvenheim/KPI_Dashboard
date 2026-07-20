"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronIcon, RefreshIcon } from "@/components/icons";
import { ChartPanel } from "@/components/chart-panel";
import { dateInVilnius, rangeForCalendarMonths } from "@/lib/date";
import type { DashboardResponse } from "@/lib/types";

type Preset = "1m" | "3m" | "6m" | "12m" | "custom";

const PRESETS: Array<{ value: Exclude<Preset, "custom">; label: string; months: number }> = [
  { value: "1m", label: "1 month", months: 1 },
  { value: "3m", label: "3 months", months: 3 },
  { value: "6m", label: "6 months", months: 6 },
  { value: "12m", label: "12 months", months: 12 },
];

function SkeletonPanel() {
  return (
    <div className="panel skeleton-panel" aria-hidden="true">
      <div className="skeleton skeleton-title" />
      <div className="skeleton-bars">
        {[45, 68, 39, 76, 58, 82, 64, 71, 49, 88, 62, 74].map((height, index) => (
          <i key={index} className="skeleton" style={{ height: `${height}%` }} />
        ))}
      </div>
    </div>
  );
}

export function Dashboard() {
  const initial = useMemo(() => rangeForCalendarMonths(6), []);
  const [preset, setPreset] = useState<Preset>("6m");
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const loadData = useCallback(async (force = false) => {
    const requestId = ++latestRequest.current;
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams({ from, to });
      if (preset !== "custom") query.set("granularity", "month");
      if (force) query.set("refresh", "true");
      const response = await fetch(`/api/dashboard?${query}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load dashboard data.");
      if (requestId !== latestRequest.current) return;
      setData(result as DashboardResponse);
    } catch (reason) {
      if (requestId !== latestRequest.current) return;
      setError(reason instanceof Error ? reason.message : "Unable to load dashboard data.");
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [from, preset, to]);

  useEffect(() => {
    const task = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(task);
  }, [loadData]);

  function selectPreset(value: Preset) {
    setPreset(value);
    if (value !== "custom") {
      const months = PRESETS.find((item) => item.value === value)?.months ?? 6;
      const range = rangeForCalendarMonths(months);
      setFrom(range.from);
      setTo(range.to);
    }
  }

  const groups = [
    { id: "adifakt", label: "Adifakt", panelIds: [3, 4] },
    { id: "infrastructure", label: "IT Infrastructure", panelIds: [5, 6] },
    { id: "imos-help", label: "IMOS Help", panelIds: [1, 2] },
  ].map((group) => ({
    ...group,
    panels: data?.panels.filter((panel) => group.panelIds.includes(panel.id)) ?? [],
  }));

  return (
    <main className="app-shell">
      <section className="toolbar">
        <div className="breadcrumb"><span>Dashboards</span><ChevronIcon /><strong>Jira KPIs</strong></div>
        <div className="updated-at toolbar-status">
          <span className={error ? "status-dot error" : "status-dot"} />
          {error ? "Connection error" : data ? `Updated ${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Vilnius" }).format(new Date(data.fetchedAt))}` : "Connecting…"}
        </div>
        <div className="toolbar-controls">
          <div className="preset-control" aria-label="Time range">
            {PRESETS.map(({ value, label }) => (
              <button key={value} className={preset === value ? "active" : ""} onClick={() => selectPreset(value)}>{label}</button>
            ))}
          </div>

          <div className="date-inputs">
              <label><input aria-label="From date" type="date" value={from} max={to} onChange={(event) => { setPreset("custom"); setFrom(event.target.value); }} /></label>
              <label><input aria-label="To date" type="date" value={to} min={from} max={dateInVilnius()} onChange={(event) => { setPreset("custom"); setTo(event.target.value); }} /></label>
            </div>

          <button className="refresh-button" onClick={() => void loadData(true)} disabled={loading || refreshing}>
            <RefreshIcon className={refreshing ? "spinning" : ""} />
            {refreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>
      </section>

      <section className="dashboard-content">
        {error && (
          <div className="error-banner" role="alert">
            <strong>Could not load Jira data</strong>
            <span>{error}</span>
            <button onClick={() => void loadData()}>Try again</button>
          </div>
        )}

        <div className="charts-stage" aria-busy={loading || refreshing}>
          {data && (loading || refreshing) && (
            <div className="query-loading" role="status">
              <span className="query-loading-spinner" />
              <strong>Loading Jira data…</strong>
            </div>
          )}
          {loading && !data ? (
            <div className="project-groups"><div className="panel-grid">{Array.from({ length: 6 }, (_, index) => <SkeletonPanel key={index} />)}</div></div>
          ) : (
            <div className="project-groups">
              {groups.map((group) => (
                <section className="project-group" key={group.id}>
                  <div className="project-label"><span>{group.label}</span><i /></div>
                  <div className="panel-grid">
                    {group.panels.map((panel) => <ChartPanel key={panel.id} panel={panel} />)}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>

    </main>
  );
}
