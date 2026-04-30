# Ahrefs Data Puller Workflow

## Output Layout

Each client run writes to:

```text
C:\Users\Dell\ahrefs-data-puller\data\<domain>\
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

## Project Commands

Run from `/mnt/c/Users/Dell/ahrefs-data-puller` or `C:\Users\Dell\ahrefs-data-puller`.

```bash
npm run check
node --import tsx src/list-routes.ts
node --import tsx src/fill-discovered-urls.ts --domain <domain>
node --import tsx src/reconcile-exports.ts --domain <domain>
```

Run CDP/browser commands through Windows PowerShell:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; npm run start-chrome-debug"
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/capture-current-url.ts --id site-explorer-overview --cdp-url http://127.0.0.1:9222"
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/discover-nav.ts --domain <domain> --cdp-url http://127.0.0.1:9222"
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/collect.ts --domain <domain> --cdp-url http://127.0.0.1:9222"
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/export-visible.ts --domain <domain> --cdp-url http://127.0.0.1:9222 --only site-audit-bulk-export,site-audit-overview,site-audit-reports,site-explorer-calendar"
```

## Normal Run Procedure

1. Check `netstat` for an existing Chrome debug port:

```bash
powershell.exe -NoProfile -Command "netstat -ano | Select-String ':9222'"
```

2. If no usable debug Chrome exists, start one:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; npm run start-chrome-debug"
```

3. Verify Playwright can attach:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx -e \"import { chromium } from '@playwright/test'; const browser = await chromium.connectOverCDP('http://127.0.0.1:9222'); console.log('connected', browser.contexts().length); await browser.close();\""
```

4. Ask the user to log into Ahrefs and navigate to the target client's Site Explorer Overview page if not already authenticated.

5. Capture the overview URL, discover navigation, fill URLs, and list missing routes:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/capture-current-url.ts --id site-explorer-overview --cdp-url http://127.0.0.1:9222"
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/discover-nav.ts --domain <domain> --cdp-url http://127.0.0.1:9222"
node --import tsx src/fill-discovered-urls.ts --domain <domain>
node --import tsx src/list-routes.ts
```

6. Run the collector. It resumes from `checkpoints.json` and skips completed routes unless `--force` is passed:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/collect.ts --domain <domain> --cdp-url http://127.0.0.1:9222"
```

7. Run targeted exports and reconcile:

```bash
powershell.exe -NoProfile -Command "Set-Location 'C:\Users\Dell\ahrefs-data-puller'; node --import tsx src/export-visible.ts --domain <domain> --cdp-url http://127.0.0.1:9222 --only site-audit-bulk-export,site-audit-overview,site-audit-reports,site-explorer-calendar"
node --import tsx src/reconcile-exports.ts --domain <domain>
```

8. Create or refresh a summary:

```bash
node - <<'NODE'
const fs=require('fs'); const path=require('path'); const domain=process.argv[1] || '<domain>'; const root=`data/${domain}`;
function walk(d){let out=[]; for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name); if(e.isDirectory()) out=out.concat(walk(p)); else out.push(p);} return out;}
const cp=JSON.parse(fs.readFileSync(path.join(root,'checkpoints.json'),'utf8'));
const routeStatuses=Object.values(cp.routes).reduce((a,r)=>{a[r.status]=(a[r.status]||0)+1; return a;},{});
const metadata=walk(root).filter(p=>path.basename(p)==='metadata.json').map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
const exportStatuses=metadata.reduce((a,m)=>{const s=m.exportResult?.status||'unknown'; a[s]=(a[s]||0)+1; return a;},{});
const actualExports=walk(path.join(root,'exports')).filter(p=>/\.(csv|xlsx|xls|zip|jsonl)$/i.test(p));
const summary={domain, generatedAt:new Date().toISOString(), routeStatuses, routeCount:Object.keys(cp.routes).length, metadataCount:metadata.length, scrapedCount:walk(path.join(root,'scraped')).filter(p=>p.endsWith('.json')).length, screenshotCount:walk(path.join(root,'screenshots')).filter(p=>/\.png$/i.test(p)).length, actualExportFileCount:actualExports.length, exportStatuses, sqlitePath:path.resolve(path.join(root,'ahrefs.sqlite')), outputRoot:path.resolve(root)};
fs.writeFileSync(path.join(root,'collection-summary.json'), JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
NODE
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
const SQL=await initSqlJs();
const db=new SQL.Database(fs.readFileSync('data/<domain>/ahrefs.sqlite'));
console.log(JSON.stringify(db.exec('select section, count(*) as count from route_collections group by section order by section'), null, 2));
console.log(JSON.stringify(db.exec(`select json_extract(export_result_json, '$.status') as status, count(*) as count from route_collections group by status`), null, 2));
db.close();
NODE
```

## Known Ahrefs Behaviors

- Playwright Chrome for Testing may get stuck in Cloudflare verification. Prefer regular installed Chrome via CDP.
- Some Ahrefs pages expose export text but require a modal confirmation. Use `export-visible.ts` for the export-heavy pages.
- Some controls may be disabled because no data exists for that export.
- `collect.ts` handles screenshots, scraping, metadata, SQLite, checkpoints, and ordinary export detection.
- `reconcile-exports.ts` updates metadata and SQLite after Chrome finishes delayed downloads.
