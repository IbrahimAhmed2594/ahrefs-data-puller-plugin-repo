import { routes } from "../config/routes.js";
import { loadUrlMap, resolveRouteUrl } from "./url-map.js";

const urlMap = await loadUrlMap();

for (const route of routes) {
  const url = resolveRouteUrl(route, urlMap);
  const status = url ? "url saved" : "missing url";
  console.log(`${route.id}\t${route.section}\t${status}\t${route.label}`);
}
