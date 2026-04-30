# Ahrefs Data Puller Plugin

Shareable Codex plugin and bundled Playwright automation for collecting one-client Ahrefs audit data into screenshots, scraped JSON, raw exports, and SQLite output.

## Repository Layout

- `.codex-plugin/plugin.json`: Codex plugin metadata
- `skills/ahrefs-data-puller/`: Codex skill instructions and workflow reference
- `automation/`: Playwright automation project used by the skill
- `install.sh`: guided or unattended installer for another machine

The `main` branch preserves the original local plugin copy. The `global` branch is the portable branch intended for sharing.

## Install

From a clone of this repository:

```bash
bash install.sh
```

Default install locations:

- plugin: `$HOME/plugins/ahrefs-data-puller`
- skill: `${CODEX_HOME:-$HOME/.codex}/skills/ahrefs-data-puller`
- automation: `${AHREFS_DATA_PULLER_HOME:-$HOME/ahrefs-data-puller}`
- marketplace: `${AHREFS_MARKETPLACE_PATH:-$HOME/.agents/plugins/marketplace.json}`

Useful installer options:

```bash
bash install.sh --help
bash install.sh --automation-dir "$HOME/tools/ahrefs-data-puller"
bash install.sh --plugin-dir "$HOME/plugins/ahrefs-data-puller"
bash install.sh --skip-browser
bash install.sh --skip-marketplace
```

The installer checks for `node` and `npm`, copies plugin and skill files, installs automation dependencies, installs Playwright Chromium unless skipped, updates the local plugin marketplace, and prints a log path for diagnostics if a step fails.

## Use

After installing, ask Codex to use the `ahrefs-data-puller` skill. The core workflow is:

```bash
cd "${AHREFS_DATA_PULLER_HOME:-$HOME/ahrefs-data-puller}"
npm run check
npm run start-chrome-debug
```

Log into Ahrefs in the opened Chrome window, navigate to the client's Site Explorer Overview, then capture/discover/collect:

```bash
npm run capture-current-url -- --id site-explorer-overview --cdp-url http://127.0.0.1:9222
npm run discover-nav -- --domain <client-domain> --cdp-url http://127.0.0.1:9222
npm run fill-discovered-urls -- --domain <client-domain>
npm run collect -- --domain <client-domain> --cdp-url http://127.0.0.1:9222
```

Collected data is written under:

```text
<automation-dir>/data/<client-domain>/
```

## Portability Notes

- No client data, Ahrefs auth state, generated exports, screenshots, or `config/urls.json` should be committed.
- The Chrome debug launcher supports Windows, WSL, macOS, and Linux. Set `CHROME_PATH` or pass `--chrome-path` when Chrome is installed somewhere unusual.
- Keep one client domain per run so resume checkpoints and output folders stay clean.
