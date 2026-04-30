import fs from "node:fs/promises";
import path from "node:path";
import { routes } from "../config/routes.js";
import { clientRoot } from "./paths.js";
import { loadUrlMap, saveRouteUrl } from "./url-map.js";

type DumpEntry = {
  text?: string;
  href?: string | null;
};

type NavDump = {
  url: string;
  data: DumpEntry[];
};

if (!process.argv.includes("--domain")) {
  throw new Error("Missing required argument --domain <client-domain>");
}

const domain = process.argv[process.argv.indexOf("--domain") + 1];

function norm(value: string | undefined | null): string {
  return (value ?? "")
    .replace(/\bNew\b/gi, "")
    .replace(/\d+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

async function readDump(name: string): Promise<NavDump | null> {
  try {
    const raw = await fs.readFile(path.join(clientRoot(domain), `nav-dump-${name}.json`), "utf8");
    return JSON.parse(raw) as NavDump;
  } catch {
    return null;
  }
}

function linkByText(dump: NavDump | null, text: string, hrefIncludes?: string): string | undefined {
  if (!dump) return undefined;
  const wanted = norm(text);
  const match = dump.data.find((entry) => {
    if (!entry.href) return false;
    if (norm(entry.text) !== wanted) return false;
    return hrefIncludes ? entry.href.includes(hrefIncludes) : true;
  });
  return match?.href ?? undefined;
}

function overviewTab(overviewUrl: string | undefined, tab: string): string | undefined {
  if (!overviewUrl) return undefined;
  const url = new URL(overviewUrl);
  url.searchParams.set("overview_tab", tab);
  return url.toString();
}

const existing = await loadUrlMap();
const siteExplorer = await readDump("site-explorer");
const siteAudit = await readDump("site-audit");
const rankTracker = await readDump("rank-tracker");
const gsc = await readDump("gsc");

const urls: Record<string, string | undefined> = {
  ...existing,

  "site-explorer-page-inspect": linkByText(siteExplorer, "Page inspect", "/site-explorer/"),
  "site-explorer-site-structure": linkByText(siteExplorer, "Site structure", "/site-explorer/"),
  "site-explorer-calendar": linkByText(siteExplorer, "Calendar", "/site-explorer/"),
  "site-explorer-opportunities": linkByText(siteExplorer, "Opportunities", "/site-explorer/"),
  "site-explorer-competitive-analysis": linkByText(siteExplorer, "Content gap", "/competitive-analysis/"),
  "site-explorer-content-gap": linkByText(siteExplorer, "Content gap", "/competitive-analysis/"),
  "site-explorer-link-intersect": linkByText(siteExplorer, "Link intersect", "/competitive-analysis/"),
  "site-explorer-backlink-profile": linkByText(siteExplorer, "Backlinks", "/site-explorer/"),
  "site-explorer-backlinks": linkByText(siteExplorer, "Backlinks", "/site-explorer/"),
  "site-explorer-broken-backlinks": linkByText(siteExplorer, "Broken backlinks", "/site-explorer/"),
  "site-explorer-referring-domains": linkByText(siteExplorer, "Referring domains", "/site-explorer/"),
  "site-explorer-anchors": linkByText(siteExplorer, "Anchors", "/site-explorer/"),
  "site-explorer-linking-authors": linkByText(siteExplorer, "Linking authors", "/site-explorer/"),
  "site-explorer-referring-ips": linkByText(siteExplorer, "Referring IPs", "/site-explorer/"),
  "site-explorer-organic-search": overviewTab(existing["site-explorer-overview"], "organic"),
  "site-explorer-organic-keywords": linkByText(siteExplorer, "Organic keywords", "/site-explorer/"),
  "site-explorer-organic-positions": linkByText(siteExplorer, "Organic positions", "/site-explorer/"),
  "site-explorer-top-pages": linkByText(siteExplorer, "Top pages", "/site-explorer/"),
  "site-explorer-organic-competitors": linkByText(siteExplorer, "Organic competitors", "/site-explorer/"),
  "site-explorer-paid-search": overviewTab(existing["site-explorer-overview"], "paid"),
  "site-explorer-paid-keywords": linkByText(siteExplorer, "Paid keywords", "paid-keywords-v3"),
  "site-explorer-ads": linkByText(siteExplorer, "Ads", "ads-v3"),
  "site-explorer-paid-pages": linkByText(siteExplorer, "Paid pages", "paid-pages-v3"),
  "site-explorer-pages": linkByText(siteExplorer, "Top pages", "/site-explorer/"),
  "site-explorer-best-by-links": linkByText(siteExplorer, "Best by links", "/site-explorer/"),
  "site-explorer-crawled-pages": linkByText(siteExplorer, "Crawled pages", "/site-explorer/"),
  "site-explorer-new": linkByText(siteExplorer, "Crawled pages", "/site-explorer/"),
  "site-explorer-outgoing-links": linkByText(siteExplorer, "Outgoing links", "/site-explorer/"),
  "site-explorer-linked-domains": linkByText(siteExplorer, "Linked domains", "/site-explorer/"),
  "site-explorer-outgoing-anchors": linkByText(siteExplorer, "Outgoing anchors", "/site-explorer/"),
  "site-explorer-internal-links": linkByText(siteExplorer, "Internal links", "/site-explorer/"),
  "site-explorer-most-linked-pages": linkByText(siteExplorer, "Most linked pages", "/site-explorer/"),
  "site-explorer-internal-anchors": linkByText(siteExplorer, "Internal anchors", "/site-explorer/"),
  "site-explorer-legacy-paid-keywords": linkByText(siteExplorer, "Paid keywords", "paid-keywords?"),
  "site-explorer-legacy-ads": linkByText(siteExplorer, "Ads", "ads?"),
  "site-explorer-legacy-paid-pages": linkByText(siteExplorer, "Paid pages", "paid-pages?"),

  "site-audit-overview": siteAudit?.url,
  "site-audit-all-issues": linkByText(siteAudit, "All Issues", "/site-audit/"),
  "site-audit-alerts": linkByText(siteAudit, "Alerts", "/site-audit/"),
  "site-audit-new": linkByText(siteAudit, "Alerts", "/site-audit/"),
  "site-audit-bulk-export": linkByText(siteAudit, "Bulk export", "/site-audit/"),
  "site-audit-project-history": linkByText(siteAudit, "Project history", "/site-audit/"),
  "site-audit-crawl-log": linkByText(siteAudit, "Crawl log", "/site-audit/"),
  "site-audit-tools": linkByText(siteAudit, "Page explorer", "/site-audit/"),
  "site-audit-page-explorer": linkByText(siteAudit, "Page explorer", "/site-audit/"),
  "site-audit-link-explorer": linkByText(siteAudit, "Link explorer", "/site-audit/"),
  "site-audit-internal-link-opportunities": linkByText(siteAudit, "Internal link opportunities", "/site-audit/"),
  "site-audit-structure-explorer": linkByText(siteAudit, "Structure explorer", "/site-audit/"),
  "site-audit-patches": linkByText(siteAudit, "Patches", "/site-audit/"),
  "site-audit-reports": siteAudit?.url,
  "site-audit-internal-pages": linkByText(siteAudit, "Internal pages", "/site-audit/"),
  "site-audit-indexability": linkByText(siteAudit, "Indexability", "/site-audit/"),
  "site-audit-links": linkByText(siteAudit, "Links", "/site-audit/"),
  "site-audit-redirects": linkByText(siteAudit, "Redirects", "/site-audit/"),
  "site-audit-content": linkByText(siteAudit, "Content", "/site-audit/"),
  "site-audit-social-tags": linkByText(siteAudit, "Social tags", "/site-audit/"),
  "site-audit-duplicates": linkByText(siteAudit, "Duplicates", "/site-audit/"),
  "site-audit-localization": linkByText(siteAudit, "Localization", "/site-audit/"),
  "site-audit-performance": linkByText(siteAudit, "Performance", "/site-audit/"),
  "site-audit-images": linkByText(siteAudit, "Images", "/site-audit/"),
  "site-audit-javascript": linkByText(siteAudit, "JavaScript", "/site-audit/"),
  "site-audit-css": linkByText(siteAudit, "CSS", "/site-audit/"),
  "site-audit-external-pages": linkByText(siteAudit, "External pages", "/site-audit/"),

  "rank-tracker-overview": rankTracker?.url,
  "rank-tracker-tags": linkByText(rankTracker, "Tags", "/rank-tracker/tags/"),
  "rank-tracker-pages": linkByText(rankTracker, "Pages", "/rank-tracker/pages/"),
  "rank-tracker-ranking-history": linkByText(rankTracker, "Ranking history", "/rank-tracker/"),
  "rank-tracker-competitors": linkByText(rankTracker, "Overview", "/rank-tracker/competitors/"),
  "rank-tracker-competitors-overview": linkByText(rankTracker, "Overview", "/rank-tracker/competitors/"),
  "rank-tracker-competitors-tags": linkByText(rankTracker, "Tags", "/rank-tracker/competitors-tags/"),
  "rank-tracker-competitors-pages": linkByText(rankTracker, "Pages", "/rank-tracker/competitors-pages/"),
  "rank-tracker-domains": linkByText(rankTracker, "Domains", "/rank-tracker/competitors-domains/"),

  "gsc-overview": gsc?.url,
  "gsc-keywords": linkByText(gsc, "Keywords", "/gsc/"),
  "gsc-pages": linkByText(gsc, "Pages", "/gsc/"),
  "gsc-site-structure": linkByText(gsc, "Site structure", "/gsc/"),
  "gsc-new": gsc?.url,
  "gsc-anonymous-queries": linkByText(gsc, "Anonymous queries", "/gsc/")
};

for (const route of routes) {
  const url = urls[route.id];
  if (url) await saveRouteUrl(route.id, url);
}

const finalMap = await loadUrlMap();
const missing = routes.filter((route) => !finalMap[route.id]).map((route) => route.id);
console.log(`Saved URLs: ${Object.keys(finalMap).length}`);
console.log(`Missing URLs: ${missing.length}`);
if (missing.length) console.log(missing.join("\n"));
