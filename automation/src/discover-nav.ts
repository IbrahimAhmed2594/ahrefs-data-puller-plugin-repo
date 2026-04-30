import fs from "node:fs/promises";
import path from "node:path";
import { parseArgs, requireString } from "./cli.js";
import { clientRoot } from "./paths.js";
import { ensureDir } from "./fs-utils.js";
import { loadUrlMap } from "./url-map.js";
import { openBrowserSession } from "./browser.js";

const args = parseArgs();
const domain = requireString(args, "domain");
const explicitProjectId = typeof args["project-id"] === "string" ? args["project-id"] : undefined;

const urlMap = await loadUrlMap();
const overviewUrl = urlMap["site-explorer-overview"];
const projectId = explicitProjectId ?? (overviewUrl ? new URL(overviewUrl).searchParams.get("projectId") ?? undefined : undefined);

if (!projectId) {
  throw new Error("Missing project id. Capture site-explorer-overview first or pass --project-id <id>.");
}

const outputDir = clientRoot(domain);
await ensureDir(outputDir);

const pages = [
  {
    name: "site-explorer",
    url: overviewUrl ?? `https://app.ahrefs.com/site-explorer/overview?projectId=${projectId}`
  },
  {
    name: "site-audit",
    url: `https://app.ahrefs.com/site-audit/${projectId}`
  },
  {
    name: "rank-tracker",
    url: `https://app.ahrefs.com/rank-tracker/overview/${projectId}`
  },
  {
    name: "gsc",
    url: `https://app.ahrefs.com/gsc/project/${projectId}/overview`
  }
];

const session = await openBrowserSession(args);
const page = session.page;

try {
  for (const pageSpec of pages) {
    await page.goto(pageSpec.url, { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => undefined);
    await page.waitForTimeout(2500);
    const data = await page.evaluate(`(() => {
      return Array.from(document.querySelectorAll("a,button,[role=button],[role=menuitem]"))
        .map((el, index) => ({
          index,
          tag: el.tagName,
          role: el.getAttribute("role"),
          text: (el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 160),
          href: el instanceof HTMLAnchorElement ? el.href : null,
          aria: el.getAttribute("aria-label"),
          title: el.getAttribute("title")
        }))
        .filter((item) => item.text || item.href || item.aria || item.title);
    })()`);
    const filePath = path.join(outputDir, `nav-dump-${pageSpec.name}.json`);
    await fs.writeFile(filePath, `${JSON.stringify({ url: page.url(), count: (data as unknown[]).length, data }, null, 2)}\n`, "utf8");
    console.log(`${pageSpec.name}: ${page.url()}`);
  }
} finally {
  await session.close();
}
