const BASE = 'https://one-atlas-u5r0j.atlassian.net';
const EMAIL = process.env.JIRA_EMAIL;
const TOKEN = process.env.JIRA_TOKEN;
if (!EMAIL || !TOKEN) { console.error('Set JIRA_EMAIL and JIRA_TOKEN'); process.exit(1); }
const AUTH = 'Basic ' + Buffer.from(`${EMAIL}:${TOKEN}`).toString('base64');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function jira(path, method = 'GET', body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { Authorization: AUTH, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

// name: [project, summary]
const nodes = {
  R1: ['AUTH', 'Rate limiter rewrite'],
  W1: ['WEB', 'Checkout API client migration'],
  P1: ['PAY', 'Payment retry service refactor'],
  M1: ['MOBILE', 'Login flow token handling'],
  M2: ['MOBILE', 'Checkout screen rebuild'],
  M3: ['MOBILE', 'Order history sync'],
  W2: ['WEB', 'Invoice page redesign'],
  R2: ['PAY', 'Ledger reconciliation job'],
  W3: ['WEB', 'Refund status banner'],
  W4: ['WEB', 'Receipts export'],
  D1: ['AUTH', 'Rotate signing keys (will be Done)'],
  W5: ['WEB', 'Session timeout copy update'],
  C1: ['MOBILE', 'Push notification service'],
  C2: ['WEB', 'Notification preferences page'],
};
const noise = [
  ['PAY','Update tax rounding rules'],['PAY','Add currency symbol for INR'],['PAY','Fix typo in refund email'],
  ['PAY','Upgrade payment SDK'],['PAY','Audit log for refunds'],['PAY','Add webhook retry metrics'],
  ['AUTH','Add MFA reminder email'],['AUTH','Password policy copy'],['AUTH','Session cleanup cron'],
  ['AUTH','Audit failed logins'],['AUTH','SSO docs update'],['AUTH','Remove legacy login route'],
  ['WEB','Footer links update'],['WEB','Cookie banner text'],['WEB','Improve 404 page'],
  ['WEB','Lazy load product images'],['WEB','Accessibility pass on forms'],['WEB','Dark mode toggle'],
  ['MOBILE','Update app icon'],['MOBILE','Fix keyboard overlap on login'],['MOBILE','Crash on rotate'],
  ['MOBILE','Offline banner'],['MOBILE','Update onboarding screens'],['MOBILE','Add haptics on payment'],
];
// [blocker, blocked]
const links = [
  ['R1','W1'],['R1','P1'],['R1','M1'],
  ['W1','M2'],['W1','M3'],
  ['P1','W2'],['P1','M2'],        // M2 has two blockers (diamond)
  ['R2','W3'],['R2','W4'],
  ['D1','W5'],                     // D1 gets resolved, so W5 is not blocked
  ['C1','C2'],['C2','C1'],        // cycle
];

const keys = {};

async function createIssue(project, summary) {
  const r = await jira('/rest/api/3/issue', 'POST', {
    fields: { project: { key: project }, summary, issuetype: { name: 'Task' } },
  });
  await sleep(250);
  return r.key;
}

// POST creates a link; we detect which direction means "blocker blocks blocked".
let flip = false;
async function link(blocker, blocked) {
  const [a, b] = flip ? [blocked, blocker] : [blocker, blocked];
  await jira('/rest/api/3/issueLink', 'POST', {
    type: { name: 'Blocks' }, inwardIssue: { key: a }, outwardIssue: { key: b },
  });
  await sleep(250);
}
async function blocksDirectionOk(blocker, blocked) {
  const i = await jira(`/rest/api/3/issue/${blocker}?fields=issuelinks`);
  return i.fields.issuelinks.some((l) => l.outwardIssue && l.outwardIssue.key === blocked);
}

async function main() {
  for (const [name, [p, s]] of Object.entries(nodes)) {
    keys[name] = await createIssue(p, s);
    console.log('created', name, keys[name]);
  }
  for (const [p, s] of noise) { const k = await createIssue(p, s); console.log('noise', k); }

  // Verify link direction with the first link, flip if needed
  const [b0, d0] = links[0];
  await link(keys[b0], keys[d0]);
  if (!(await blocksDirectionOk(keys[b0], keys[d0]))) {
    console.log('Direction was reversed. Deleting and flipping.');
    const issue = await jira(`/rest/api/3/issue/${keys[b0]}?fields=issuelinks`);
    for (const l of issue.fields.issuelinks) await jira(`/rest/api/3/issueLink/${l.id}`, 'DELETE');
    flip = true;
    await link(keys[b0], keys[d0]);
  }
  for (const [b, d] of links.slice(1)) await link(keys[b], keys[d]);
  console.log('links done');

  // Resolve D1
  const t = await jira(`/rest/api/3/issue/${keys.D1}/transitions`);
  const done = t.transitions.find((x) => x.to.statusCategory.key === 'done');
  if (done) {
    await jira(`/rest/api/3/issue/${keys.D1}/transitions`, 'POST', { transition: { id: done.id } });
    console.log('resolved', keys.D1);
  } else console.log('No Done transition found, resolve D1 manually:', keys.D1);
  console.log('Done. Keys:', keys);
}
main().catch((e) => { console.error(e.message); process.exit(1); });