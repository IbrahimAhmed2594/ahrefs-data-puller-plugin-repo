import { chromium } from "@playwright/test";
import { parseArgs, requireString } from "./cli.js";
import { saveRouteUrl } from "./url-map.js";

const args = parseArgs();
const routeId = requireString(args, "id");
const cdpUrl = requireString(args, "cdp-url");

const browser = await chromium.connectOverCDP(cdpUrl);
try {
  const context = browser.contexts()[0];
  if (!context) throw new Error("No Chrome context found.");

  const pages = context.pages();
  const page = pages.find((candidate) => candidate.url().includes("ahrefs.com")) ?? pages[0];
  if (!page) throw new Error("No Chrome tab found.");

  await saveRouteUrl(routeId, page.url());
  console.log(`Saved ${routeId} URL to config/urls.json:`);
  console.log(page.url());
} finally {
  await browser.close();
}
