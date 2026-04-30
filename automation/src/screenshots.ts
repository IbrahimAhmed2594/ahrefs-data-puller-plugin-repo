import path from "node:path";
import { Page } from "@playwright/test";
import { ensureDir } from "./fs-utils.js";

type PageDimensions = {
  viewportHeight: number;
  scrollHeight: number;
  devicePixelRatio: number;
};

export async function captureScreenshots(page: Page, dir: string): Promise<string[]> {
  await ensureDir(dir);
  const files: string[] = [];
  const fullPagePath = path.join(dir, "full-page.png");
  await page.screenshot({ path: fullPagePath, fullPage: true });
  files.push(fullPagePath);

  const dimensions = await page.evaluate(`({
    viewportHeight: window.innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
    devicePixelRatio: window.devicePixelRatio
  })`) as PageDimensions;

  const maxScreenshots = Math.min(80, Math.ceil(dimensions.scrollHeight / dimensions.viewportHeight));
  for (let index = 0; index < maxScreenshots; index += 1) {
    const y = index * dimensions.viewportHeight;
    await page.evaluate(`window.scrollTo(0, ${y})`);
    await page.waitForTimeout(500);
    const filePath = path.join(dir, `viewport-${String(index + 1).padStart(3, "0")}.png`);
    await page.screenshot({ path: filePath, fullPage: false });
    files.push(filePath);
  }
  await page.evaluate(`window.scrollTo(0, 0)`);
  return files;
}
