import path from "node:path";
import { Page } from "@playwright/test";
import { routes } from "../config/routes.js";
import { parseArgs, requireString } from "./cli.js";
import { loadCheckpoint, saveCheckpoint } from "./checkpoint.js";
import { appendLog } from "./log.js";
import { authStatePath, clientRoot } from "./paths.js";
import { ensureDir, writeJson } from "./fs-utils.js";
import { detectPossibleBlock, pauseForManualRecovery } from "./block-detection.js";
import { tryDownloadExport } from "./exporter.js";
import { scrapeVisibleData } from "./scrape.js";
import { captureScreenshots } from "./screenshots.js";
import { loadUrlMap, resolveRouteUrl } from "./url-map.js";
import { requireAuthState } from "./auth.js";
import { writeCollectionRecord } from "./sqlite.js";
import { openBrowserSession } from "./browser.js";

const args = parseArgs();
const domain = requireString(args, "domain");
const only = typeof args.only === "string" ? args.only : undefined;
const force = args.force === true;

if (!args["cdp-url"]) await requireAuthState();

const selectedRoutes = routes.filter((route) => !only || route.id === only);
if (selectedRoutes.length === 0) {
  throw new Error(`No routes matched ${only}`);
}

await ensureDir(clientRoot(domain));
const checkpoint = await loadCheckpoint(domain);
const urlMap = await loadUrlMap();

const session = await openBrowserSession(args);
const page = session.page;

async function humanDelay(attempt: number): Promise<void> {
  const base = 2000 + Math.floor(Math.random() * 3500);
  const backoff = Math.min(60000, attempt * attempt * 5000);
  await page.waitForTimeout(base + backoff);
}

async function gotoWithRecovery(pageToUse: Page, url: string, attempt: number): Promise<void> {
  await humanDelay(attempt);
  await pageToUse.goto(url, { waitUntil: "domcontentloaded", timeout: 90000 });
  await pageToUse.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => undefined);
  const blockReason = await detectPossibleBlock(pageToUse);
  if (blockReason) {
    await pauseForManualRecovery(pageToUse, blockReason);
    await pageToUse.waitForLoadState("domcontentloaded", { timeout: 30000 }).catch(() => undefined);
  }
}

try {
  for (const route of selectedRoutes) {
    const existing = checkpoint.routes[route.id];
    if (!force && existing?.status === "completed") {
      console.log(`Skipping completed route: ${route.id}`);
      continue;
    }

    const routeUrl = resolveRouteUrl(route, urlMap);
    if (!routeUrl) {
      checkpoint.routes[route.id] = {
        id: route.id,
        status: "skipped",
        attempts: existing?.attempts ?? 0,
        updatedAt: new Date().toISOString(),
        error: "Missing URL in config/routes.ts"
      };
      await saveCheckpoint(domain, checkpoint);
      console.warn(`Missing URL for ${route.id}. Use npm run capture-url -- --id ${route.id}`);
      continue;
    }

    let attempt = force ? 0 : existing?.attempts ?? 0;
    let completed = false;
    let lastError = "";

    while (!completed && attempt < 8) {
      attempt += 1;
      try {
        console.log(`Collecting ${route.id} (${attempt}/8)`);
        await appendLog(domain, "route_started", { route, attempt });
        await gotoWithRecovery(page, routeUrl, attempt);

        const routeOutputRoot = path.join(clientRoot(domain), route.section, route.id);
        const screenshotDir = path.join(clientRoot(domain), "screenshots", route.section, route.id);
        const scrapedPath = path.join(clientRoot(domain), "scraped", route.section, `${route.id}.json`);
        const exportDir = path.join(clientRoot(domain), "exports", route.section, route.id);

        const screenshots = route.screenshot === false ? [] : await captureScreenshots(page, screenshotDir);
        const scraped = route.scrapeTables === false ? null : await scrapeVisibleData(page);
        if (scraped) await writeJson(scrapedPath, scraped);
        const exportResult = route.exportExpected === false
          ? { status: "not-found" as const }
          : await tryDownloadExport(page, exportDir, route.id);
        const collectedAt = new Date().toISOString();

        await writeJson(path.join(routeOutputRoot, "metadata.json"), {
          domain,
          route,
          url: page.url(),
          collectedAt,
          screenshots,
          scrapedPath: scraped ? scrapedPath : null,
          exportResult
        });
        await writeCollectionRecord({
          domain,
          route,
          finalUrl: page.url(),
          collectedAt,
          screenshots,
          scrapedPath: scraped ? scrapedPath : null,
          exportResult,
          scraped
        });

        checkpoint.routes[route.id] = {
          id: route.id,
          status: "completed",
          attempts: attempt,
          updatedAt: new Date().toISOString()
        };
        await saveCheckpoint(domain, checkpoint);
        await appendLog(domain, "route_completed", { routeId: route.id, exportResult });
        completed = true;
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
        checkpoint.routes[route.id] = {
          id: route.id,
          status: "failed",
          attempts: attempt,
          updatedAt: new Date().toISOString(),
          error: lastError
        };
        await saveCheckpoint(domain, checkpoint);
        await appendLog(domain, "route_failed", { routeId: route.id, attempt, error: lastError });
        await humanDelay(attempt + 1);
      }
    }

    if (!completed) {
      console.error(`Failed ${route.id}: ${lastError}`);
    }
  }
} finally {
  await writeJson(path.join(clientRoot(domain), "manifest.json"), {
    domain,
    generatedAt: new Date().toISOString(),
    routeCount: selectedRoutes.length,
    checkpoint
  });
  await session.close();
}

console.log(`Collection finished. Output: ${clientRoot(domain)}`);
