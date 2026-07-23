"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartIcon } from "@/components/icons";
import type { PanelData } from "@/lib/types";

type ChartPanelProps = {
  panel: PanelData;
};

function formatDuration(minutes: number): string {
  if (minutes < 1) return `${Math.round(minutes * 60)}s`;
  if (minutes < 60) return `${minutes < 10 ? minutes.toFixed(1) : Math.round(minutes)}m`;
  return `${Math.floor(minutes / 60)}h ${Math.round(minutes % 60)}m`;
}

function yAxisMaximumWithHeadroom(dataMax: number): number {
  return dataMax > 0 ? dataMax * 1.18 : 1;
}

function ChartTooltip({
  active,
  payload,
  label,
  metric,
  showResolutionRate,
}: {
  active?: boolean;
  payload?: Array<{ value?: number; name?: string; color?: string; dataKey?: string; payload?: { samples?: number; value?: number } }>;
  label?: string;
  metric: PanelData["metric"];
  showResolutionRate?: boolean;
}) {
  if (!active || !payload?.length) return null;
  const value = Number(payload[0].value ?? 0);
  if (payload.length > 1) {
    const resolved = Number(payload.find((item) => item.dataKey === "resolved")?.value ?? 0);
    const total = Number(payload[0].payload?.value ?? 0);
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return (
      <div className="chart-tooltip">
        <span>{label}</span>
        {payload.map((item) => (
          <strong key={item.name} style={{ color: item.color }}>
            {item.name}: {Number(item.value ?? 0)} issues
          </strong>
        ))}
        <small>
          {showResolutionRate ? `${resolutionRate}% resolved · ` : ""}
          Total: {total} issues
        </small>
      </div>
    );
  }
  return (
    <div className="chart-tooltip">
      <span>{label}</span>
      <strong>{metric === "duration" ? formatDuration(value) : `${value} issues`}</strong>
      {metric === "duration" && <small>{payload[0].payload?.samples ?? 0} responses</small>}
    </div>
  );
}

export function ChartPanel({ panel }: ChartPanelProps) {
  const visiblePoints = panel.points;
  const isDuration = panel.metric === "duration";

  return (
    <article className="panel">
      <header className="panel-header">
        <div className="panel-heading">
          <span className="panel-icon" style={{ color: panel.color }}><ChartIcon /></span>
          <div>
            <div className="panel-title-help" tabIndex={0} aria-describedby={`panel-tooltip-${panel.id}`}>
              <h3>{panel.title}</h3>
              <div className="panel-title-tooltip" id={`panel-tooltip-${panel.id}`} role="tooltip">
                <strong>How this panel works</strong>
                <p>{panel.description}</p>
                <code>{panel.jql}</code>
              </div>
            </div>
            <span className="project-key">{panel.projectKey}</span>
          </div>
        </div>
      </header>

      <div className="chart-wrap" aria-label={`${panel.title}: ${isDuration ? formatDuration(panel.total) : `${panel.total} issues`}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={visiblePoints} margin={{ top: 24, right: 8, left: isDuration ? 4 : -12, bottom: 2 }} accessibilityLayer>
            <CartesianGrid stroke="#2d3139" strokeDasharray="2 2" vertical={false} />
            <XAxis dataKey="label" stroke="#747b89" tick={{ fill: "#9299a6", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "#363b45" }} minTickGap={24} />
            <YAxis
              allowDecimals={isDuration}
              domain={[0, yAxisMaximumWithHeadroom]}
              width={isDuration ? 82 : 48}
              tickFormatter={isDuration ? formatDuration : undefined}
              stroke="#747b89"
              tick={{ fill: "#9299a6", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<ChartTooltip metric={panel.metric} showResolutionRate={panel.showResolutionRate} />}
              cursor={{ fill: "rgba(255,255,255,.045)" }}
            />
            {panel.series ? panel.series.map((series, index) => {
              const labelKey = panel.barLabelKeys?.[series.key]
                ?? (index === panel.series!.length - 1 ? panel.barLabelKey ?? "value" : undefined);
              return (
                <Bar
                  key={series.key}
                  dataKey={series.key}
                  name={series.label}
                  fill={series.color}
                  stackId="resolution"
                  radius={index === panel.series!.length - 1 ? [2, 2, 0, 0] : [0, 0, 0, 0]}
                  maxBarSize={58}
                  animationDuration={550}
                >
                  {labelKey && (
                    <LabelList
                      dataKey={labelKey}
                      position="top"
                      fill="#b8bec8"
                      fontSize={10}
                      formatter={(value: unknown) => (
                        value !== undefined && value !== null && (panel.barLabelKeys || panel.barLabelKey || Number(value) > 0)
                          ? `${value}${panel.barLabelSuffix ?? ""}`
                          : ""
                      )}
                    />
                  )}
                </Bar>
              );
            }) : (
              <Bar dataKey="value" fill={panel.color} radius={[2, 2, 0, 0]} maxBarSize={58} animationDuration={550}>
                <LabelList
                  dataKey="value"
                  position="top"
                  fill="#b8bec8"
                  fontSize={10}
                  formatter={(value: unknown) => Number(value) > 0 ? (isDuration ? formatDuration(Number(value)) : String(value)) : ""}
                />
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <footer className="panel-footer">
        {panel.series
          ? panel.series.map((series) => <span key={series.key}><i style={{ background: series.color }} />{series.label}</span>)
          : <span><i style={{ background: panel.color }} />{panel.legend}</span>}
      </footer>
    </article>
  );
}
