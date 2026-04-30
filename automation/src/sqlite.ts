import path from "node:path";
import fs from "node:fs/promises";
import { clientRoot } from "./paths.js";
import { ensureDir } from "./fs-utils.js";
import { AhrefsRoute } from "../config/routes.js";
import initSqlJs from "sql.js";

export type CollectionRecord = {
  domain: string;
  route: AhrefsRoute;
  finalUrl: string;
  collectedAt: string;
  screenshots: string[];
  scrapedPath: string | null;
  exportResult: unknown;
  scraped: unknown;
};

export async function writeCollectionRecord(record: CollectionRecord): Promise<void> {
  const dbPath = path.join(clientRoot(record.domain), "ahrefs.sqlite");
  await ensureDir(path.dirname(dbPath));

  const SQL = await initSqlJs();
  const existingDb = await fs.readFile(dbPath).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  const db = existingDb ? new SQL.Database(existingDb) : new SQL.Database();
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS route_collections (
        route_id TEXT PRIMARY KEY,
        domain TEXT NOT NULL,
        section TEXT NOT NULL,
        label TEXT NOT NULL,
        final_url TEXT NOT NULL,
        collected_at TEXT NOT NULL,
        screenshots_json TEXT NOT NULL,
        scraped_path TEXT,
        export_result_json TEXT NOT NULL,
        scraped_json TEXT
      )
    `);

    db.run(`
      INSERT INTO route_collections (
        route_id,
        domain,
        section,
        label,
        final_url,
        collected_at,
        screenshots_json,
        scraped_path,
        export_result_json,
        scraped_json
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(route_id) DO UPDATE SET
        domain = excluded.domain,
        section = excluded.section,
        label = excluded.label,
        final_url = excluded.final_url,
        collected_at = excluded.collected_at,
        screenshots_json = excluded.screenshots_json,
        scraped_path = excluded.scraped_path,
        export_result_json = excluded.export_result_json,
        scraped_json = excluded.scraped_json
    `, [
      record.route.id,
      record.domain,
      record.route.section,
      record.route.label,
      record.finalUrl,
      record.collectedAt,
      JSON.stringify(record.screenshots),
      record.scrapedPath,
      JSON.stringify(record.exportResult),
      record.scraped ? JSON.stringify(record.scraped) : null
    ]);

    await fs.writeFile(dbPath, Buffer.from(db.export()));
  } finally {
    db.close();
  }
}
