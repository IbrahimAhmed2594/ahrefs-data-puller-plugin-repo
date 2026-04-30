import path from "node:path";
import { readJson, writeJson } from "./fs-utils.js";
import { clientRoot } from "./paths.js";

export type RouteStatus = {
  id: string;
  status: "completed" | "failed" | "skipped";
  attempts: number;
  updatedAt: string;
  error?: string;
};

export type Checkpoint = {
  domain: string;
  startedAt: string;
  routes: Record<string, RouteStatus>;
};

export function checkpointPath(domain: string): string {
  return path.join(clientRoot(domain), "checkpoints.json");
}

export async function loadCheckpoint(domain: string): Promise<Checkpoint> {
  return readJson<Checkpoint>(checkpointPath(domain), {
    domain,
    startedAt: new Date().toISOString(),
    routes: {}
  });
}

export async function saveCheckpoint(domain: string, checkpoint: Checkpoint): Promise<void> {
  await writeJson(checkpointPath(domain), checkpoint);
}
