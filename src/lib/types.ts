export type Granularity = "day" | "week" | "month";

export type DataPoint = {
  [seriesKey: string]: string | number | undefined;
  key: string;
  label: string;
  value: number;
  samples?: number;
  resolved?: number;
  unresolved?: number;
};

export type PanelMetric = "count" | "duration";

export type PanelSeries = {
  key: string;
  label: string;
  color: string;
};

export type PanelData = {
  id: number;
  title: string;
  description: string;
  projectKey: string;
  color: string;
  jql: string;
  metric: PanelMetric;
  legend: string;
  total: number;
  sampleCount: number;
  points: DataPoint[];
  series?: PanelSeries[];
  barLabelKey?: string;
  barLabelKeys?: Record<string, string>;
  barLabelSuffix?: string;
  showResolutionRate?: boolean;
};

export type DashboardResponse = {
  panels: PanelData[];
  from: string;
  to: string;
  granularity: Granularity;
  fetchedAt: string;
  cached: boolean;
};
