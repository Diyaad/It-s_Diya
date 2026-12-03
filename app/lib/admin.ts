import path from "node:path";
import type { SiteContent } from "./schema";

// The dashboard writes straight to files in the repo, so it only exists while
// running `next dev`. In production (Vercel) every admin route 404s.
export const adminEnabled = process.env.NODE_ENV !== "production";

export const CONTENT_PATH = path.join(process.cwd(), "content", "site.json");
export const PUBLIC_DIR = path.join(process.cwd(), "public");
export const UPLOAD_DIR = path.join(PUBLIC_DIR, "uploads");

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Light structural check so a bad save can't take the site down. Returns a
// human-readable problem, or null if the content is safe to write.
export function validateContent(c: SiteContent): string | null {
  if (!c || typeof c !== "object") return "Content must be an object.";
  for (const key of ["hero", "about", "photography", "connect"] as const) {
    if (!c[key] || typeof c[key] !== "object") return `Missing "${key}".`;
  }
  if (!Array.isArray(c.sections)) return "Missing section list.";
  if (!c.theme || typeof c.theme.hue !== "number" || c.theme.hue < 0 || c.theme.hue > 360) {
    return "Theme hue must be a number from 0 to 360.";
  }
  if (c.theme.direction !== 1 && c.theme.direction !== -1) return "Theme direction must be 1 or -1.";
  if (!Array.isArray(c.hero.images)) return "Hero images must be a list.";

  const ids = new Set<string>();
  for (const s of c.sections) {
    if (!s.id || ids.has(s.id)) return `Duplicate or empty section id "${s.id}".`;
    ids.add(s.id);
  }

  const slugs = new Set<string>();
  if (!Array.isArray(c.projects)) return "Missing project list.";
  for (const p of c.projects) {
    if (!p.title?.trim()) return "Every project needs a title.";
    if (!SLUG.test(p.slug)) return `Project "${p.title}" needs a URL slug like "my-project".`;
    if (slugs.has(p.slug)) return `Two projects share the slug "${p.slug}".`;
    if (!p.image) return `Project "${p.title}" needs an image.`;
    slugs.add(p.slug);
  }

  for (const photo of c.photography.photos) {
    if (!photo.src) return "Every photo needs an image.";
  }
  return null;
}
