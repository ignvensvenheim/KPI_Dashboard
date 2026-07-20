export type PanelConfig = {
  id: number;
  title: string;
  description: string;
  projectKey: "IMOSHELP" | "AD" | "ITP" | "ITW";
  color: string;
  baseJql: string;
  dateField?: "resolutiondate";
  metric?: {
    type: "elapsedTime" | "sla";
    fieldId: string;
    label: string;
  };
};

// Change panel titles, projects, colors, and base JQL in this single file.
// Date conditions and ordering are appended safely by the server.
export const PANELS: PanelConfig[] = [
  { id: 1, title: "CNC Support Requests", description: "Counts IMOSHELP issues with Request Type set to CNC Errors. Bars group matching issues by their creation date for the selected time range.", projectKey: "IMOSHELP", color: "#fade2a", baseJql: "project = \"IMOSHELP\" AND \"Request Type\" = \"CNC Errors\"" },
  { id: 2, title: "Monthly Resolution Count", description: "Counts resolved IMOSHELP issues in the Done status category that match the five configured support request types. The selected range filters resolution dates, and bars group tickets by the period in which they were resolved.", projectKey: "IMOSHELP", color: "#fade2a", baseJql: "project = \"IMOSHELP\" AND \"Request Type\" IN (\"IMOS Library / Components updates\", \"Integration server\", \"Reports issue\", \"Constructor Order Support\", \"Common IMOS questions\") AND statusCategory = Done AND resolution IS NOT EMPTY", dateField: "resolutiondate" },
  { id: 3, title: "Internal Defects", description: "Counts AD project issues with the Internal_Error label. Bars group matching tickets by their creation month for the default six-month range.", projectKey: "AD", color: "#ff9830", baseJql: "project = AD AND labels = Internal_Error" },
  { id: 4, title: "Product Improvement Request", description: "Counts To Do issues whose parent is AD-97 or AD-159. Bars group matching tickets by creation month for the default six-month range.", projectKey: "AD", color: "#ff9830", baseJql: "parent IN (AD-97, AD-159) AND statusCategory = \"To Do\"" },
  { id: 5, title: "First Response Time", description: "Uses ITP's Time to first response SLA. For each request, the latest completed SLA cycle's elapsedTime is used; requests with only an ongoing cycle are excluded. Bars average those values by the request creation period. Jira's working calendar and pause rules are included.", projectKey: "ITP", color: "#5794f2", baseJql: "project = ITP", metric: { type: "sla", fieldId: "customfield_10041", label: "Average first-response SLA" } },
  { id: 6, title: "Resolution Time", description: "Uses ITP's Time to resolution SLA for resolved requests. For each request, the latest completed SLA cycle's elapsedTime is used; unresolved or ongoing-only cycles are excluded. Bars average those values by the request creation period. Jira's working calendar and pause rules are included.", projectKey: "ITP", color: "#5794f2", baseJql: "project = ITP AND resolution IS NOT EMPTY", metric: { type: "sla", fieldId: "customfield_10060", label: "Average resolution SLA" } },
];
