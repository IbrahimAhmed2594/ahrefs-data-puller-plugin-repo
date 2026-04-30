---
name: ahrefs-data-puller
description: Collect Ahrefs audit data for one client domain using the bundled Playwright Ahrefs Data Puller automation. Use when Codex needs to authenticate with Ahrefs via regular Chrome/CDP, capture Ahrefs Site Explorer, Site Audit, Rank Tracker, and GSC report URLs, collect screenshots, scrape visible tables, download available exports, reconcile CSV/XLSX/ZIP files, and produce JSON plus SQLite output for dashboard/reporting work.
---

# Ahrefs Data Puller

Use the installed automation project path from `AHREFS_DATA_PULLER_HOME`; if unset, default to:

```bash
${HOME}/ahrefs-data-puller
```

Run browser automation from the same OS session as Chrome. On Windows/WSL setups, prefer running Playwright commands from Windows PowerShell so Chrome and Node are both on Windows. On Linux servers, use the installed Playwright Chromium or a reachable Chrome CDP endpoint.

## Workflow

For the full repeatable workflow, read [workflow.md](references/workflow.md).

Default sequence:

1. Set the automation directory:

```bash
export AHREFS_DATA_PULLER_HOME="${AHREFS_DATA_PULLER_HOME:-$HOME/ahrefs-data-puller}"
cd "$AHREFS_DATA_PULLER_HOME"
npm run check
```

2. Start regular Chrome with CDP when interactive login is needed:

```bash
npm run start-chrome-debug
```

3. Have the user log into Ahrefs in that Chrome window if needed, then navigate to the target client's Site Explorer Overview page.

4. Capture the current overview URL:

```bash
node --import tsx src/capture-current-url.ts --id site-explorer-overview --cdp-url http://127.0.0.1:9222
```

5. Discover all Ahrefs sidebar URLs and fill `config/urls.json`:

```bash
node --import tsx src/discover-nav.ts --domain <domain> --cdp-url http://127.0.0.1:9222
node --import tsx src/fill-discovered-urls.ts --domain <domain>
```

6. Collect the full dataset:

```bash
node --import tsx src/collect.ts --domain <domain> --cdp-url http://127.0.0.1:9222
```

7. Run the targeted export pass for pages with secondary export modals:

```bash
node --import tsx src/export-visible.ts --domain <domain> --cdp-url http://127.0.0.1:9222 --only site-audit-bulk-export,site-audit-overview,site-audit-reports,site-explorer-calendar
node --import tsx src/reconcile-exports.ts --domain <domain>
```

8. Verify `data/<domain>/collection-summary.json`, `checkpoints.json`, screenshots, scraped JSON, exports, and `ahrefs.sqlite`.

## Guardrails

- Do not attempt to bypass CAPTCHA, Cloudflare, access-denied, or bot challenges. Use regular Chrome/CDP and manual login when needed.
- Do not overwrite another client's data. Use one `--domain` per run.
- Preserve raw Ahrefs exports exactly as downloaded.
- Treat all Ahrefs output as client-sensitive.
