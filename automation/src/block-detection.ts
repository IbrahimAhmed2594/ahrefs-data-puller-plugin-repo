import { Page } from "@playwright/test";
import { waitForEnter } from "./prompt.js";

const blockPatterns = [
  /captcha/i,
  /verify you are human/i,
  /unusual traffic/i,
  /access denied/i,
  /temporarily blocked/i,
  /too many requests/i
];

export async function detectPossibleBlock(page: Page): Promise<string | null> {
  const url = page.url();
  if (/\/user\/login|\/login|\/sign-in|\/signin/i.test(url)) return "login-url";

  const title = await page.title().catch(() => "");
  const bodyText = await page.locator("body").innerText({ timeout: 5000 }).catch(() => "");
  const haystack = `${title}\n${bodyText}`.slice(0, 15000);
  const match = blockPatterns.find((pattern) => pattern.test(haystack));
  return match ? match.source : null;
}

export async function pauseForManualRecovery(page: Page, reason: string): Promise<void> {
  console.warn(`Possible Ahrefs block/login challenge detected: ${reason}`);
  console.warn(`Current URL: ${page.url()}`);
  await waitForEnter("Resolve it manually in the browser, then press Enter here to continue...");
}
