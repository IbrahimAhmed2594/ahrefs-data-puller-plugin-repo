#!/usr/bin/env bash
set -Eeuo pipefail

PLUGIN_NAME="ahrefs-data-puller"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
PLUGIN_DIR="${AHREFS_PLUGIN_DIR:-$HOME/plugins/$PLUGIN_NAME}"
AUTOMATION_DIR="${AHREFS_DATA_PULLER_HOME:-$HOME/ahrefs-data-puller}"
CODEX_HOME="${CODEX_HOME:-$HOME/.codex}"
MARKETPLACE_PATH="${AHREFS_MARKETPLACE_PATH:-$HOME/.agents/plugins/marketplace.json}"
SKIP_NPM=0
SKIP_BROWSER=0
SKIP_MARKETPLACE=0
FORCE=0
TOTAL_STEPS=10
CURRENT_STEP=0
STEP_LABEL="startup"
LOG_FILE="${TMPDIR:-/tmp}/${PLUGIN_NAME}-install-$(date +%Y%m%d-%H%M%S).log"

usage() {
  cat <<USAGE
Install the Ahrefs Data Puller Codex plugin, skill, and bundled Playwright automation.

Usage:
  bash install.sh [options]

Options:
  --plugin-dir PATH        Plugin install directory.
                           Default: $HOME/plugins/$PLUGIN_NAME
  --automation-dir PATH    Automation project install directory.
                           Default: $HOME/ahrefs-data-puller
  --codex-home PATH        Codex home directory.
                           Default: $HOME/.codex
  --marketplace-path PATH  Local plugin marketplace JSON path.
                           Default: $HOME/.agents/plugins/marketplace.json
  --skip-npm              Copy files but skip npm install.
  --skip-browser          Skip npx playwright install chromium.
  --skip-marketplace      Do not create/update marketplace.json.
  --force                 Replace blocking files when a directory is expected.
  --help                  Show this help.

Environment overrides:
  AHREFS_PLUGIN_DIR
  AHREFS_DATA_PULLER_HOME
  CODEX_HOME
  AHREFS_MARKETPLACE_PATH

After install, ask Codex to use the ahrefs-data-puller skill.
USAGE
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --plugin-dir)
      PLUGIN_DIR="${2:?Missing value for --plugin-dir}"
      shift 2
      ;;
    --automation-dir)
      AUTOMATION_DIR="${2:?Missing value for --automation-dir}"
      shift 2
      ;;
    --codex-home)
      CODEX_HOME="${2:?Missing value for --codex-home}"
      shift 2
      ;;
    --marketplace-path)
      MARKETPLACE_PATH="${2:?Missing value for --marketplace-path}"
      shift 2
      ;;
    --skip-npm)
      SKIP_NPM=1
      shift
      ;;
    --skip-browser)
      SKIP_BROWSER=1
      shift
      ;;
    --skip-marketplace)
      SKIP_MARKETPLACE=1
      shift
      ;;
    --force)
      FORCE=1
      shift
      ;;
    --help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

SKILL_DEST="$CODEX_HOME/skills/$PLUGIN_NAME"
mkdir -p "$(dirname "$LOG_FILE")"
: > "$LOG_FILE"

on_error() {
  local status=$?
  local line="$1"
  local command="$2"
  {
    echo
    echo "FAILED"
    echo "Step: $STEP_LABEL"
    echo "Line: $line"
    echo "Exit: $status"
    echo "Command: $command"
  } >> "$LOG_FILE"

  echo
  echo "Install failed."
  echo "Step: $STEP_LABEL"
  echo "Exit code: $status"
  echo "Log: $LOG_FILE"
  exit "$status"
}

trap 'on_error "$LINENO" "$BASH_COMMAND"' ERR

log() {
  printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >> "$LOG_FILE"
}

progress() {
  CURRENT_STEP=$((CURRENT_STEP + 1))
  STEP_LABEL="$1"
  local width=28
  local filled=$((CURRENT_STEP * width / TOTAL_STEPS))
  local empty=$((width - filled))
  local full=""
  local rest=""
  printf -v full '%*s' "$filled" ''
  printf -v rest '%*s' "$empty" ''
  full="${full// /#}"
  rest="${rest// /-}"
  printf '[%s%s] %2d/%d %s\n' "$full" "$rest" "$CURRENT_STEP" "$TOTAL_STEPS" "$STEP_LABEL"
  log "STEP $CURRENT_STEP/$TOTAL_STEPS $STEP_LABEL"
}

run_logged() {
  log "RUN $*"
  "$@" >> "$LOG_FILE" 2>&1
}

ensure_dir() {
  local target="$1"
  if [[ -e "$target" && ! -d "$target" ]]; then
    if [[ "$FORCE" -eq 1 ]]; then
      rm -f "$target"
    else
      echo "Expected directory but found file: $target" >&2
      echo "Rerun with --force to replace that file." >&2
      return 1
    fi
  fi
  mkdir -p "$target"
}

need_cmds() {
  local missing=()
  local cmd
  for cmd in "$@"; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
      missing+=("$cmd")
    fi
  done

  if [[ "${#missing[@]}" -gt 0 ]]; then
    echo "Missing required command(s): ${missing[*]}" >&2
    echo "Install Node.js/npm and retry. On Linux, also ensure tar is installed." >&2
    return 1
  fi
}

copy_automation() {
  ensure_dir "$AUTOMATION_DIR"
  (
    cd "$REPO_DIR/automation"
    tar \
      --exclude='./node_modules' \
      --exclude='./data' \
      --exclude='./.auth' \
      --exclude='./config/urls.json' \
      --exclude='./playwright-report' \
      --exclude='./test-results' \
      -cf - .
  ) | (
    cd "$AUTOMATION_DIR"
    tar -xf -
  )
}

update_marketplace() {
  ensure_dir "$(dirname "$MARKETPLACE_PATH")"
  MARKETPLACE_PATH="$MARKETPLACE_PATH" PLUGIN_DIR="$PLUGIN_DIR" PLUGIN_NAME="$PLUGIN_NAME" node <<'NODE'
const fs = require('node:fs');
const path = require('node:path');

const marketplacePath = process.env.MARKETPLACE_PATH;
const pluginDir = path.resolve(process.env.PLUGIN_DIR);
const pluginName = process.env.PLUGIN_NAME;
const homeDir = process.env.HOME ? path.resolve(process.env.HOME) : undefined;
const sourcePath = homeDir && (pluginDir === homeDir || pluginDir.startsWith(homeDir + path.sep))
  ? './' + path.relative(homeDir, pluginDir).split(path.sep).join('/')
  : pluginDir;

let marketplace = {};
if (fs.existsSync(marketplacePath)) {
  marketplace = JSON.parse(fs.readFileSync(marketplacePath, 'utf8'));
}

if (!marketplace.name) marketplace.name = 'local-codex-plugins';
if (!marketplace.interface) {
  marketplace.interface = { displayName: 'Local Codex Plugins' };
}

const plugins = Array.isArray(marketplace.plugins) ? marketplace.plugins : [];
marketplace.plugins = plugins.filter((plugin) => plugin && plugin.name !== pluginName);
marketplace.plugins.push({
  name: pluginName,
  source: {
    source: 'local',
    path: sourcePath
  },
  policy: {
    installation: 'AVAILABLE',
    authentication: 'ON_INSTALL'
  },
  category: 'Productivity'
});

fs.writeFileSync(marketplacePath, JSON.stringify(marketplace, null, 2) + '\n');
NODE
}

progress "Validate source files"
[[ -f "$REPO_DIR/.codex-plugin/plugin.json" ]]
[[ -f "$REPO_DIR/skills/$PLUGIN_NAME/SKILL.md" ]]
[[ -f "$REPO_DIR/automation/package.json" ]]
[[ -f "$REPO_DIR/automation/package-lock.json" ]]

progress "Check required commands"
need_cmds node npm tar

progress "Create install directories"
ensure_dir "$PLUGIN_DIR"
ensure_dir "$SKILL_DEST"
ensure_dir "$AUTOMATION_DIR"

progress "Install plugin files"
run_logged cp -R "$REPO_DIR/.codex-plugin" "$PLUGIN_DIR/"
run_logged cp -R "$REPO_DIR/skills" "$PLUGIN_DIR/"
run_logged cp "$REPO_DIR/README.md" "$PLUGIN_DIR/README.md"
run_logged cp "$REPO_DIR/install.sh" "$PLUGIN_DIR/install.sh"

progress "Install Codex skill"
run_logged cp -R "$REPO_DIR/skills/$PLUGIN_NAME/." "$SKILL_DEST/"

progress "Install automation project"
copy_automation >> "$LOG_FILE" 2>&1

progress "Install npm dependencies"
if [[ "$SKIP_NPM" -eq 1 ]]; then
  log "Skipped npm install"
else
  (cd "$AUTOMATION_DIR" && npm install) >> "$LOG_FILE" 2>&1
fi

progress "Install Playwright Chromium"
if [[ "$SKIP_BROWSER" -eq 1 ]]; then
  log "Skipped Playwright browser install"
else
  (cd "$AUTOMATION_DIR" && npx playwright install chromium) >> "$LOG_FILE" 2>&1
fi

progress "Register local plugin"
if [[ "$SKIP_MARKETPLACE" -eq 1 ]]; then
  log "Skipped marketplace update"
else
  update_marketplace >> "$LOG_FILE" 2>&1
fi

progress "Validate installation"
[[ -f "$PLUGIN_DIR/.codex-plugin/plugin.json" ]]
[[ -f "$SKILL_DEST/SKILL.md" ]]
[[ -f "$AUTOMATION_DIR/package.json" ]]
if [[ -d "$AUTOMATION_DIR/node_modules" ]]; then
  (cd "$AUTOMATION_DIR" && npm run check) >> "$LOG_FILE" 2>&1
else
  log "Skipped npm run check because node_modules is not present"
fi

echo
echo "Install complete."
echo "Plugin: $PLUGIN_DIR"
echo "Skill: $SKILL_DEST"
echo "Automation: $AUTOMATION_DIR"
if [[ "$SKIP_MARKETPLACE" -eq 0 ]]; then
  echo "Marketplace: $MARKETPLACE_PATH"
fi
echo "Log: $LOG_FILE"
echo
echo "Next check:"
echo "  cd \"$AUTOMATION_DIR\" && npm run check"
