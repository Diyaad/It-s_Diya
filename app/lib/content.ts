import data from "@/content/site.json";
import type { SiteContent } from "./schema";

// Everything the site renders lives in content/site.json. Edit it by hand or
// through the local dashboard at /admin (dev only).

export * from "./schema";

export const content = data as SiteContent;
