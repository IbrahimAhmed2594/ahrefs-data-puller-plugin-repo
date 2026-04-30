import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "./cli.js";

const args = parseArgs();
const port = typeof args.port === "string" ? args.port : "9222";
const chromePath = findChromePath();
const profile = typeof args.profile === "string" ? args.profile : defaultProfilePath(chromePath);

if (!chromePath) {
  throw new Error([
    "Could not find Google Chrome or Chromium.",
    "Install Chrome/Chromium, set CHROME_PATH, or pass --chrome-path /path/to/chrome.",
    "Examples:",
    "  CHROME_PATH=/usr/bin/google-chrome npm run start-chrome-debug",
    "  npm run start-chrome-debug -- --chrome-path \"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome\""
  ].join("\n"));
}

const chromeArgs = [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--no-default-browser-check",
  "https://app.ahrefs.com/"
];

const child = spawn(chromePath, chromeArgs, {
  detached: true,
  stdio: "ignore"
});

child.unref();

console.log(`Chrome started with remote debugging on http://127.0.0.1:${port}`);
console.log(`Chrome: ${chromePath}`);
console.log(`Profile: ${profile}`);

function findChromePath(): string | undefined {
  const explicit = typeof args["chrome-path"] === "string" ? args["chrome-path"] : process.env.CHROME_PATH;
  if (explicit) return explicit;

  const candidates = chromeCandidates();
  return candidates.find((candidate) => {
    if (path.isAbsolute(candidate)) return fs.existsSync(candidate);
    return commandExists(candidate);
  });
}

function chromeCandidates(): string[] {
  if (process.platform === "darwin") {
    return [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
      "google-chrome",
      "chromium"
    ];
  }

  if (process.platform === "win32") {
    return [...chromeCandidatesFromRoots(windowsInstallRoots()), "chrome.exe"];
  }

  return [
    ...chromeCandidatesFromRoots(windowsInstallRoots().map(windowsPathToWslPath)),
    "google-chrome",
    "google-chrome-stable",
    "chromium",
    "chromium-browser"
  ];
}

function commandExists(command: string): boolean {
  const pathDirs = (process.env.PATH ?? "").split(path.delimiter);
  return pathDirs.some((dir) => fs.existsSync(path.join(dir, command)));
}

function windowsInstallRoots(): string[] {
  return [
    process.env.PROGRAMFILES ?? windowsEnv("PROGRAMFILES"),
    process.env["PROGRAMFILES(X86)"] ?? windowsEnv("PROGRAMFILES(X86)"),
    process.env.LOCALAPPDATA ?? windowsEnv("LOCALAPPDATA")
  ].filter((value): value is string => Boolean(value));
}

function chromeCandidatesFromRoots(roots: string[]): string[] {
  return [
    ...roots.map((root) => path.join(root, "Google", "Chrome", "Application", "chrome.exe")),
    ...roots.map((root) => path.join(root, "Chromium", "Application", "chrome.exe"))
  ];
}

function windowsPathToWslPath(value: string): string {
  const match = /^([a-zA-Z]):\\(.*)$/.exec(value);
  if (!match) return value;
  const drive = match[1].toLowerCase();
  const rest = match[2].replaceAll("\\", "/");
  return `/mnt/${drive}/${rest}`;
}

function defaultProfilePath(foundChromePath: string | undefined): string {
  if (foundChromePath?.toLowerCase().endsWith(".exe")) {
    const localAppData = process.env.LOCALAPPDATA ?? windowsEnv("LOCALAPPDATA");
    if (localAppData) {
      return path.win32.join(localAppData, "AhrefsDataPuller", "ChromeProfile");
    }
  }

  return path.join(os.homedir(), ".ahrefs-chrome-profile");
}

function windowsEnv(name: string): string | undefined {
  try {
    const value = execFileSync("cmd.exe", ["/c", "echo", `%${name}%`], { encoding: "utf8" }).trim();
    return value && value !== `%${name}%` ? value : undefined;
  } catch {
    return undefined;
  }
}
