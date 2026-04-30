import { chromium, Browser, BrowserContext, Page } from "@playwright/test";
import { CliArgs } from "./cli.js";
import { authStatePath } from "./paths.js";

export type BrowserSession = {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  close: () => Promise<void>;
};

export async function openBrowserSession(args: CliArgs): Promise<BrowserSession> {
  const cdpUrl = typeof args["cdp-url"] === "string" ? args["cdp-url"] : undefined;

  if (cdpUrl) {
    const browser = await chromium.connectOverCDP(cdpUrl);
    const context = browser.contexts()[0] ?? await browser.newContext();
    const page = context.pages()[0] ?? await context.newPage();
    await page.setViewportSize({ width: 1440, height: 1000 }).catch(() => undefined);
    return {
      browser,
      context,
      page,
      close: async () => {
        await browser.close();
      }
    };
  }

  const headed = args.headed === true;
  const browser = await chromium.launch({ headless: !headed, slowMo: headed ? 175 : 50 });
  const context = await browser.newContext({
    storageState: authStatePath,
    acceptDownloads: true,
    viewport: { width: 1440, height: 1000 }
  });
  const page = await context.newPage();
  return {
    browser,
    context,
    page,
    close: async () => {
      await browser.close();
    }
  };
}
