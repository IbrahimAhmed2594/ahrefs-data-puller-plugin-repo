import { chromium } from "@playwright/test";
import { ensureDir } from "./fs-utils.js";
import { authDir, authStatePath } from "./paths.js";
import { waitForEnter } from "./prompt.js";

await ensureDir(authDir);

const browser = await chromium.launch({ headless: false, slowMo: 150 });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();

await page.goto("https://app.ahrefs.com/user/login", { waitUntil: "domcontentloaded" });
await waitForEnter("Log into Ahrefs in the browser, then press Enter here to save the session...");
await context.storageState({ path: authStatePath });
await browser.close();

console.log(`Saved Ahrefs session to ${authStatePath}`);
