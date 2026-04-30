# Ahrefs Data Puller Workflow

## Paths

The installer copies the bundled automation to:

```bash
${AHREFS_DATA_PULLER_HOME:-$HOME/ahrefs-data-puller}
```

Each client run writes to:

```text
<automation-dir>/data/<domain>/
```

Key files and folders:

- `collection-summary.json`: final counts and key paths
- `ahrefs.sqlite`: SQLite database with one row per collected route
- `checkpoints.json`: route completion status for resume
- `manifest.json`: run metadata
- `logs/run.log`: JSONL route start/fail/complete log
- `screenshots/<section>/<route-id>/`: full-page and viewport screenshots
- `scraped/<section>/<route-id>.json`: visible tables, grids, and sampled page text
- `exports/<section>/<route-id>/`: raw CSV/XLSX/ZIP exports plus targeted export summaries

## Normal Run Procedure

Run from the automation directory:

```bash
export AHREFS_DATA_PULLER_HOME="${AHREFS_DATA_PULLER_HOME:-$HOME/ahrefs-data-puller}"
cd "$AHREFS_DATA_PULLER_HOME"
npm run check
```

If using regular Chrome/CDP, start Chrome:

```bash
npm run start-chrome-debug
```

If Chrome is installed in a custom location, set `CHROME_PATH` or pass `--chrome-path`.

On WSL with Windows Chrome, run the same Node commands from Windows PowerShell in the automation directory. Use `wslpath -w "$AHREFS_DATA_PULLER_HOME"` to convert a WSL path when needed.

Verify Playwright can attach:

```bash
node --import tsx -e "import { chromium } from '@playwright/test'; const browser = await chromium.connectOverCDP('http://127.0.0.1:9222'); console.log('connected', browser.contexts().length); await browser.close();"
```

Ask the user to log into Ahrefs and navigate to the target client's Site Explorer Overview page if not already authenticated.

Capture the overview URL, discover navigation, fill URLs, and list missing routes:

```bash
node --import tsx src/capture-current-url.ts --id site-explorer-overview --cdp-url http://127.0.0.1:9222
node --import tsx src/discover-nav.ts --domain <domain> --cdp-url http://127.0.0.1:9222
node --import tsx src/fill-discovered-urls.ts --domain <domain>
node --import tsx src/list-routes.ts
```

Run the collector. It resumes from `checkpoints.json` and skips completed routes unless `--force` is passed:

```bash
node --import tsx src/collect.ts --domain <domain> --cdp-url http://127.0.0.1:9222
```

Run targeted exports and reconcile:

```bash
node --import tsx src/export-visible.ts --domain <domain> --cdp-url http://127.0.0.1:9222 --only site-audit-bulk-export,site-audit-overview,site-audit-reports,site-explorer-calendar
node --import tsx src/reconcile-exports.ts --domain <domain>
```

## Verification

Use these checks before final handoff:

```bash
cat data/<domain>/collection-summary.json
node -e "const cp=require('./data/<domain>/checkpoints.json'); const counts={}; for (const r of Object.values(cp.routes)) counts[r.status]=(counts[r.status]||0)+1; console.log(counts)"
find data/<domain>/screenshots -type f | wc -l
find data/<domain>/scraped -type f | wc -l
find data/<domain>/exports -type f | grep -E '\.(csv|xlsx|xls|zip|jsonl)$' | wc -l
```

Check SQLite:

```bash
node --input-type=module - <<'NODE'
import fs from 'node:fs';
import initSqlJs from 'sql.js';
const domain = process.env.AHREFS_DOMAIN || '<domain>';
const SQL=await initSqlJs();
const db=new SQL.Database(fs.readFileSync(`data/${domain}/ahrefs.sqlite`));
console.log(JSON.stringify(db.exec('select section, count(*) as count from route_collections group by section order by section'), null, 2));
console.log(JSON.stringify(db.exec(`select json_extract(export_result_json, '$.status') as status, count(*) as count from route_collections group by status`), null, 2));
db.close();
NODE
```

## Known Ahrefs Behaviors

- Playwright Chrome for Testing may get stuck in Cloudflare verification. Prefer regular installed Chrome via CDP for interactive login.
- Some Ahrefs pages expose export text but require a modal confirmation. Use `export-visible.ts` for the export-heavy pages.
- Some controls may be disabled because no data exists for that export.
- `collect.ts` handles screenshots, scraping, metadata, SQLite, checkpoints, and ordinary export detection.
- `reconcile-exports.ts` updates metadata and SQLite after Chrome finishes delayed downloads.
