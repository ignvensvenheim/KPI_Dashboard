export type Granularity = "day" | "week" | "month";

export type DataPoint = {
  key: string;
  label: string;
  value: number;
  samples?: number;
};

export type PanelMetric = "count" | "duration";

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
};

export type DashboardResponse = {
  panels: PanelData[];
  from: string;
  to: string;
  granularity: Granularity;
  fetchedAt: string;
  cached: boolean;
};
