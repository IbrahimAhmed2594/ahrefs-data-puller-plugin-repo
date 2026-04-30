import fs from "node:fs/promises";
import { authStatePath } from "./paths.js";

export async function requireAuthState(): Promise<void> {
  try {
    await fs.access(authStatePath);
  } catch {
    throw new Error(`Missing Ahrefs session at ${authStatePath}. Run npm run login first.`);
  }
}
