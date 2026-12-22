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
async function moveTo(key, category) {
  const t = await jira(`/rest/api/3/issue/${key}/transitions`);
  const tr = t.transitions.find((x) => x.to.statusCategory.key === category);
  if (tr) await jira(`/rest/api/3/issue/${key}/transitions`, 'POST', { transition: { id: tr.id } });
}

const projects = ['PAY', 'AUTH', 'WEB', 'MOBILE'];
const topics = {
  PAY: ['invoice export', 'refund email', 'tax rounding', 'payout report', 'card tokenization', 'webhook logging', 'fraud rule tweak', 'currency display'],
  AUTH: ['password reset copy', 'MFA prompt', 'session cleanup', 'login audit log', 'SSO docs', 'token expiry banner', 'lockout message', 'role mapping'],
  WEB: ['footer links', 'cart badge', 'search filters', 'image lazy load', 'form validation', 'dark mode', 'order tracking page', 'cookie banner'],
  MOBILE: ['splash screen', 'push opt-in', 'biometric prompt', 'offline banner', 'crash on rotate', 'onboarding text', 'deep link handling', 'app icon'],
};
const verbs = ['Fix', 'Update', 'Improve', 'Add tests for', 'Review', 'Document'];

async function main() {
  let n = 0;
  for (const p of projects) {
    for (let i = 0; i < 18; i++) {
      const summary = `${verbs[i % verbs.length]} ${topics[p][i % topics[p].length]}${i >= 8 ? ' (v' + (Math.floor(i / 8) + 1) + ')' : ''}`;
      const r = await jira('/rest/api/3/issue', 'POST', { fields: { project: { key: p }, summary, issuetype: { name: 'Task' } } });
      if (i % 6 === 1) await moveTo(r.key, 'indeterminate');   // ~3 per project in progress
      if (i % 6 === 4) await moveTo(r.key, 'done');            // ~3 per project done
      n++;
    }
  }
  console.log('created', n, 'unlinked tickets');
}
main().catch((e) => { console.error(e.message); process.exit(1); });