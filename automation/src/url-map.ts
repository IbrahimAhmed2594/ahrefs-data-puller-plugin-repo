import path from "node:path";
import { readJson, writeJson } from "./fs-utils.js";
import { projectRoot } from "./paths.js";
import { AhrefsRoute } from "../config/routes.js";

const urlMapPath = path.join(projectRoot, "config", "urls.json");

export type UrlMap = Record<string, string>;

export async function loadUrlMap(): Promise<UrlMap> {
  return readJson<UrlMap>(urlMapPath, {});
}

export async function saveRouteUrl(routeId: string, url: string): Promise<void> {
  const existing = await loadUrlMap();
  existing[routeId] = url;
  await writeJson(urlMapPath, existing);
}

export function resolveRouteUrl(route: AhrefsRoute, urlMap: UrlMap): string | undefined {
  return urlMap[route.id] || route.url;
}
