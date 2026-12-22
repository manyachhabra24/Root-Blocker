export function buildGraph(issues) {
  const open = new Map();
  for (const i of issues) {
    if (i.fields.status.statusCategory.key !== 'done') open.set(i.key, i);
  }
  const blocks = new Map();
  const blockedBy = new Map();
  for (const k of open.keys()) { blocks.set(k, new Set()); blockedBy.set(k, new Set()); }
  for (const i of open.values()) {
    for (const l of i.fields.issuelinks || []) {
      if (l.type.name !== 'Blocks' || !l.outwardIssue) continue;
      const to = l.outwardIssue.key;
      if (!open.has(to)) continue; // Done or outside the selected projects
      blocks.get(i.key).add(to);
      blockedBy.get(to).add(i.key);
    }
  }
  return { open, blocks, blockedBy };
}

function downstream(blocks, start) {
  const seen = new Set();
  const stack = [start];
  let cyclic = false;
  while (stack.length) {
    for (const n of blocks.get(stack.pop()) || []) {
      if (n === start) { cyclic = true; continue; }
      if (!seen.has(n)) { seen.add(n); stack.push(n); }
    }
  }
  return { seen, cyclic };
}

const brief = (i) => ({
  key: i.key,
  summary: i.fields.summary,
  status: i.fields.status.name,
  priority: i.fields.priority ? i.fields.priority.name : null,
  assignee: i.fields.assignee ? i.fields.assignee.displayName : null,
});

export function rootBlockers(issues) {
  const { open, blocks, blockedBy } = buildGraph(issues);
  const roots = [];
  const cycles = new Set();
  for (const k of open.keys()) {
    const { seen, cyclic } = downstream(blocks, k);
    if (cyclic) cycles.add(k);
    if (blocks.get(k).size > 0 && blockedBy.get(k).size === 0) {
      roots.push({
        ...brief(open.get(k)),
        count: seen.size,
        projects: [...new Set([k, ...seen].map((x) => x.split('-')[0]))],
        downstream: [...seen].map((x) => brief(open.get(x))),
      });
    }
  }
  roots.sort((a, b) => b.count - a.count);
  return { roots, cycles: [...cycles] };
}

export function whatIfResolved(issues, key) {
  const { blocks, blockedBy } = buildGraph(issues);
  const freed = [];
  const stillBlocked = [];
  for (const k of blocks.get(key) || []) {
    const rest = [...blockedBy.get(k)].filter((b) => b !== key);
    if (rest.length) stillBlocked.push({ key: k, remainingBlockers: rest });
    else freed.push(k);
  }
  return { freed, stillBlocked };
}
export function whyBlocked(issues, key) {
  const { open, blockedBy } = buildGraph(issues);
  if (!open.has(key)) return { error: `${key} is not an open issue in scope.` };

  // Walk upstream, remembering for each node the blocker we reached it from.
  const next = new Map(); // node -> the downstream node closer to `key`
  const queue = [key];
  const seen = new Set([key]);
  const roots = [];
  while (queue.length) {
    const cur = queue.shift();
    const ups = [...(blockedBy.get(cur) || [])];
    if (ups.length === 0 && cur !== key) roots.push(cur);
    for (const b of ups) {
      if (!seen.has(b)) { seen.add(b); next.set(b, cur); queue.push(b); }
    }
  }
  // Build chain strings root -> ... -> key
  const chains = roots.map((r) => {
    const path = [r];
    let n = r;
    while (next.has(n)) { n = next.get(n); path.push(n); }
    return path.join(' -> ');
  });
  return {
    issueKey: key,
    isBlocked: roots.length > 0,
    rootBlockers: roots,
    chains,                         // shortest chain from each root
    directBlockers: [...(blockedBy.get(key) || [])],
  };
}