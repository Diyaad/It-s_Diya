import { createHmac, timingSafeEqual } from "node:crypto";
import path from "node:path";
import { cookies } from "next/headers";
import type { SiteContent } from "./schema";

// The dashboard at /admin.
//
// Locally (`next dev`) it writes straight to content/site.json and public/uploads,
// and needs no password unless ADMIN_PASSWORD is set.
//
// Deployed, it needs these environment variables (Vercel → Settings → Environment Variables):
//   ADMIN_PASSWORD  the password for /admin
//   GITHUB_TOKEN    a fine-grained token with Contents: read and write on the repo
//   GITHUB_REPO     owner/name, e.g. Diyaad/It-s_Diya
//   GITHUB_BRANCH   optional, defaults to main
// Saving commits content/site.json (and uploads) to that branch, and Vercel
// redeploys the site from the commit, usually within a minute.
// Without ADMIN_PASSWORD every admin route 404s in production.

const dev = process.env.NODE_ENV !== "production";
const password = process.env.ADMIN_PASSWORD ?? "";

export const adminEnabled = dev || password.length > 0;
export const needsLogin = password.length > 0;

export const github =
  process.env.GITHUB_TOKEN && process.env.GITHUB_REPO
    ? { token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPO, branch: process.env.GITHUB_BRANCH || "main" }
    : null;

// Deployed without GitHub configured: the dashboard opens but can't save.
export const canSave = dev || github !== null;

export const CONTENT_PATH = path.join(process.cwd(), "content", "site.json");
export const PUBLIC_DIR = path.join(process.cwd(), "public");
export const UPLOAD_DIR = path.join(PUBLIC_DIR, "uploads");

// ── Session: a signed expiry time in an HttpOnly cookie ──

export const SESSION_COOKIE = "studio";
const SESSION_DAYS = 14;
const key = () => process.env.ADMIN_SECRET || password;
const sign = (v: string) => createHmac("sha256", key()).update(v).digest("base64url");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPassword(attempt: string) {
  // Compare digests so the length of the password doesn't leak.
  return needsLogin && safeEqual(sign(`pw:${attempt}`), sign(`pw:${password}`));
}

export function newSession() {
  const exp = String(Date.now() + SESSION_DAYS * 864e5);
  return { value: `${exp}.${sign(exp)}`, maxAge: SESSION_DAYS * 86400 };
}

export async function isAuthed() {
  if (!adminEnabled) return false;
  if (!needsLogin) return true;
  const v = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  const [exp, sig] = v.split(".");
  return !!exp && !!sig && safeEqual(sig, sign(exp)) && Number(exp) > Date.now();
}

// For the API routes: 404 when the dashboard is off, 401 when not signed in,
// 403 for requests that come from another site.
export async function guard(req: Request): Promise<Response | null> {
  if (!adminEnabled) return new Response("Not found", { status: 404 });
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) return Response.json({ error: "Cross-site request refused." }, { status: 403 });
  if (!(await isAuthed())) return Response.json({ error: "Signed out. Reload and sign in again." }, { status: 401 });
  return null;
}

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
  if (c.theme.colors) {
    for (const [k, v] of Object.entries(c.theme.colors)) {
      if (typeof v !== "string" || !/^#[0-9a-f]{3,8}$/i.test(v)) return `The ${k} color must be a hex code like #ffffff.`;
    }
  }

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
