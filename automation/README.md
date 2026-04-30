# Ahrefs Data Puller

Playwright automation for one-client Ahrefs audit data collection.

## What it saves

For each client/domain, the collector writes:

- raw Ahrefs downloads under `data/<domain>/exports/`
- visible table/card scrape snapshots under `data/<domain>/scraped/`
- full-page and top-to-bottom viewport screenshots under `data/<domain>/screenshots/<section>/<page>/`
- run metadata, retries, and checkpoint state under `data/<domain>/manifest.json` and `data/<domain>/logs/`

## Setup

```bash
npm install
npx playwright install chromium
```

## Login once

```bash
npm run login
```

Log into Ahrefs in the opened browser. When the terminal asks, press Enter after the account is fully logged in. The session is saved to `.auth/ahrefs.json`.

## Alternative: Use Regular Chrome

If Ahrefs/Cloudflare loops on the Playwright login browser, start a regular installed Chrome profile with remote debugging:

```bash
npm run start-chrome-debug
```

The launcher detects Chrome/Chromium on Windows, macOS, Linux, and WSL. If Chrome is installed in a custom location, use either:

```bash
CHROME_PATH=/path/to/chrome npm run start-chrome-debug
npm run start-chrome-debug -- --chrome-path /path/to/chrome --profile /path/to/profile
```

Log into Ahrefs in that Chrome window. Then run capture/collection with:

```bash
npm run capture-url -- --id site-explorer-overview --cdp-url http://127.0.0.1:9222
npm run collect -- --domain <client-domain> --cdp-url http://127.0.0.1:9222
```

## Capture Ahrefs URLs

The collector can run against URLs saved in `config/urls.json`. Start by listing all route IDs:

```bash
npm run list-routes
```

Then save each Ahrefs page URL:

```bash
npm run capture-url -- --id site-explorer-overview
```

Navigate the opened browser to the right Ahrefs page, then press Enter. The script saves that URL into `config/urls.json`.

If Chrome is already on the right page and you are using CDP mode, save the active Ahrefs tab directly:

```bash
npm run capture-current-url -- --id site-explorer-overview --cdp-url http://127.0.0.1:9222
```

## Run collection

```bash
npm run collect -- --domain <client-domain>
```

Useful flags:

```bash
npm run collect -- --domain <client-domain> --headed
npm run collect -- --domain <client-domain> --only site-explorer-overview
npm run collect -- --domain <client-domain> --force
```

## Blocking/CAPTCHA behavior

If Ahrefs shows a CAPTCHA, bot challenge, login wall, or access block, the script pauses and lets you resolve it manually in the browser. After you press Enter, it continues from the same checkpoint.
