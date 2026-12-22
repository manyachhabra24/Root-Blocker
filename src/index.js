import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { rootBlockers, whatIfResolved, whyBlocked } from './graph';

const resolver = new Resolver();
const JQL = 'statusCategory != Done ORDER BY updated DESC';

async function fetchIssues() {
  const issues = [];
  let nextPageToken;
  for (let page = 0; page < 5; page++) {
    const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        jql: JQL,
        fields: ['summary', 'status', 'priority', 'assignee', 'issuelinks', 'updated'],
        maxResults: 100,
        ...(nextPageToken ? { nextPageToken } : {}),
      }),
    });
    if (!res.ok) throw new Error(`Jira search failed: ${res.status}`);
    const data = await res.json();
    issues.push(...data.issues);
    if (data.isLast || !data.nextPageToken) break;
    nextPageToken = data.nextPageToken;
  }
  return issues;
}

resolver.define('getRootBlockers', async () => {
  const issues = await fetchIssues();
  return { total: issues.length, ...rootBlockers(issues) };
});

resolver.define('whatIfResolved', async ({ payload }) => {
  const issues = await fetchIssues();
  return whatIfResolved(issues, payload.key);
});
export async function getRootBlockersAction() {
  const issues = await fetchIssues();
  const { roots, cycles } = rootBlockers(issues);
  return {
    scanned: issues.length,
    note: 'Based on explicit blocks links only. Unlinked dependencies are not detected.',
    rootBlockers: roots.map((r) => ({
      key: r.key,
      summary: r.summary,
      status: r.status,
      assignee: r.assignee,
      openTicketsBlocked: r.count,
      projects: r.projects,
      blocked: r.downstream.map((d) => `${d.key} ${d.summary}`),
    })),
    circularBlocking: cycles,
  };
}

export async function whatIfAction(payload) {
  const key = String(payload.issueKey || '').trim().toUpperCase();
  const issues = await fetchIssues();
  if (!issues.some((i) => i.key === key)) {
    return { error: `${key} is not an open issue in PAY, AUTH, WEB or MOBILE.` };
  }
  return { issueKey: key, ...whatIfResolved(issues, key) };
}
export async function whyBlockedAction(payload) {
  const key = String(payload?.issueKey || '').trim().toUpperCase();
  return whyBlocked(await fetchIssues(), key);
}
export const handler = resolver.getDefinitions();