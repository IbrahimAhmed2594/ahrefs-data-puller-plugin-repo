import path from "node:path";
import fs from "node:fs/promises";
import { Download, Locator, Page } from "@playwright/test";
import { ensureDir } from "./fs-utils.js";

const exportButtonNames = [
  /export/i,
  /download/i,
  /bulk export/i
];

const preferredFormatNames = [
  /csv/i,
  /xlsx/i,
  /excel/i,
  /download/i,
  /export/i
];

export type ExportResult = {
  status: "downloaded" | "not-found" | "failed";
  filePath?: string;
  error?: string;
};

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
  const entries = await fs.readdir(dir).catch(() => []);
  return new Set(entries);
}

async function findNewDownloadedFile(dir: string, before: Set<string>, timeoutMs = 15000): Promise<string | null> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const entries = await fs.readdir(dir).catch(() => []);
    const candidate = entries.find((entry) => !before.has(entry) && !entry.endsWith(".crdownload") && !entry.endsWith(".tmp"));
    if (candidate) return path.join(dir, candidate);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return null;
}

async function saveDownload(download: Download, downloadDir: string, routeId: string): Promise<string> {
  const suggested = download.suggestedFilename();
  const filePath = path.join(downloadDir, `${routeId}-${Date.now()}-${suggested}`);
  await download.saveAs(filePath);
  return filePath;
}

async function clickAndCaptureDownload(
  page: Page,
  locator: Locator,
  downloadDir: string,
  routeId: string,
  timeoutMs: number
): Promise<string | null> {
  const before = await listFiles(downloadDir);
  const downloadPromise = page.waitForEvent("download", { timeout: timeoutMs }).catch(() => null);
  await locator.click({ timeout: 5000 });
  const download = await downloadPromise;
  if (download) return saveDownload(download, downloadDir, routeId);
  return findNewDownloadedFile(downloadDir, before, 1500);
}

export async function tryDownloadExport(page: Page, downloadDir: string, routeId: string): Promise<ExportResult> {
  await ensureDir(downloadDir);
  await configureDownloadDir(page, downloadDir);
  const beforeAllClicks = await listFiles(downloadDir);

  for (const buttonName of exportButtonNames) {
    const trigger = page.getByRole("button", { name: buttonName }).first()
      .or(page.getByRole("link", { name: buttonName }).first());

    if ((await trigger.count().catch(() => 0)) === 0) continue;

    try {
      const directFile = await clickAndCaptureDownload(page, trigger, downloadDir, routeId, 2500).catch(() => null);
      if (directFile) return { status: "downloaded", filePath: directFile };
      await page.waitForTimeout(1200);

      for (const formatName of preferredFormatNames) {
        const option = page.getByRole("button", { name: formatName }).first()
          .or(page.getByRole("link", { name: formatName }).first())
          .or(page.getByText(formatName).first());

        if ((await option.count().catch(() => 0)) === 0) continue;

        const filePath = await clickAndCaptureDownload(page, option, downloadDir, routeId, 15000).catch(() => null);
        if (!filePath) continue;
        return { status: "downloaded", filePath };
      }

      const fallbackFile = await findNewDownloadedFile(downloadDir, beforeAllClicks, 15000);
      if (fallbackFile) return { status: "downloaded", filePath: fallbackFile };
    } catch (error) {
      return { status: "failed", error: error instanceof Error ? error.message : String(error) };
    }
  }

  return { status: "not-found" };
}
