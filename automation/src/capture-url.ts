import { chromium } from "@playwright/test";
import { parseArgs, requireString } from "./cli.js";
import { authStatePath } from "./paths.js";
import { waitForEnter } from "./prompt.js";
import { saveRouteUrl } from "./url-map.js";
import { requireAuthState } from "./auth.js";
import { openBrowserSession } from "./browser.js";

const args = parseArgs();
const routeId = requireString(args, "id");

if (!args["cdp-url"]) await requireAuthState();

const session = args["cdp-url"]
  ? await openBrowserSession(args)
  : await (async () => {
      const browser = await chromium.launch({ headless: false, slowMo: 150 });
      const context = await browser.newContext({
        storageState: authStatePath,
        viewport: { width: 1440, height: 1000 }
      });
      const page = await context.newPage();
      return { browser, context, page, close: () => browser.close() };
    })();
const { page } = session;
await page.goto("https://app.ahrefs.com/", { waitUntil: "domcontentloaded" });
await waitForEnter(`Navigate to the Ahrefs page for ${routeId}, then press Enter here...`);

await saveRouteUrl(routeId, page.url());
console.log(`\nSaved ${routeId} URL to config/urls.json:\n${page.url()}\n`);
await session.close();
