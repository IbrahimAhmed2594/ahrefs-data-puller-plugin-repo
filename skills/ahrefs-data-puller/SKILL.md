---
name: ahrefs-data-puller
description: Collect Ahrefs audit data for one client domain using the local Playwright Ahrefs Data Puller project. Use when Codex needs to authenticate with Ahrefs via regular Chrome/CDP, capture Ahrefs Site Explorer, Site Audit, Rank Tracker, and GSC report URLs, collect screenshots, scrape visible tables, download available exports, reconcile CSV/XLSX/ZIP files, and produce JSON plus SQLite output for dashboard/reporting work.
---

# Ahrefs Data Puller

Use the local project at:

```text
C:\Users\Dell\ahrefs-data-puller
/mnt/c/Users/Dell/ahrefs-data-puller
```

Run browser automation from **Windows PowerShell** when connecting to regular Chrome over CDP. Use WSL/bash for code edits and file inspection, but run Chrome-attached Playwright commands through `powershell.exe` so Chrome and Node are on the same Windows side.

## Workflow

For the full repeatable workflow, read [workflow.md](references/workflow.md).

Default sequence:

1. Verify the project:

```bash
cd /mnt/c/Users/Dell/ahrefs-data-puller
npm run check
```

2. Start regular Chrome with CDP from Windows PowerShell:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; npm run start-chrome-debug"
```

3. Have the user log into Ahrefs in that Chrome window if needed, then navigate to the target client's Site Explorer Overview page.

4. Capture the current overview URL:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/capture-current-url.ts --id site-explorer-overview --cdp-url http://127.0.0.1:9222"
```

5. Discover all Ahrefs sidebar URLs and fill `config/urls.json`:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/discover-nav.ts --domain <domain> --cdp-url http://127.0.0.1:9222"
node --import tsx src/fill-discovered-urls.ts --domain <domain>
```

6. Collect the full dataset:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/collect.ts --domain <domain> --cdp-url http://127.0.0.1:9222"
```

7. Run the targeted export pass for pages with secondary export modals:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/export-visible.ts --domain <domain> --cdp-url http://127.0.0.1:9222 --only site-audit-bulk-export,site-audit-overview,site-audit-reports,site-explorer-calendar"
node --import tsx src/reconcile-exports.ts --domain <domain>
```

8. Verify `data/<domain>/collection-summary.json`, `checkpoints.json`, screenshots, scraped JSON, exports, and `ahrefs.sqlite`.

## Guardrails

- Do not attempt to bypass CAPTCHA, Cloudflare, access-denied, or bot challenges. Use regular Chrome/CDP and manual login when needed.
- Do not overwrite another client's data. Use one `--domain` per run.
- Preserve raw Ahrefs exports exactly as downloaded.
- Treat all Ahrefs output as client-sensitive.
