export type AhrefsRoute = {
  id: string;
  section: "site-explorer" | "site-audit" | "rank-tracker" | "gsc";
  label: string;
  url?: string;
  exportExpected?: boolean;
  scrapeTables?: boolean;
  screenshot?: boolean;
};

const defaultRoute = {
  exportExpected: true,
  scrapeTables: true,
  screenshot: true
};

export const routes: AhrefsRoute[] = [
  { id: "site-explorer-overview", section: "site-explorer", label: "Overview", ...defaultRoute },
  { id: "site-explorer-page-inspect", section: "site-explorer", label: "Page inspect", ...defaultRoute },
  { id: "site-explorer-site-structure", section: "site-explorer", label: "Site structure", ...defaultRoute },
  { id: "site-explorer-calendar", section: "site-explorer", label: "Calendar", ...defaultRoute },
  { id: "site-explorer-opportunities", section: "site-explorer", label: "Opportunities", ...defaultRoute },
  { id: "site-explorer-competitive-analysis", section: "site-explorer", label: "Competitive analysis", ...defaultRoute },
  { id: "site-explorer-content-gap", section: "site-explorer", label: "Content gap", ...defaultRoute },
  { id: "site-explorer-link-intersect", section: "site-explorer", label: "Link intersect", ...defaultRoute },
  { id: "site-explorer-backlink-profile", section: "site-explorer", label: "Backlink profile", ...defaultRoute },
  { id: "site-explorer-backlinks", section: "site-explorer", label: "Backlinks", ...defaultRoute },
  { id: "site-explorer-broken-backlinks", section: "site-explorer", label: "Broken backlinks", ...defaultRoute },
  { id: "site-explorer-referring-domains", section: "site-explorer", label: "Referring domains", ...defaultRoute },
  { id: "site-explorer-anchors", section: "site-explorer", label: "Anchors", ...defaultRoute },
  { id: "site-explorer-linking-authors", section: "site-explorer", label: "Linking authors", ...defaultRoute },
  { id: "site-explorer-referring-ips", section: "site-explorer", label: "Referring IPs", ...defaultRoute },
  { id: "site-explorer-organic-search", section: "site-explorer", label: "Organic search", ...defaultRoute },
  { id: "site-explorer-organic-keywords", section: "site-explorer", label: "Organic keywords", ...defaultRoute },
  { id: "site-explorer-organic-positions", section: "site-explorer", label: "Organic positions", ...defaultRoute },
  { id: "site-explorer-top-pages", section: "site-explorer", label: "Top pages", ...defaultRoute },
  { id: "site-explorer-organic-competitors", section: "site-explorer", label: "Organic competitors", ...defaultRoute },
  { id: "site-explorer-paid-search", section: "site-explorer", label: "Paid search", ...defaultRoute },
  { id: "site-explorer-paid-keywords", section: "site-explorer", label: "Paid keywords", ...defaultRoute },
  { id: "site-explorer-ads", section: "site-explorer", label: "Ads", ...defaultRoute },
  { id: "site-explorer-paid-pages", section: "site-explorer", label: "Paid pages", ...defaultRoute },
  { id: "site-explorer-pages", section: "site-explorer", label: "Pages", ...defaultRoute },
  { id: "site-explorer-best-by-links", section: "site-explorer", label: "Best by links", ...defaultRoute },
  { id: "site-explorer-crawled-pages", section: "site-explorer", label: "Crawled pages", ...defaultRoute },
  { id: "site-explorer-new", section: "site-explorer", label: "New", ...defaultRoute },
  { id: "site-explorer-outgoing-links", section: "site-explorer", label: "Outgoing links", ...defaultRoute },
  { id: "site-explorer-linked-domains", section: "site-explorer", label: "Linked domains", ...defaultRoute },
  { id: "site-explorer-outgoing-anchors", section: "site-explorer", label: "Outgoing anchors", ...defaultRoute },
  { id: "site-explorer-internal-links", section: "site-explorer", label: "Internal links", ...defaultRoute },
  { id: "site-explorer-most-linked-pages", section: "site-explorer", label: "Most linked pages", ...defaultRoute },
  { id: "site-explorer-internal-anchors", section: "site-explorer", label: "Internal anchors", ...defaultRoute },
  { id: "site-explorer-legacy-paid-keywords", section: "site-explorer", label: "Legacy paid keywords", ...defaultRoute },
  { id: "site-explorer-legacy-ads", section: "site-explorer", label: "Legacy ads", ...defaultRoute },
  { id: "site-explorer-legacy-paid-pages", section: "site-explorer", label: "Legacy paid pages", ...defaultRoute },

  { id: "site-audit-overview", section: "site-audit", label: "Overview", ...defaultRoute },
  { id: "site-audit-all-issues", section: "site-audit", label: "All Issues", ...defaultRoute },
  { id: "site-audit-alerts", section: "site-audit", label: "Alerts", ...defaultRoute },
  { id: "site-audit-new", section: "site-audit", label: "New", ...defaultRoute },
  { id: "site-audit-bulk-export", section: "site-audit", label: "Bulk export", ...defaultRoute },
  { id: "site-audit-project-history", section: "site-audit", label: "Project history", ...defaultRoute },
  { id: "site-audit-crawl-log", section: "site-audit", label: "Crawl log", ...defaultRoute },
  { id: "site-audit-tools", section: "site-audit", label: "Tools", ...defaultRoute },
  { id: "site-audit-page-explorer", section: "site-audit", label: "Page explorer", ...defaultRoute },
  { id: "site-audit-link-explorer", section: "site-audit", label: "Link explorer", ...defaultRoute },
  { id: "site-audit-internal-link-opportunities", section: "site-audit", label: "Internal link opportunities", ...defaultRoute },
  { id: "site-audit-structure-explorer", section: "site-audit", label: "Structure explorer", ...defaultRoute },
  { id: "site-audit-patches", section: "site-audit", label: "Patches", ...defaultRoute },
  { id: "site-audit-reports", section: "site-audit", label: "Reports", ...defaultRoute },
  { id: "site-audit-internal-pages", section: "site-audit", label: "Internal pages", ...defaultRoute },
  { id: "site-audit-indexability", section: "site-audit", label: "Indexability", ...defaultRoute },
  { id: "site-audit-links", section: "site-audit", label: "Links", ...defaultRoute },
  { id: "site-audit-redirects", section: "site-audit", label: "Redirects", ...defaultRoute },
  { id: "site-audit-content", section: "site-audit", label: "Content", ...defaultRoute },
  { id: "site-audit-social-tags", section: "site-audit", label: "Social tags", ...defaultRoute },
  { id: "site-audit-duplicates", section: "site-audit", label: "Duplicates", ...defaultRoute },
  { id: "site-audit-localization", section: "site-audit", label: "Localization", ...defaultRoute },
  { id: "site-audit-performance", section: "site-audit", label: "Performance", ...defaultRoute },
  { id: "site-audit-images", section: "site-audit", label: "Images", ...defaultRoute },
  { id: "site-audit-javascript", section: "site-audit", label: "JavaScript", ...defaultRoute },
  { id: "site-audit-css", section: "site-audit", label: "CSS", ...defaultRoute },
  { id: "site-audit-external-pages", section: "site-audit", label: "External pages", ...defaultRoute },

  { id: "rank-tracker-overview", section: "rank-tracker", label: "Overview", ...defaultRoute },
  { id: "rank-tracker-tags", section: "rank-tracker", label: "Tags", ...defaultRoute },
  { id: "rank-tracker-pages", section: "rank-tracker", label: "Pages", ...defaultRoute },
  { id: "rank-tracker-ranking-history", section: "rank-tracker", label: "Ranking history", ...defaultRoute },
  { id: "rank-tracker-competitors", section: "rank-tracker", label: "Competitors", ...defaultRoute },
  { id: "rank-tracker-competitors-overview", section: "rank-tracker", label: "Competitors overview", ...defaultRoute },
  { id: "rank-tracker-competitors-tags", section: "rank-tracker", label: "Competitors tags", ...defaultRoute },
  { id: "rank-tracker-competitors-pages", section: "rank-tracker", label: "Competitors pages", ...defaultRoute },
  { id: "rank-tracker-domains", section: "rank-tracker", label: "Domains", ...defaultRoute },

  { id: "gsc-overview", section: "gsc", label: "Overview", ...defaultRoute },
  { id: "gsc-keywords", section: "gsc", label: "Keywords", ...defaultRoute },
  { id: "gsc-pages", section: "gsc", label: "Pages", ...defaultRoute },
  { id: "gsc-site-structure", section: "gsc", label: "Site structure", ...defaultRoute },
  { id: "gsc-new", section: "gsc", label: "New", ...defaultRoute },
  { id: "gsc-anonymous-queries", section: "gsc", label: "Anonymous queries", ...defaultRoute }
];
