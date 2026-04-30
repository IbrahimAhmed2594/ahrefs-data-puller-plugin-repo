import fs from "node:fs/promises";
import path from "node:path";
import initSqlJs from "sql.js";
import { clientRoot } from "./paths.js";

if (!process.argv.includes("--domain")) {
  throw new Error("Missing required argument --domain <client-domain>");
}

const domain = process.argv[process.argv.indexOf("--domain") + 1];

const root = clientRoot(domain);

async function walk(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(fullPath) : [fullPath];
  }));
  return files.flat();
}

const metadataFiles = (await walk(root)).filter((file) => path.basename(file) === "metadata.json");
const dbPath = path.join(root, "ahrefs.sqlite");
const SQL = await initSqlJs();
const db = new SQL.Database(await fs.readFile(dbPath));

let updated = 0;
for (const metadataFile of metadataFiles) {
  const metadata = JSON.parse(await fs.readFile(metadataFile, "utf8")) as {
    route: { id: string; section: string };
    exportResult?: { status?: string; filePath?: string };
  };
  const exportDir = path.join(root, "exports", metadata.route.section, metadata.route.id);
  const exportFiles = (await walk(exportDir))
    .filter((file) => !file.endsWith(".crdownload") && !file.endsWith(".tmp"))
    .filter((file) => /\.(csv|xlsx|xls|zip|jsonl)$/i.test(file))
    .sort();

  if (exportFiles.length === 0) {
    if (metadata.exportResult?.status === "downloaded" && metadata.exportResult.filePath?.endsWith("export-visible-summary.json")) {
      metadata.exportResult = { status: "not-found" };
      await fs.writeFile(metadataFile, `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
      db.run(
        "UPDATE route_collections SET export_result_json = ? WHERE route_id = ?",
        [JSON.stringify(metadata.exportResult), metadata.route.id]
      );
    }
    continue;
  }
  const filePath = exportFiles[exportFiles.length - 1];
  metadata.exportResult = { status: "downloaded", filePath };
  await fs.writeFile(metadataFile, `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
  db.run(
    "UPDATE route_collections SET export_result_json = ? WHERE route_id = ?",
    [JSON.stringify(metadata.exportResult), metadata.route.id]
  );
  updated += 1;
}

await fs.writeFile(dbPath, Buffer.from(db.export()));
db.close();
console.log(`Reconciled export files for ${updated} routes.`);
