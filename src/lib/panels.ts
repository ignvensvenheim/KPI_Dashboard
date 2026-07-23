export type PanelConfig = {
  id: number;
  title: string;
  description: string;
  projectKey: "IMOSHELP" | "AD" | "ITP" | "ITW";
  color: string;
  baseJql: string;
  dateField?: "resolutiondate";
  resolutionBreakdown?: {
    unresolvedColor: string;
  };
  labelBreakdown?: Array<{
    key: string;
    value: string;
    label: string;
    color: string;
  }>;
  metric?: {
    type: "elapsedTime" | "sla";
    fieldId: string;
    label: string;
  };
};

// Change panel titles, projects, colors, and base JQL in this single file.
// Date conditions and ordering are appended safely by the server.
export const PANELS: PanelConfig[] = [
  {
    id: 1,
    title: "Avoidable CNC Support Requests",
    description:
      "Includes IMOSHELP requests with Request Type set to CNC Errors and at least one of the Ghost_shelf, Out_off_part, or Expired labels. The selected range filters request creation dates, and bars group the results by the active day, week, or month interval. Each stacked bar uses IMOSHELP yellow for Ghost_shelf, blue for Out_off_part, and magenta-violet for Expired; the label above it is the unique request total. A request with multiple matching labels is counted once under the first matching label in that order. Hovering shows each label count and the total.",
    projectKey: "IMOSHELP",
    color: "#fade2a",
    baseJql:
      'project = "IMOSHELP" AND "Request Type" = "CNC Errors" AND labels IN ("Ghost_shelf", "Out_off_part", "Expired")',
    labelBreakdown: [
      { key: "ghostShelf", value: "Ghost_shelf", label: "Ghost shelf", color: "#fade2a" },
      { key: "outOffPart", value: "Out_off_part", label: "Out off part", color: "#526dff" },
      { key: "expired", value: "Expired", label: "Expired", color: "#d65cff" },
    ],
  },
  {
    id: 2,
    title: "Monthly Resolution Ratio",
    description:
      "Includes resolved and unresolved IMOSHELP requests with Request Type set to IMOS Library / Components updates, Integration server, Reports issue, Constructor Order Support, or Common IMOS questions. The selected range filters request creation dates, and bars group the results by the active day, week, or month interval. Each stacked bar uses IMOSHELP yellow for resolved requests and complementary blue for unresolved requests. The label above it shows resolved requests out of the total, for example 15/16; hovering also shows both counts and the resolved percentage.",
    projectKey: "IMOSHELP",
    color: "#fade2a",
    baseJql:
      'project = "IMOSHELP" AND "Request Type" IN ("IMOS Library / Components updates", "Integration server", "Reports issue", "Constructor Order Support", "Common IMOS questions")',
    resolutionBreakdown: {
      unresolvedColor: "#526dff",
    },
  },
  {
    id: 3,
    title: "Internal Defects",
    description:
      "Includes Adifakt (AD) issues carrying the Internal_Error label. The selected range filters issue creation dates, and each bar shows how many matching issues were created in the active day, week, or month interval. The value above a bar is its issue count, and hovering shows the same count for that period.",
    projectKey: "AD",
    color: "#ff9830",
    baseJql: "project = AD AND labels = Internal_Error",
  },
  {
    id: 4,
    title: "Product Request Closure Rate",
    description:
      "Includes resolved and unresolved Adifakt (AD) requests whose parent is AD-97 or AD-159. The selected range filters request creation dates, and bars group the results by the active day, week, or month interval. Each stacked bar uses Adifakt orange for resolved requests and complementary blue for unresolved requests. The label above it shows resolved requests out of the total, for example 15/16; hovering also shows both counts and the resolved percentage.",
    projectKey: "AD",
    color: "#ff9830",
    baseJql: "parent IN (AD-97, AD-159)",
    resolutionBreakdown: {
      unresolvedColor: "#2f80ed",
    },
  },
  {
    id: 5,
    title: "First Response Time",
    description:
      "Includes IT Infra (ITP) requests created in the selected range and measures Jira's Time to first response SLA. For each request, the latest completed SLA cycle is used; requests with no completed cycle are excluded. Each bar shows the average completed SLA elapsed time for requests created in the active day, week, or month interval. Jira's working calendar and pause rules are already reflected in the SLA value, and hovering also shows the number of responses included in the average.",
    projectKey: "ITP",
    color: "#5794f2",
    baseJql: "project = ITP",
    metric: {
      type: "sla",
      fieldId: "customfield_10041",
      label: "Average first-response SLA",
    },
  },
  {
    id: 6,
    title: "Resolution Time",
    description:
      "Includes resolved IT Infra (ITP) requests created in the selected range and measures Jira's Time to resolution SLA. For each request, the latest completed SLA cycle is used; unresolved requests and requests with no completed cycle are excluded. Each bar shows the average completed SLA elapsed time for requests created in the active day, week, or month interval. Jira's working calendar and pause rules are already reflected in the SLA value, and hovering also shows the number of resolutions included in the average.",
    projectKey: "ITP",
    color: "#5794f2",
    baseJql: "project = ITP AND resolution IS NOT EMPTY",
    metric: {
      type: "sla",
      fieldId: "customfield_10060",
      label: "Average resolution SLA",
    },
  },
];
