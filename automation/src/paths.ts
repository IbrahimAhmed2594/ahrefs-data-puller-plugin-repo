import path from "node:path";

export const projectRoot = process.cwd();
export const authDir = path.join(projectRoot, ".auth");
export const authStatePath = path.join(authDir, "ahrefs.json");
export const dataRoot = path.join(projectRoot, "data");

export function clientRoot(domain: string): string {
  return path.join(dataRoot, domain);
}

export function routeRoot(domain: string, section: string, routeId: string): string {
  return path.join(clientRoot(domain), section, routeId);
}
