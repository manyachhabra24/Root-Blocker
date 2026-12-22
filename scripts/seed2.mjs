const BASE = 'https://one-atlas-u5r0j.atlassian.net';
const EMAIL = process.env.JIRA_EMAIL, TOKEN = process.env.JIRA_TOKEN;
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
  await sleep(250);
  return text ? JSON.parse(text) : null;
}
const create = async (project, summary) =>
  (await jira('/rest/api/3/issue', 'POST', { fields: { project: { key: project }, summary, issuetype: { name: 'Task' } } })).key;

async function moveTo(key, category) { // 'new' | 'indeterminate' | 'done'
  const t = await jira(`/rest/api/3/issue/${key}/transitions`);
  const tr = t.transitions.find((x) => x.to.statusCategory.key === category);
  if (!tr) { console.log(`No ${category} transition for ${key}, do it manually`); return; }
  await jira(`/rest/api/3/issue/${key}/transitions`, 'POST', { transition: { id: tr.id } });
}

let flip = false;
async function linkType(type, a, b) {
  await jira('/rest/api/3/issueLink', 'POST', { type: { name: type }, inwardIssue: { key: a }, outwardIssue: { key: b } });
}
async function blocks(blocker, blocked) {
  const [a, b] = flip ? [blocked, blocker] : [blocker, blocked];
  await linkType('Blocks', a, b);
}

const k = {};
const nodes = {
  E1: ['AUTH', 'OAuth provider migration', 'indeterminate'],
  E2: ['WEB', 'Login page SSO buttons', 'indeterminate'],
  E3: ['MOBILE', 'Mobile SSO deep links', null],
  E4: ['PAY', 'Saved cards re-auth flow', null],
  X1: ['AUTH', 'Remove old JWT library (Done)', 'done'],
  X2: ['WEB', 'Clean up auth error messages', null],
  X3: ['PAY', 'Deprecate v1 payment API (Done)', 'done'],
  X4: ['MOBILE', 'Update payment SDK calls', null],
  DUP1: ['MOBILE', 'SSO deep link fails on Android (duplicate)', null],
  RE1: ['WEB', 'Login page reopened after QA', 'reopen'],
};
const inProgressNoise = [['PAY','Refund webhook logging'],['AUTH','Session expiry banner'],['WEB','Cart badge count'],
  ['MOBILE','Biometric prompt text'],['WEB','Order status polling'],['PAY','Invoice PDF layout']];
const doneNoise = [['PAY','Fix rounding bug (Done)'],['AUTH','Reset email template (Done)'],['WEB','Fix broken footer link (Done)'],
  ['MOBILE','Splash screen update (Done)'],['WEB','Remove unused CSS (Done)'],['PAY','Update README (Done)']];

async function main() {
  for (const [n, [p, s, st]] of Object.entries(nodes)) {
    k[n] = await create(p, s);
    if (st === 'indeterminate' || st === 'done') await moveTo(k[n], st);
    if (st === 'reopen') { await moveTo(k[n], 'done'); await moveTo(k[n], 'indeterminate'); } // reopened now
    console.log(n, k[n]);
  }
  for (const [p, s] of inProgressNoise) { const x = await create(p, s); await moveTo(x, 'indeterminate'); }
  for (const [p, s] of doneNoise) { const x = await create(p, s); await moveTo(x, 'done'); }

  // detect Blocks direction with the first link
  await blocks(k.E1, k.E2);
  const chk = await jira(`/rest/api/3/issue/${k.E1}?fields=issuelinks`);
  if (!chk.fields.issuelinks.some((l) => l.outwardIssue && l.outwardIssue.key === k.E2)) {
    for (const l of chk.fields.issuelinks) await jira(`/rest/api/3/issueLink/${l.id}`, 'DELETE');
    flip = true; await blocks(k.E1, k.E2);
  }
  await blocks(k.E1, k.E3); await blocks(k.E1, k.X4); await blocks(k.E2, k.E4);
  await blocks(k.X1, k.X2); await blocks(k.X3, k.X4);          // Done blockers: must be ignored
  await linkType('Relates', k.E2, k.E3);                       // must be ignored
  await linkType('Duplicate', k.DUP1, k.E3);                   // must be ignored
  await linkType('Relates', k.E4, k.RE1);                      // must be ignored
  console.log('Done', k);
}
main().catch((e) => { console.error(e.message); process.exit(1); });