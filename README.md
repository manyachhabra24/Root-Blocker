# Root Blocker

A Jira Cloud app built on **Atlassian Forge** that maps explicit `"blocks"` links across projects to surface root blockers and circular dependencies—paired with **Root Blocker Assistant**, a custom Rovo agent powered by the same deterministic dependency graph engine.
Try it at : https://developer.atlassian.com/console/install/f69728d5-3f31-4781-be42-afef8a3438ac?signature=AYABeKcyePN4AUPmhn404C9iFEsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBQpnastQwU%2FFGNOaTJWsNMQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDJEIfFptjUDDSFQEIAIBEIA7UGhgg7MmQaguaF7aSkdHs9tjWTz4%2B5aC2yYI73W%2FZmdpFrea1ChRWTi6QeyC%2FEkFH7zWTPXXsdQDj%2BMAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEmKDvQJmgwPjeERzuxRbkZAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMctNLpjsC4%2FYk9bd6AgEQgDv%2Bo1Pxa5D6rcomRnwIwnfgpSsvVb%2BFw07IVNzUv3Gskx1uaFnkg2lJz96L5ujdZ1zQjwb3bP8Sc9pA2gAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATFFEdp4JhZKGyEHSXjb0pQAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAytJwI1P7Jv8oen%2F0UCARCAO9K7p1vMRsgrgeLL1ll39NZZkNyR89%2Ba2wHHU0R%2FnSGkCgpuxixONz71vpy6nkfSnpvN7e%2BnrHrXhTI3AgAAAAAMAAAQAAAAAAAAAAAAAAAAAB6aOI3VZHk5anaU6f8ZSw7%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLuSyZgehXF%2Ftwx5NNfWjNMWMVQABUyDmZJd88FtxkQ24Ifuvwt0E6E7nRNZfNvLeicnALH%2BYBmwhPpNqstf8rNgN0%3D&product=jira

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
