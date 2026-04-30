import fs from "node:fs/promises";
import path from "node:path";
import { ensureDir } from "./fs-utils.js";
import { clientRoot } from "./paths.js";

export async function appendLog(domain: string, message: string, data?: unknown): Promise<void> {
  const filePath = path.join(clientRoot(domain), "logs", "run.log");
  await ensureDir(path.dirname(filePath));
  const line = JSON.stringify({
    at: new Date().toISOString(),
    message,
    data
  });
  await fs.appendFile(filePath, `${line}\n`, "utf8");
}
