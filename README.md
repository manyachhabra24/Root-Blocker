# Root Blocker

A Jira Cloud app built on **Atlassian Forge** that maps explicit `"blocks"` links across projects to surface root blockers and circular dependencies—paired with **Root Blocker Assistant**, a custom Rovo agent powered by the same deterministic dependency graph engine.

## Features
- **Root Blocker Dashboard (Global Page):**
  - Scans accessible open issues (`statusCategory != Done ORDER BY updated DESC`) using explicit `"blocks"` links.
  - Ranks root blockers by total open downstream impact across projects.
  - Detects and flags circular dependencies (e.g., `WEB-7` and `MOBILE-6`).
  - Runs direct **What if** simulations to see what immediately unblocks when a ticket is resolved.
  - Expandable downstream ticket lists and a guided empty state for fresh workspaces.
- **Root Blocker Assistant (Custom Rovo Agent):**
  - `get-root-blockers` — ranks root blockers, surfaces cycles, and outputs a concise 5-line standup brief.
  - `why-blocked` — traces the shortest upstream blocking chain for any ticket (e.g., `PAY-1 → AUTH-1 → WEB-1 → MOBILE-1`).
  - `what-if-resolved` — compares direct unblocking impact to help decide what to fix first.

## Architecture
- `src/graph.js` — Deterministic directed graph engine (transitive downstream reach, shortest upstream paths, cycle detection).
- `src/index.js` — Forge backend resolvers and Rovo agent actions using `@forge/api` (`read:jira-work`).
- `static/hello-world/src/App.js` — React frontend styled with Atlassian design tokens via `@forge/bridge`.
- `manifest.yml` — Forge app configuration, Jira global page module, and custom `rovo:agent` actions.

## Setup & Deployment
```bash
# Install dependencies
npm install
cd static/hello-world && npm install && cd ../..

# Build frontend
cd static/hello-world && npm run build && cd ../..

# Deploy and install
forge deploy -e production
forge install
