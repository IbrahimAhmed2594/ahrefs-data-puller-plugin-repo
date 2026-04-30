import path from "node:path";
import fs from "node:fs/promises";
import { Locator, Page } from "@playwright/test";
import { routes } from "../config/routes.js";
import { parseArgs, requireString } from "./cli.js";
import { clientRoot } from "./paths.js";
import { ensureDir, writeJson } from "./fs-utils.js";
import { loadUrlMap, resolveRouteUrl } from "./url-map.js";
import { openBrowserSession } from "./browser.js";

const args = parseArgs();
const domain = requireString(args, "domain");
const routeIds = typeof args.only === "string"
  ? args.only.split(",").map((id) => id.trim()).filter(Boolean)
  : [];

async function configureDownloadDir(page: Page, downloadDir: string): Promise<void> {
  await page.context().newCDPSession(page).then(async (client) => {
    await client.send("Browser.setDownloadBehavior" as never, {
      behavior: "allow",
      downloadPath: downloadDir
    } as never).catch(async () => {
      await client.send("Page.setDownloadBehavior" as never, {
        behavior: "allow",
        downloadPath: downloadDir
      } as never);
    });
  }).catch(() => undefined);
}

async function listFiles(dir: string): Promise<Set<string>> {
  return new Set(await fs.readdir(dir).catch(() => []));
}

async function waitForNewFiles(dir: string, before: Set<string>, timeoutMs = 20000): Promise<string[]> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const entries = await fs.readdir(dir).catch(() => []);
    const ready = entries
      .filter((entry) => !before.has(entry))
      .filter((entry) => !entry.endsWith(".crdownload") && !entry.endsWith(".tmp"))
      .map((entry) => path.join(dir, entry));
    if (ready.length > 0) return ready;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return [];
}

async function clickForDownloads(page: Page, locator: Locator, downloadDir: string): Promise<string[]> {
  const before = await listFiles(downloadDir);
  const downloadPromise = page.waitForEvent("download", { timeout: 15000 }).catch(() => null);
  await locator.click({ timeout: 5000 });
  let download = await downloadPromise;
  if (!download) {
    const confirm = page.getByRole("button", { name: /^Export$/ }).last();
    if ((await confirm.count().catch(() => 0)) > 0 && await confirm.isVisible().catch(() => false)) {
      const confirmDownloadPromise = page.waitForEvent("download", { timeout: 30000 }).catch(() => null);
      await confirm.click({ timeout: 5000 });
      download = await confirmDownloadPromise;
    }
  }
  if (download) {
    const filePath = path.join(downloadDir, `${Date.now()}-${download.suggestedFilename()}`);
    await download.saveAs(filePath);
    return [filePath];
  }
  return waitForNewFiles(downloadDir, before);
}

async function closeModalIfOpen(page: Page): Promise<void> {
  const cancel = page.getByRole("button", { name: /cancel|close/i }).last();
  if ((await cancel.count().catch(() => 0)) > 0 && await cancel.isVisible().catch(() => false)) {
    await cancel.click({ timeout: 2000 }).catch(() => undefined);
    await page.waitForTimeout(500);
  }
}

const urlMap = await loadUrlMap();
const selectedRoutes = routes.filter((route) => routeIds.length === 0 || routeIds.includes(route.id));
const session = await openBrowserSession(args);
const page = session.page;

try {
  for (const route of selectedRoutes) {
    const routeUrl = resolveRouteUrl(route, urlMap);
    if (!routeUrl) continue;

    const downloadDir = path.join(clientRoot(domain), "exports", route.section, route.id);
    await ensureDir(downloadDir);
    await configureDownloadDir(page, downloadDir);
    await page.goto(routeUrl, { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => undefined);
    await page.waitForTimeout(2000);

    const specific = page.getByRole("button", { name: /export csv|export zip|download csv|csv|xlsx|excel/i })
      .or(page.getByRole("link", { name: /export csv|export zip|download csv|csv|xlsx|excel/i }));
    const generic = page.getByRole("button", { name: /export|download/i })
      .or(page.getByRole("link", { name: /export|download/i }));

    const locators = (await specific.count().catch(() => 0)) > 0 ? specific : generic;
    const count = await locators.count().catch(() => 0);
    const files: string[] = [];
    const errors: string[] = [];

    for (let index = 0; index < count; index += 1) {
      await closeModalIfOpen(page);
      const locator = locators.nth(index);
      const label = await locator.innerText({ timeout: 1000 }).catch(() => `export-${index + 1}`);
      try {
        const downloaded = await clickForDownloads(page, locator, downloadDir);
        files.push(...downloaded);
        await closeModalIfOpen(page);
        await page.waitForTimeout(800);
      } catch (error) {
        await closeModalIfOpen(page);
        errors.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    await writeJson(path.join(downloadDir, "export-visible-summary.json"), {
      route,
      routeUrl,
      attemptedControls: count,
      files,
      errors,
      capturedAt: new Date().toISOString()
    });
    console.log(`${route.id}: attempted ${count}, files ${files.length}, errors ${errors.length}`);
  }
} finally {
  await session.close();
}
