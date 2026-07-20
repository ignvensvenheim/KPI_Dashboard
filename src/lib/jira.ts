import "server-only";

type JiraIssue = {
  fields?: Record<string, unknown> & { created?: string };
};

type SearchResponse = {
  issues?: JiraIssue[];
  nextPageToken?: string;
  isLast?: boolean;
};

function getJiraConfig() {
  const baseUrl = process.env.JIRA_BASE_URL?.replace(/\/$/, "");
  const email = process.env.JIRA_EMAIL;
  const token = process.env.JIRA_API_TOKEN;

  if (!baseUrl || !email || !token) {
    throw new Error("Jira is not configured. Add JIRA_BASE_URL, JIRA_EMAIL, and JIRA_API_TOKEN.");
  }

  return { baseUrl, authorization: `Basic ${Buffer.from(`${email}:${token}`).toString("base64")}` };
}

export type JiraIssueValues = {
  created: string;
  values: Record<string, unknown>;
};

export async function searchIssues(jql: string, valueFields: string[] = []): Promise<JiraIssueValues[]> {
  const { baseUrl, authorization } = getJiraConfig();
  const issues: JiraIssueValues[] = [];
  let nextPageToken: string | undefined;
  let pageCount = 0;

  do {
    const response = await fetch(`${baseUrl}/rest/api/3/search/jql`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: authorization,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        jql,
        fields: ["created", ...valueFields],
        maxResults: 100,
        ...(nextPageToken ? { nextPageToken } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 500);
      console.error(`Jira search failed (${response.status}): ${detail}`);
      throw new Error(`Jira returned HTTP ${response.status}. Check the credentials, project permissions, and JQL.`);
    }

    const data = (await response.json()) as SearchResponse;
    for (const issue of data.issues ?? []) {
      if (issue.fields?.created) issues.push({ created: issue.fields.created, values: issue.fields });
    }

    nextPageToken = data.isLast ? undefined : data.nextPageToken;
    pageCount += 1;
    if (pageCount >= 500) throw new Error("Jira result exceeded the 50,000-issue safety limit.");
  } while (nextPageToken);

  return issues;
}
